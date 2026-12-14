import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, GraduationCap } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { listCourses, type CourseListItem } from '../../services/learn';

export default function LearnPage() {
  const me = useAuth().session!.user.id;
  const [courses, setCourses] = useState<CourseListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listCourses(me).then((c) => active && setCourses(c)).catch(() => active && setError('Could not load courses.'));
    return () => { active = false; };
  }, [me]);

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><GraduationCap size={20} /></span>
        <h1>Learn</h1>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {courses === null ? (
        <p role="status" className="status">Loading…</p>
      ) : courses.length === 0 ? (
        <p className="empty">No courses yet.</p>
      ) : (
        <ul className="list">
          {courses.map((c) => (
            <li key={c.id}>
              <Link to={`/learn/${c.slug}`}>
                <span className="course-row-title">
                  {c.title}
                  {c.certificateCode && <Award aria-label="Certificate earned" size={16} className="course-cert-icon" />}
                </span>
                <span className="card-sub">
                  {c.completedCount}/{c.lessonCount} lessons{c.certificateCode ? ' · Certificate earned' : ''}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
