import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { getLesson, getProgress, saveProgress, type Lesson } from '../../services/learn';

export default function LessonPage() {
  const { courseSlug = '', lessonSlug = '' } = useParams();
  const me = useAuth().session!.user.id;
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<'in_progress' | 'completed'>('in_progress');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLesson(null); setStep(0); setStatus('in_progress'); setError(null);
    getLesson(lessonSlug)
      .then(async (l) => {
        if (!active) return;
        setLesson(l);
        const p = await getProgress(l.id).catch(() => null);
        if (active && p) { setStep(Math.min(p.step, l.steps.length - 1)); setStatus(p.status); }
      })
      .catch(() => active && setError('Could not load this lesson.'));
    return () => { active = false; };
  }, [lessonSlug]);

  async function commit(nextStep: number, nextStatus: 'in_progress' | 'completed') {
    if (!lesson) return;
    setStep(nextStep); setStatus(nextStatus);
    // Keep the local step even if the save fails — the lesson stays usable offline-ish,
    // it just won't resume from here next time.
    try { await saveProgress(lesson.id, me, nextStep, nextStatus); } catch { /* ignore */ }
  }

  if (error) {
    return (
      <section>
        <h1>Learn</h1>
        <p role="alert" className="error">{error}</p>
        <Link to={`/learn/${courseSlug}`}>Back to course</Link>
      </section>
    );
  }
  if (!lesson) return <p role="status" className="status">Loading…</p>;

  const isLast = step === lesson.steps.length - 1;
  const current = lesson.steps[step];

  return (
    <section>
      <h1>{lesson.title}</h1>
      <p className="status">
        Step {step + 1} of {lesson.steps.length}{status === 'completed' && ' · Completed'}
      </p>
      <div className="lesson-card">
        <p className="lesson-term">{current.term}</p>
        <p className="lesson-translation">{current.translation}</p>
        {current.example && <p className="lesson-example">{current.example}</p>}
      </div>
      <div className="lesson-nav">
        <button disabled={step === 0} onClick={() => void commit(step - 1, status)}>Back</button>
        {isLast ? (
          <button className="primary" onClick={() => void commit(step, 'completed')}>Finish</button>
        ) : (
          <button className="primary" onClick={() => void commit(step + 1, 'in_progress')}>Next</button>
        )}
      </div>
      <p><Link to={`/learn/${courseSlug}`}>Back to course</Link></p>
    </section>
  );
}
