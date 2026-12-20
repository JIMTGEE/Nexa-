import { supabase } from '../lib/supabase';

export type PlayerRewards = { coins: number; xp: number };
export type Badge = { code: string; name: string; description: string; earnedAt: string | null };

/** coins/xp/badges are public, same as profiles/certificates -- shown on anyone's
 *  profile. Writes only ever happen server-side via match/puzzle results. */
export async function getPlayerRewards(userId: string): Promise<PlayerRewards> {
  const { data, error } = await supabase
    .from('player_rewards').select('coins, xp').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return { coins: data?.coins ?? 0, xp: data?.xp ?? 0 };
}

export async function getPlayerBadges(userId: string): Promise<Badge[]> {
  const [{ data: all, error: allError }, { data: mine, error: mineError }] = await Promise.all([
    supabase.from('badges').select('code, name, description').order('order_index'),
    supabase.from('player_badges').select('badge_code, earned_at').eq('user_id', userId),
  ]);
  if (allError) throw allError;
  if (mineError) throw mineError;
  const earnedAt = new Map((mine ?? []).map((b) => [b.badge_code, b.earned_at as string]));
  return (all ?? [])
    .map((b) => ({ ...b, earnedAt: earnedAt.get(b.code) ?? null }))
    .filter((b) => b.earnedAt !== null);
}
