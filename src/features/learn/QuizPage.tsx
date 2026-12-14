import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award } from 'lucide-react';
import { getCourseBySlug, getQuizForCourse, submitQuizAttempt, type Quiz, type QuizResult } from '../../services/learn';

export default function QuizPage() {
  const { courseSlug = '' } = useParams();
  const [courseId, setCourseId] = useState<string | null>(null);
  const [courseTitle, setCourseTitle] = useState('');
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setQuiz(null); setResult(null); setError(null); setCourseId(null);
    getCourseBySlug(courseSlug)
      .then(async (course) => {
        if (!active) return;
        if (!course) { setError('Could not find this course.'); return; }
        setCourseId(course.id); setCourseTitle(course.title);
        const q = await getQuizForCourse(course.id);
        if (!active) return;
        if (!q) { setError('This course has no quiz yet.'); return; }
        setQuiz(q);
        setAnswers(new Array(q.questions.length).fill(null));
      })
      .catch(() => active && setError('Could not load the quiz.'));
    return () => { active = false; };
  }, [courseSlug]);

  function pick(questionIndex: number, optionIndex: number) {
    setAnswers((prev) => prev.map((a, i) => (i === questionIndex ? optionIndex : a)));
  }

  async function submit() {
    if (!quiz || !courseId || answers.some((a) => a === null)) return;
    setSubmitting(true);
    setError(null);
    try {
      const r = await submitQuizAttempt(courseId, answers as number[]);
      setResult(r);
    } catch {
      setError('Could not submit your answers. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (error) {
    return (
      <section>
        <h1>Quiz</h1>
        <p role="alert" className="error">{error}</p>
        <Link to={`/learn/${courseSlug}`}>Back to course</Link>
      </section>
    );
  }
  if (!quiz) return <p role="status" className="status">Loading…</p>;

  if (result) {
    return (
      <section>
        <h1>{quiz.title}</h1>
        <div className={result.passed ? 'quiz-result quiz-result-pass' : 'quiz-result quiz-result-fail'}>
          <p className="quiz-result-score">{result.score}%</p>
          <p className="quiz-result-verdict">
            {result.passed ? 'Passed!' : `Not quite — you need ${quiz.passingScore}% to pass.`}
          </p>
        </div>
        {result.certificateCode && (
          <div className="cert-earned-card">
            <Award size={22} className="cert-earned-icon" aria-hidden="true" />
            <div>
              <p className="cert-earned-title">Certificate earned</p>
              <Link to={`/certificates/${result.certificateCode}`} className="link">View certificate</Link>
            </div>
          </div>
        )}
        {!result.passed && (
          <button
            className="primary"
            onClick={() => { setResult(null); setAnswers(new Array(quiz.questions.length).fill(null)); }}
          >
            Try again
          </button>
        )}
        <p><Link to={`/learn/${courseSlug}`}>Back to course</Link></p>
      </section>
    );
  }

  const allAnswered = answers.every((a) => a !== null);

  return (
    <section>
      <p className="lesson-subject">{courseTitle}</p>
      <h1>{quiz.title}</h1>
      <p className="status">Pass with {quiz.passingScore}% or higher</p>
      {quiz.questions.map((q, qi) => (
        <fieldset key={qi} className="quiz-question">
          <legend>{qi + 1}. {q.prompt}</legend>
          <div className="quiz-options">
            {q.options.map((opt, oi) => (
              <button
                key={oi}
                type="button"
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
        {submitting ? 'Submitting…' : 'Submit quiz'}
      </button>
      <p><Link to={`/learn/${courseSlug}`}>Back to course</Link></p>
    </section>
  );
}
