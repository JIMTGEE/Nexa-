import { supabase } from '../lib/supabase';
import { commentBody, postBody } from '../lib/validation';

export type ReactionKind = 'love' | 'funny' | 'fire' | 'respect' | 'insightful';
export type ReactionSummary = { counts: Partial<Record<ReactionKind, number>>; myReaction: ReactionKind | null };

export type PollOption = { id: string; label: string; votes: number };
export type Poll = { options: PollOption[]; myVote: string | null };

export type PostMedia = { image_url: string | null; video_url: string | null; audio_url: string | null };

export type FeedPost = {
  post_id: string; author_id: string; author_name: string; content: string; created_at: string;
  comment_count: number; reactions: ReactionSummary; poll: Poll | null;
  authorAvatarUrl: string | null; authorVerified: boolean;
} & PostMedia;
export type UserPost = {
  post_id: string; content: string; created_at: string;
  comment_count: number; reactions: ReactionSummary; poll: Poll | null;
} & PostMedia;
export type Comment = { comment_id: string; author_id: string; author_name: string; content: string; created_at: string };
export type ProfilePage = {
  user_id: string; display_name: string; follower_count: number; following_count: number;
  followed_by_me: boolean; follows_me: boolean;
  avatarUrl: string | null; bannerUrl: string | null; bio: string | null; skills: string[]; verified: boolean;
};

const DUPLICATE_KEY = '23505';
const IMAGE_BUCKET = 'post-images';
const MEDIA_BUCKET = 'post-media';
export const AVATAR_BUCKET = 'avatars';
export const BANNER_BUCKET = 'profile-banners';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
export const REACTION_KINDS: ReactionKind[] = ['love', 'funny', 'fire', 'respect', 'insightful'];

/** Both buckets are public (same shape as post-images), so a stored path converts
 *  straight to a permanent URL -- no signed-URL round trip needed. */
export function avatarUrl(path: string | null | undefined): string | null {
  return path ? supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl : null;
}
export function bannerUrl(path: string | null | undefined): string | null {
  return path ? supabase.storage.from(BANNER_BUCKET).getPublicUrl(path).data.publicUrl : null;
}

/** list_feed/list_user_posts don't carry media paths, reactions, or poll data --
 *  posts_read, post_reactions_read, poll_options_read and poll_votes_read (all
 *  using (true)) already let any authenticated user select them directly, so this
 *  merges them in with a few extra bulk queries rather than changing those RPCs'
 *  return shape. A post is treated as a poll when it has rows in poll_options --
 *  there is no separate "is_poll" flag. */
async function enrichPosts<T extends { post_id: string }>(
  rows: T[], me: string,
): Promise<(T & PostMedia & { reactions: ReactionSummary; poll: Poll | null })[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.post_id);
  const [
    { data: postRows, error: postError },
    { data: reactionRows, error: reactionError },
    { data: optionRows, error: optionError },
    { data: voteRows, error: voteError },
  ] = await Promise.all([
    supabase.from('posts').select('id, image_path, video_path, audio_path').in('id', ids),
    supabase.from('post_reactions').select('post_id, user_id, reaction').in('post_id', ids),
    supabase.from('poll_options').select('id, post_id, label').in('post_id', ids).order('position'),
    supabase.from('poll_votes').select('post_id, option_id, user_id').in('post_id', ids),
  ]);
  if (postError) throw postError;
  if (reactionError) throw reactionError;
  if (optionError) throw optionError;
  if (voteError) throw voteError;

  type PostRow = { id: string; image_path: string | null; video_path: string | null; audio_path: string | null };
  const mediaById = new Map((postRows ?? []).map((r) => [(r as PostRow).id, r as PostRow]));
  const summaryById = new Map<string, ReactionSummary>(ids.map((id) => [id, { counts: {}, myReaction: null }]));
  for (const r of (reactionRows ?? []) as { post_id: string; user_id: string; reaction: ReactionKind }[]) {
    const s = summaryById.get(r.post_id);
    if (!s) continue;
    s.counts[r.reaction] = (s.counts[r.reaction] ?? 0) + 1;
    if (r.user_id === me) s.myReaction = r.reaction;
  }

  const votesByOption = new Map<string, number>();
  const myVoteByPost = new Map<string, string>();
  for (const v of (voteRows ?? []) as { post_id: string; option_id: string; user_id: string }[]) {
    votesByOption.set(v.option_id, (votesByOption.get(v.option_id) ?? 0) + 1);
    if (v.user_id === me) myVoteByPost.set(v.post_id, v.option_id);
  }
  const pollByPost = new Map<string, Poll>();
  for (const o of (optionRows ?? []) as { id: string; post_id: string; label: string }[]) {
    const poll = pollByPost.get(o.post_id) ?? { options: [], myVote: myVoteByPost.get(o.post_id) ?? null };
    poll.options.push({ id: o.id, label: o.label, votes: votesByOption.get(o.id) ?? 0 });
    pollByPost.set(o.post_id, poll);
  }

  return rows.map((r) => {
    const media = mediaById.get(r.post_id);
    const image_url = media?.image_path ? supabase.storage.from(IMAGE_BUCKET).getPublicUrl(media.image_path).data.publicUrl : null;
    const video_url = media?.video_path ? supabase.storage.from(MEDIA_BUCKET).getPublicUrl(media.video_path).data.publicUrl : null;
    const audio_url = media?.audio_path ? supabase.storage.from(MEDIA_BUCKET).getPublicUrl(media.audio_path).data.publicUrl : null;
    return {
      ...r, image_url, video_url, audio_url,
      reactions: summaryById.get(r.post_id)!, poll: pollByPost.get(r.post_id) ?? null,
    };
  });
}

