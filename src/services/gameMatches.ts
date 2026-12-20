import { supabase } from '../lib/supabase';

export type GameType = 'chess' | 'quiz_battle';
export type MatchStatus = 'pending' | 'active' | 'completed' | 'declined';

export type MatchSummary = {
  id: string; gameType: GameType; status: MatchStatus;
  turnUserId: string | null; winnerId: string | null;
  opponentId: string; opponentName: string; createdBy: string;
  createdAt: string; updatedAt: string;
};

export type ChessState = { fen: string; moves: string[] };
export type QuizBattleState = { answers: Record<string, number[]>; scores: Record<string, number> };

export type MatchDetail = MatchSummary & { state: ChessState | QuizBattleState };

function mapSummary(r: Record<string, unknown>): MatchSummary {
  return {
    id: r.id as string, gameType: r.game_type as GameType, status: r.status as MatchStatus,
    turnUserId: r.turn_user_id as string | null, winnerId: r.winner_id as string | null,
    opponentId: r.opponent_id as string, opponentName: r.opponent_name as string,
    createdBy: r.created_by as string, createdAt: r.created_at as string, updatedAt: r.updated_at as string,
  };
}

/** Pending challenges you've received, and matches you're playing or have played --
 *  newest activity first. */
export async function listMyMatches(): Promise<MatchSummary[]> {
  const { data, error } = await supabase.rpc('list_my_matches');
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map(mapSummary);
}

export async function getMatch(matchId: string): Promise<MatchDetail | null> {
  const { data, error } = await supabase.rpc('get_match', { p_match_id: matchId });
  if (error) throw error;
  const row = (data ?? [])[0] as (Record<string, unknown> & { state: ChessState | QuizBattleState }) | undefined;
  return row ? { ...mapSummary(row), state: row.state } : null;
}

export async function createChallenge(opponentId: string, gameType: GameType): Promise<string> {
  const { data, error } = await supabase.rpc('create_challenge', { p_opponent: opponentId, p_game_type: gameType });
  if (error) throw error;
  return data as string;
}

export async function respondToChallenge(matchId: string, accept: boolean): Promise<void> {
  const { error } = await supabase.rpc('respond_to_challenge', { p_match_id: matchId, p_accept: accept });
  if (error) throw error;
}

export async function resignMatch(matchId: string): Promise<void> {
  const { error } = await supabase.rpc('resign_match', { p_match_id: matchId });
  if (error) throw error;
}

/** Live updates for one match -- a move, an answer, or a result lands without a
 *  page reload. Mirrors subscribeToNotifications in services/notifications.ts. */
export function subscribeToMatch(matchId: string, onChange: () => void): () => void {
  const channel = supabase
    .channel(`match:${matchId}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'game_matches', filter: `id=eq.${matchId}` }, onChange)
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}
