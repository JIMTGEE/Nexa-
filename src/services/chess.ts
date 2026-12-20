import { supabase } from '../lib/supabase';

export type ChessMoveStatus = 'active' | 'checkmate' | 'draw';

/** Legality is checked client-side with chess.js before this is called -- see the
 *  trust-model note at the top of 0028_game_matches_challenges.sql. This just
 *  records whose turn it is and, when the game has ended, settles rewards. */
export async function submitChessMove(
  matchId: string, fen: string, san: string, status: ChessMoveStatus = 'active',
): Promise<void> {
  const { error } = await supabase.rpc('make_chess_move', {
    p_match_id: matchId, p_fen: fen, p_san: san, p_status: status,
  });
  if (error) throw error;
}
