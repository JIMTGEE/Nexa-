import { useState } from 'react';
import { Grid3x3 } from 'lucide-react';
import { getSudokuPuzzle, submitSudokuResult, type SudokuDifficulty, type SudokuPuzzle } from '../../services/sudoku';

const DIFFICULTIES: SudokuDifficulty[] = ['easy', 'medium', 'hard'];

export default function SudokuPage() {
  const [puzzle, setPuzzle] = useState<SudokuPuzzle | null>(null);
  const [grid, setGrid] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ correct: boolean; alreadyCompleted: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function start(difficulty: SudokuDifficulty) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const p = await getSudokuPuzzle(difficulty);
      if (!p) { setError('No puzzles available for that difficulty.'); return; }
      setPuzzle(p);
      setGrid(p.puzzle.split(''));
    } catch {
      setError('Could not load a puzzle.');
    } finally {
      setLoading(false);
    }
  }

  function setCell(i: number, value: string) {
    if (!puzzle || puzzle.puzzle[i] !== '0') return;
    const digit = value.replace(/[^1-9]/g, '').slice(-1);
    setGrid((prev) => prev.map((c, idx) => (idx === i ? (digit || '0') : c)));
  }

  async function submit() {
    if (!puzzle) return;
    setSubmitting(true);
    setError(null);
    try {
      const r = await submitSudokuResult(puzzle.id, grid.join(''));
      setResult(r);
    } catch {
      setError('Could not submit your solution.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!puzzle) {
    return (
      <section>
        <div className="page-head">
          <span className="icon-badge" aria-hidden="true"><Grid3x3 size={20} /></span>
          <h1>Sudoku</h1>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
        <p className="card-sub">Pick a difficulty to start. Earn coins and XP the first time you solve each puzzle.</p>
        <ul className="list">
          {DIFFICULTIES.map((d) => (
            <li key={d}>
              <button type="button" disabled={loading} onClick={() => void start(d)}>
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const filled = grid.every((c) => c !== '0');

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><Grid3x3 size={20} /></span>
        <h1>Sudoku — {puzzle.difficulty}</h1>
      </div>
      {error && <p role="alert" className="error">{error}</p>}

      {result ? (
        <div className={result.correct ? 'quiz-result quiz-result-pass' : 'quiz-result quiz-result-fail'}>
          <p className="quiz-result-verdict">
            {result.correct
              ? (result.alreadyCompleted ? 'Solved again — nicely done (already rewarded the first time).' : 'Solved! Coins and XP added.')
              : 'Not quite — a number is off somewhere. Keep trying.'}
          </p>
          <button type="button" className="primary" onClick={() => void start(puzzle.difficulty)}>New puzzle</button>
        </div>
      ) : (
        <>
          <div className="sudoku-grid">
            {grid.map((c, i) => {
              const given = puzzle.puzzle[i] !== '0';
              const boxRow = Math.floor(Math.floor(i / 9) / 3);
              const boxCol = Math.floor((i % 9) / 3);
              const box = boxRow * 3 + boxCol;
              return (
                <input
                  key={i}
                  className={`sudoku-cell${given ? ' given' : ''}${box % 2 === 1 ? ' shade' : ''}`}
                  inputMode="numeric" maxLength={1}
                  value={c === '0' ? '' : c}
                  readOnly={given}
                  onChange={(e) => setCell(i, e.target.value)}
                  aria-label={`Row ${Math.floor(i / 9) + 1}, column ${(i % 9) + 1}`}
                />
              );
            })}
          </div>
          <button className="primary" disabled={!filled || submitting} onClick={() => void submit()}>
            {submitting ? 'Checking…' : 'Submit solution'}
          </button>
        </>
      )}
    </section>
  );
}
