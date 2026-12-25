import { supabase } from '../lib/supabase';
import { avatarUrl } from './social';

export type FollowEntry = { userId: string; displayName: string; avatarUrl: string | null; followedByMe: boolean };
export type ActivityKind = 'post' | 'certificate' | 'badge' | 'game_win';
export type ActivityItem = { kind: ActivityKind; happenedAt: string; headline: string; certificateCode: string | null };

type FollowRow = { user_id: string; display_name: string; avatar_path: string | null; followed_by_me: boolean };

function mapFollowRows(rows: FollowRow[]): FollowEntry[] {
  return rows.map((r) => ({ userId: r.user_id, displayName: r.display_name, avatarUrl: avatarUrl(r.avatar_path), followedByMe: r.followed_by_me }));
}

export async function listFollowers(userId: string): Promise<FollowEntry[]> {
  const { data, error } = await supabase.rpc('list_followers', { p_user: userId, p_limit: 50 });
  if (error) throw error;
  return mapFollowRows((data ?? []) as FollowRow[]);
}

export async function listFollowing(userId: string): Promise<FollowEntry[]> {
  const { data, error } = await supabase.rpc('list_following', { p_user: userId, p_limit: 50 });
  if (error) throw error;
  return mapFollowRows((data ?? []) as FollowRow[]);
}

/** Milestones only, per this round's scoping: posts, certificates, badges, and
 *  game wins -- not every small event (a lesson step, a song played). */
export async function getActivity(userId: string): Promise<ActivityItem[]> {
  const { data, error } = await supabase.rpc('get_activity', { p_user: userId, p_limit: 30 });
  if (error) throw error;
  return ((data ?? []) as { kind: ActivityKind; happened_at: string; headline: string; certificate_code: string | null }[])
    .map((r) => ({ kind: r.kind, happenedAt: r.happened_at, headline: r.headline, certificateCode: r.certificate_code }));
}
