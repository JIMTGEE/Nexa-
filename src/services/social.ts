import { supabase } from '../lib/supabase';
import { commentBody, postBody } from '../lib/validation';

export type FeedPost = {
  post_id: string; author_id: string; author_name: string; content: string; created_at: string;
  like_count: number; comment_count: number; liked_by_me: boolean;
};
export type UserPost = {
  post_id: string; content: string; created_at: string;
  like_count: number; comment_count: number; liked_by_me: boolean;
};
export type Comment = { comment_id: string; author_id: string; author_name: string; content: string; created_at: string };
export type ProfilePage = {
  user_id: string; display_name: string; follower_count: number; following_count: number; followed_by_me: boolean;
};

const DUPLICATE_KEY = '23505';

export async function listFeed(before?: string): Promise<FeedPost[]> {
  const { data, error } = await supabase.rpc('list_feed', { p_limit: 20, p_before: before ?? null });
  if (error) throw error;
  return (data ?? []) as FeedPost[];
}

export async function createPost(authorId: string, content: string): Promise<void> {
  const parsed = postBody.parse(content);
  const { error } = await supabase.from('posts').insert({ author_id: authorId, content: parsed });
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
  return (data ?? []) as UserPost[];
}

export async function getProfilePage(userId: string): Promise<ProfilePage | null> {
  const { data, error } = await supabase.rpc('get_profile_page', { p_user: userId });
  if (error) throw error;
  return ((data ?? []) as ProfilePage[])[0] ?? null;
}

export async function follow(followerId: string, followedId: string): Promise<void> {
  const { error } = await supabase.from('follows').insert({ follower_id: followerId, followed_id: followedId });
  if (error && error.code !== DUPLICATE_KEY) throw error;
}

export async function unfollow(followerId: string, followedId: string): Promise<void> {
  const { error } = await supabase.from('follows').delete().eq('follower_id', followerId).eq('followed_id', followedId);
  if (error) throw error;
}
