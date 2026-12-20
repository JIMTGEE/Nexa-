import { supabase } from '../lib/supabase';

export type SudokuDifficulty = 'easy' | 'medium' | 'hard';
export type SudokuPuzzle = { id: string; difficulty: SudokuDifficulty; puzzle: string };
export type SudokuResult = { correct: boolean; alreadyCompleted: boolean };

/** The solution column never leaves the server -- see get_sudoku_puzzle() in
 *  0026_sudoku.sql. `puzzle` is an 81-character string, row-major, '0' for a
 *  blank cell. */
export async function getSudokuPuzzle(difficulty: SudokuDifficulty): Promise<SudokuPuzzle | null> {
  const { data, error } = await supabase.rpc('get_sudoku_puzzle', { p_difficulty: difficulty });
  if (error) throw error;
  const row = (data ?? [])[0] as SudokuPuzzle | undefined;
  return row ?? null;
}

/** Grading happens entirely server-side: the client sends its filled-in grid,
 *  never a "solved" flag, so a completion can't be forged. */
export async function submitSudokuResult(puzzleId: string, grid: string): Promise<SudokuResult> {
  const { data, error } = await supabase.rpc('submit_sudoku_result', { p_puzzle_id: puzzleId, p_grid: grid });
  if (error) throw error;
  const row = (data ?? [])[0] as { correct: boolean; already_completed: boolean };
  return { correct: row.correct, alreadyCompleted: row.already_completed };
}