/** list_feed doesn't carry author avatar/verified either, for the same reason
 *  media/reactions/poll data don't (see enrichPosts above) -- profiles_read
 *  already lets this be selected directly and merged in by author_id. */
async function mergeAuthors<T extends { author_id: string }>(
  rows: T[],
): Promise<(T & { authorAvatarUrl: string | null; authorVerified: boolean })[]> {
  if (rows.length === 0) return [];
  const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
  const { data, error } = await supabase.from('profiles').select('id, avatar_path, verified').in('id', authorIds);
  if (error) throw error;
  type AuthorRow = { id: string; avatar_path: string | null; verified: boolean };
  const byId = new Map((data ?? []).map((p) => [(p as AuthorRow).id, p as AuthorRow]));
  return rows.map((r) => {
    const a = byId.get(r.author_id);
    return { ...r, authorAvatarUrl: avatarUrl(a?.avatar_path ?? null), authorVerified: a?.verified ?? false };
  });
}

export async function listFeed(me: string, before?: string): Promise<FeedPost[]> {
  const { data, error } = await supabase.rpc('list_feed', { p_limit: 20, p_before: before ?? null });
  if (error) throw error;
  const rows = (data ?? []) as Omit<FeedPost, keyof PostMedia | 'reactions' | 'poll' | 'authorAvatarUrl' | 'authorVerified'>[];
  return mergeAuthors(await enrichPosts(rows, me));
}

export async function setReaction(postId: string, userId: string, reaction: ReactionKind): Promise<void> {
  const { error } = await supabase.from('post_reactions').upsert({ post_id: postId, user_id: userId, reaction }, { onConflict: 'post_id,user_id' });
  if (error) throw error;
}

export async function clearReaction(postId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('post_reactions').delete().eq('post_id', postId).eq('user_id', userId);
  if (error) throw error;
}

function extOf(file: File, fallback: string): string {
  return file.name.includes('.') ? file.name.split('.').pop()! : fallback;
}

