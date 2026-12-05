import { supabase } from '../lib/supabase';

export type ScoreRow = { score: number; created_at: string };

/** Goes through the submit_game_score() RPC, which clamps the score and rate-limits
 *  writes server-side — the client-side cooldown in the UI is a courtesy, not the guard. */
export async function submitScore(gameId: string, score: number): Promise<void> {
  const { error } = await supabase.rpc('submit_game_score', { p_game_id: gameId, p_score: score });
  if (error) throw error;
}

/** Scores are private to the signed-in player; there is no leaderboard. */
export async function myRecentScores(gameId: string, limit = 5): Promise<ScoreRow[]> {
  const { data, error } = await supabase
    .from('game_scores').select('score, created_at')
    .eq('game_id', gameId).order('created_at', { ascending: false }).limit(limit);
  if (error) throw error;
  return data ?? [];
}
