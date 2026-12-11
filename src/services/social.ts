import { supabase } from '../lib/supabase';
import { commentBody, postBody } from '../lib/validation';

export type FeedPost = {
  post_id: string; author_id: string; author_name: string; content: string; created_at: string;
  like_count: number; comment_count: number; liked_by_me: boolean; image_url: string | null;
};
export type UserPost = {
  post_id: string; content: string; created_at: string;
  like_count: number; comment_count: number; liked_by_me: boolean; image_url: string | null;
};
export type Comment = { comment_id: string; author_id: string; author_name: string; content: string; created_at: string };
export type ProfilePage = {
  user_id: string; display_name: string; follower_count: number; following_count: number;
  followed_by_me: boolean; follows_me: boolean;
};

const DUPLICATE_KEY = '23505';
const IMAGE_BUCKET = 'post-images';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** list_feed/list_user_posts don't carry image_path -- posts_read (using (true)) already
 *  lets any authenticated user select it directly, so this merges it in with one extra
 *  query rather than changing those RPCs' return shape. */
async function withImageUrls<T extends { post_id: string }>(rows: T[]): Promise<(T & { image_url: string | null })[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase.from('posts').select('id, image_path').in('id', rows.map((r) => r.post_id));
  if (error) throw error;
  const pathById = new Map((data ?? []).map((r) => [r.id as string, r.image_path as string | null]));
  return rows.map((r) => {
    const path = pathById.get(r.post_id) ?? null;
    const image_url = path ? supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl : null;
    return { ...r, image_url };
  });
}

export async function listFeed(before?: string): Promise<FeedPost[]> {
  const { data, error } = await supabase.rpc('list_feed', { p_limit: 20, p_before: before ?? null });
  if (error) throw error;
  return withImageUrls((data ?? []) as Omit<FeedPost, 'image_url'>[]);
}

export async function uploadPostImage(authorId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('Images must be 5MB or smaller.');
  const ext = file.name.includes('.') ? file.name.split('.').pop() : 'jpg';
  const path = `${authorId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function createPost(authorId: string, content: string, imagePath?: string | null): Promise<void> {
  const parsed = postBody.parse(content);
  const { error } = await supabase.from('posts').insert({ author_id: authorId, content: parsed, image_path: imagePath ?? null });
  if (error) throw error;
}

export async function deletePost(postId: string): Promise<void> {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw error;
}

export async function likePost(postId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });
  if (error && error.code !== DUPLICATE_KEY) throw error;
}

export async function unlikePost(postId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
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

export async function listUserPosts(userId: string): Promise<UserPost[]> {
  const { data, error } = await supabase.rpc('list_user_posts', { p_user: userId, p_limit: 20 });
  if (error) throw error;
  return withImageUrls((data ?? []) as Omit<UserPost, 'image_url'>[]);
}

export async function getProfilePage(userId: string): Promise<ProfilePage | null> {
  const [{ data, error }, { data: followsMe, error: followsMeError }] = await Promise.all([
    supabase.rpc('get_profile_page', { p_user: userId }),
    supabase.rpc('follows_me', { p_target: userId }),
  ]);
  if (error) throw error;
  if (followsMeError) throw followsMeError;
  const row = (data ?? [])[0] as Omit<ProfilePage, 'follows_me'> | undefined;
  return row ? { ...row, follows_me: Boolean(followsMe) } : null;
}

export async function follow(followerId: string, followedId: string): Promise<void> {
  const { error } = await supabase.from('follows').insert({ follower_id: followerId, followed_id: followedId });
  if (error && error.code !== DUPLICATE_KEY) throw error;
}

export async function unfollow(followerId: string, followedId: string): Promise<void> {
  const { error } = await supabase.from('follows').delete().eq('follower_id', followerId).eq('followed_id', followedId);
  if (error) throw error;
}
