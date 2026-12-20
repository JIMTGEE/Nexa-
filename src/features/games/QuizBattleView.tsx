import { useEffect, useState } from 'react';
import { getQuizBattleQuestions, submitQuizBattleAnswers, type QuizBattleQuestion } from '../../services/quizBattles';
import type { MatchDetail, QuizBattleState } from '../../services/gameMatches';

type Props = { match: MatchDetail; me: string; onAnswered: () => void };

export default function QuizBattleView({ match, me, onAnswered }: Props) {
  const state = match.state as QuizBattleState;
  const myScore = state.scores?.[me];
  const alreadyAnswered = myScore !== undefined;

  const [questions, setQuestions] = useState<QuizBattleQuestion[] | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (alreadyAnswered) return;
    let active = true;
    getQuizBattleQuestions(match.id)
      .then((qs) => { if (active) { setQuestions(qs); setAnswers(new Array(qs.length).fill(null)); } })
      .catch(() => active && setError('Could not load the questions.'));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.id, alreadyAnswered]);

  function pick(qi: number, oi: number) {
    setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)));
  }

  async function submit() {
    if (answers.some((a) => a === null)) return;
    setSubmitting(true);
    setError(null);
    try {
      await submitQuizBattleAnswers(match.id, answers as number[]);
      onAnswered();
    } catch {
      setError('Could not submit your answers.');
    } finally {
      setSubmitting(false);
    }
  }

  if (match.status === 'completed') {
    const opponentScore = state.scores?.[match.opponentId];
    return (
      <div className={match.winnerId === me ? 'quiz-result quiz-result-pass' : 'quiz-result quiz-result-fail'}>
        <p className="quiz-result-score">{myScore} / {opponentScore}</p>
        <p className="quiz-result-verdict">
          {!match.winnerId ? "It's a draw" : match.winnerId === me ? 'You won!' : `${match.opponentName} won`}
        </p>
      </div>
    );
  }

  if (alreadyAnswered) {
    return <p className="status">You scored {myScore}/5 — waiting for {match.opponentName} to answer.</p>;
  }

  if (error) return <p role="alert" className="error">{error}</p>;
  if (!questions) return <p role="status" className="status">Loading…</p>;

  const allAnswered = answers.every((a) => a !== null);

  return (
    <div>
      {questions.map((q, qi) => (
        <fieldset key={qi} className="quiz-question">
          <legend>{qi + 1}. {q.prompt}</legend>
          <div className="quiz-options">
            {q.options.map((opt, oi) => (
              <button
                key={oi} type="button"
                className={answers[qi] === oi ? 'quiz-option selected' : 'quiz-option'}
                aria-pressed={answers[qi] === oi}
                onClick={() => pick(qi, oi)}
              >
                {opt}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <button className="primary" disabled={!allAnswered || submitting} onClick={() => void submit()}>
        {submitting ? 'Submitting…' : 'Submit answers'}
      </button>
    </div>
  );
}
