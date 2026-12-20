import { supabase } from '../lib/supabase';

export type QuizBattleQuestion = { prompt: string; options: string[] };
export type QuizBattleResult = {
  yourScore: number; completed: boolean; opponentScore: number | null; winnerId: string | null;
};

/** The answer key is stripped server-side -- see get_quiz_battle_questions() in
 *  0028_game_matches_challenges.sql. */
export async function getQuizBattleQuestions(matchId: string): Promise<QuizBattleQuestion[]> {
  const { data, error } = await supabase.rpc('get_quiz_battle_questions', { p_match_id: matchId });
  if (error) throw error;
  return ((data ?? []) as { prompt: string; options: string[] }[]).map((q) => ({ prompt: q.prompt, options: q.options }));
}

/** Grading happens entirely server-side; this resolves the match once both
 *  players have answered. */
export async function submitQuizBattleAnswers(matchId: string, answers: number[]): Promise<QuizBattleResult> {
  const { data, error } = await supabase.rpc('submit_quiz_battle_answers', { p_match_id: matchId, p_answers: answers });
  if (error) throw error;
  const row = (data ?? [])[0] as {
    your_score: number; completed: boolean; opponent_score: number | null; winner_id: string | null;
  };
  return { yourScore: row.your_score, completed: row.completed, opponentScore: row.opponent_score, winnerId: row.winner_id };
}
