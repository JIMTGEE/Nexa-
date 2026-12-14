import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, CheckCircle2, Circle, GraduationCap } from 'lucide-react';
import { getCourse, type CourseDetail } from '../../services/learn';
import { useAuth } from '../../app/AuthProvider';

export default function CoursePage() {
  const { courseSlug = '' } = useParams();
  const me = useAuth().session!.user.id;
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setCourse(null); setError(null);
    getCourse(courseSlug, me).then((c) => active && setCourse(c)).catch(() => active && setError('Could not load this course.'));
    return () => { active = false; };
  }, [courseSlug, me]);

  if (error) {
    return (
      <section>
        <h1>Learn</h1>
        <p role="alert" className="error">{error}</p>
        <Link to="/learn">Back to courses</Link>
      </section>
    );
  }
  if (!course) return <p role="status" className="status">Loading…</p>;

  const completedCount = course.lessons.filter((l) => l.completed).length;

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><GraduationCap size={20} /></span>
        <h1>{course.title}</h1>
      </div>
      <p className="course-description">{course.description}</p>
      <p className="status">{completedCount}/{course.lessons.length} lessons completed</p>

      <h2>Lessons</h2>
      <ul className="list">
        {course.lessons.map((l, i) => (
          <li key={l.id}>
            <Link to={`/learn/${course.slug}/lesson/${l.slug}`}>
              <span className="course-row-title">
                {l.completed
                  ? <CheckCircle2 size={16} className="lesson-done-icon" aria-hidden="true" />
                  : <Circle size={16} className="lesson-todo-icon" aria-hidden="true" />}
                {i + 1}. {l.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {course.quiz && (
        <>
          <h2>Final quiz</h2>
          <ul className="list">
            <li>
              <Link to={`/learn/${course.slug}/quiz`}>
                <span className="course-row-title">{course.quiz.title}</span>
                <span className="card-sub">
                  {course.quizAttempt?.passed
                    ? `Passed · best score ${course.quizAttempt.score}%`
                    : course.quizAttempt
                      ? `Best score ${course.quizAttempt.score}% · needs ${course.quiz.passingScore}% to pass`
                      : `Needs ${course.quiz.passingScore}% to pass`}
                </span>
              </Link>
            </li>
          </ul>
        </>
      )}

      {course.certificateCode && (
        <>
          <h2>Certificate</h2>
          <div className="cert-earned-card">
            <Award size={22} className="cert-earned-icon" aria-hidden="true" />
            <div>
              <p className="cert-earned-title">Certificate earned</p>
              <Link to={`/certificates/${course.certificateCode}`} className="link">View certificate</Link>
            </div>
          </div>
        </>
      )}

      <p><Link to="/learn">Back to courses</Link></p>
    </section>
  );
}