export async function uploadPostImage(authorId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('Images must be 5MB or smaller.');
  const path = `${authorId}/${crypto.randomUUID()}.${extOf(file, 'jpg')}`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function uploadPostVideo(authorId: string, file: File): Promise<string> {
  if (!file.type.startsWith('video/')) throw new Error('Please choose a video file.');
  if (file.size > MAX_VIDEO_BYTES) throw new Error('Videos must be 25MB or smaller.');
  const path = `${authorId}/${crypto.randomUUID()}.${extOf(file, 'mp4')}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function uploadPostAudio(authorId: string, file: File): Promise<string> {
  if (!file.type.startsWith('audio/')) throw new Error('Please choose an audio file.');
  if (file.size > MAX_AUDIO_BYTES) throw new Error('Audio clips must be 10MB or smaller.');
  const path = `${authorId}/${crypto.randomUUID()}.${extOf(file, 'mp3')}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function createPost(
  authorId: string, content: string,
  media?: { imagePath?: string | null; videoPath?: string | null; audioPath?: string | null },
): Promise<void> {
  const parsed = postBody.parse(content);
  const { error } = await supabase.from('posts').insert({
    author_id: authorId, content: parsed,
    image_path: media?.imagePath ?? null, video_path: media?.videoPath ?? null, audio_path: media?.audioPath ?? null,
  });
  if (error) throw error;
}

export async function deletePost(postId: string): Promise<void> {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw error;
}

/** A poll is a post with no image -- its question is the post's content, and its
 *  options are inserted right after, scoped to the post this author just created. */
export async function createPollPost(authorId: string, content: string, options: string[]): Promise<void> {
  const parsed = postBody.parse(content);
  const { data, error } = await supabase.from('posts').insert({ author_id: authorId, content: parsed }).select('id').single();
  if (error) throw error;
  const postId = (data as { id: string }).id;
  const rows = options.map((label, position) => ({ post_id: postId, label, position }));
  const { error: optionsError } = await supabase.from('poll_options').insert(rows);
  if (optionsError) throw optionsError;
}

export async function voteInPoll(postId: string, optionId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('poll_votes').upsert({ post_id: postId, option_id: optionId, user_id: userId }, { onConflict: 'post_id,user_id' });
  if (error) throw error;
}

export async function listComments(postId: string): Promise<Comment[]> {
  const { data, error } = await supabase.rpc('list_comments', { p_post: postId });
  if (error) throw error;
  return (data ?? []) as Comment[];
}

export async function addComment(postId: string, authorId: string, content: string): Promise<void> {
  const parsed = commentBody.parse(content);
  const { error } = await supabase.from('post_comments').insert({ post_id: postId, author_id: authorId, content: parsed });
  if (error) throw error;
}

export async function listUserPosts(userId: string, me: string): Promise<UserPost[]> {
  const { data, error } = await supabase.rpc('list_user_posts', { p_user: userId, p_limit: 20 });
  if (error) throw error;
  return enrichPosts((data ?? []) as Omit<UserPost, keyof PostMedia | 'reactions' | 'poll'>[], me);
}

type ProfileExtra = { avatar_path: string | null; banner_path: string | null; bio: string | null; skills: string[] | null; verified: boolean };

export async function getProfilePage(userId: string): Promise<ProfilePage | null> {
  const [{ data, error }, { data: followsMe, error: followsMeError }, { data: extra, error: extraError }] = await Promise.all([
    supabase.rpc('get_profile_page', { p_user: userId }),
    supabase.rpc('follows_me', { p_target: userId }),
    supabase.from('profiles').select('avatar_path, banner_path, bio, skills, verified').eq('id', userId).maybeSingle(),
  ]);
  if (error) throw error;
  if (followsMeError) throw followsMeError;
  if (extraError) throw extraError;
  const row = (data ?? [])[0] as Omit<ProfilePage, 'follows_me' | 'avatarUrl' | 'bannerUrl' | 'bio' | 'skills' | 'verified'> | undefined;
  if (!row) return null;
  const e = (extra ?? null) as ProfileExtra | null;
  return {
    ...row, follows_me: Boolean(followsMe),
    avatarUrl: avatarUrl(e?.avatar_path), bannerUrl: bannerUrl(e?.banner_path),
    bio: e?.bio ?? null, skills: e?.skills ?? [], verified: e?.verified ?? false,
  };
}

export async function follow(followerId: string, followedId: string): Promise<void> {
  const { error } = await supabase.from('follows').insert({ follower_id: followerId, followed_id: followedId });
  if (error && error.code !== DUPLICATE_KEY) throw error;
}

export async function unfollow(followerId: string, followedId: string): Promise<void> {
  const { error } = await supabase.from('follows').delete().eq('follower_id', followerId).eq('followed_id', followedId);
  if (error) throw error;
}
