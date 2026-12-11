import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { groupBySubject, listLessons, type LessonSummary } from '../../services/learn';

export default function LearnPage() {
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listLessons().then((l) => active && setLessons(l)).catch(() => active && setError('Could not load lessons.'));
    return () => { active = false; };
  }, []);

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><GraduationCap size={20} /></span>
        <h1>Learn</h1>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {lessons === null ? (
        <p role="status" className="status">Loading…</p>
      ) : lessons.length === 0 ? (
        <p className="empty">No lessons yet.</p>
      ) : (
        groupBySubject(lessons).map((group) => (
          <div key={group.subject}>
            <h2>{group.subject}</h2>
            <ul className="list">
              {group.lessons.map((l) => (
                <li key={l.id}><Link to={`/learn/${l.slug}`}>{l.title} · {l.stepCount} steps</Link></li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
