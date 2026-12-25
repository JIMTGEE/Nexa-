import { supabase } from '../lib/supabase';

export type LessonStep = { term: string; translation: string; example?: string };
export type Lesson = { id: string; slug: string; title: string; courseSlug: string; steps: LessonStep[] };
export type Progress = { step: number; status: 'in_progress' | 'completed' };

export type CourseListItem = {
  id: string; slug: string; title: string; description: string;
  lessonCount: number; completedCount: number; certificateCode: string | null;
};

export type CourseLesson = { id: string; slug: string; title: string; orderIndex: number; completed: boolean };
export type QuizSummary = { id: string; title: string; passingScore: number };
export type QuizAttemptSummary = { score: number; passed: boolean; attemptCount: number };

export type CourseDetail = {
  id: string; slug: string; title: string; description: string;
  lessons: CourseLesson[];
  quiz: QuizSummary | null;
  quizAttempt: QuizAttemptSummary | null;
  certificateCode: string | null;
};

export type QuizQuestion = { prompt: string; options: string[] };
export type Quiz = { id: string; title: string; passingScore: number; questions: QuizQuestion[] };
export type QuizResult = { score: number; passed: boolean; certificateCode: string | null };
export type Certificate = { code: string; holderName: string; courseTitle: string; issuedAt: string };
export type CertificateSummary = { code: string; courseTitle: string; issuedAt: string };

/** Course list for the Learn home: each course's lesson progress and certificate
 *  status for the signed-in learner, built from a few bulk queries (the same
 *  pattern enrichPosts uses in social.ts) rather than one row per course. */
export async function listCourses(userId: string): Promise<CourseListItem[]> {
  const [
    { data: courseRows, error: courseError },
    { data: lessonRows, error: lessonError },
    { data: progressRows, error: progressError },
    { data: certRows, error: certError },
  ] = await Promise.all([
    supabase.from('courses').select('id, slug, title, description, order_index').order('order_index'),
    supabase.from('lessons').select('id, course_id'),
    supabase.from('lesson_progress').select('lesson_id, status').eq('user_id', userId).eq('status', 'completed'),
    supabase.from('certificates').select('course_id, certificate_code').eq('user_id', userId),
  ]);
  if (courseError) throw courseError;
  if (lessonError) throw lessonError;
  if (progressError) throw progressError;
  if (certError) throw certError;

  const completedLessonIds = new Set((progressRows ?? []).map((p) => (p as { lesson_id: string }).lesson_id));
  const lessonsByCourse = new Map<string, { id: string }[]>();
  for (const l of (lessonRows ?? []) as { id: string; course_id: string }[]) {
    if (!lessonsByCourse.has(l.course_id)) lessonsByCourse.set(l.course_id, []);
    lessonsByCourse.get(l.course_id)!.push({ id: l.id });
  }
  const certByCourse = new Map(
    (certRows ?? []).map((c) => [(c as { course_id: string }).course_id, (c as { certificate_code: string }).certificate_code]),
  );

  return ((courseRows ?? []) as { id: string; slug: string; title: string; description: string; order_index: number }[]).map((c) => {
    const lessons = lessonsByCourse.get(c.id) ?? [];
    const completedCount = lessons.filter((l) => completedLessonIds.has(l.id)).length;
    return {
      id: c.id, slug: c.slug, title: c.title, description: c.description,
      lessonCount: lessons.length, completedCount, certificateCode: certByCourse.get(c.id) ?? null,
    };
  });
}

export async function getCourseBySlug(slug: string): Promise<{ id: string; title: string } | null> {
  const { data, error } = await supabase.from('courses').select('id, title').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data as { id: string; title: string } | null;
}

/** Course detail: its lessons in order with per-lesson completion, the course's
 *  quiz (metadata only -- the answer key never reaches the client, see 0016),
 *  this learner's best quiz attempt, and their certificate if one was issued. */
export async function getCourse(slug: string, userId: string): Promise<CourseDetail> {
  const { data: course, error: courseError } = await supabase
    .from('courses').select('id, slug, title, description').eq('slug', slug).single();
  if (courseError) throw courseError;
  const c = course as { id: string; slug: string; title: string; description: string };

  const [{ data: lessonRows, error: lessonError }, quiz] = await Promise.all([
    supabase.from('lessons').select('id, slug, title, order_index').eq('course_id', c.id).order('order_index'),
    getQuizForCourse(c.id),
  ]);
  if (lessonError) throw lessonError;

  const lessonIds = (lessonRows ?? []).map((l) => (l as { id: string }).id);
  const [{ data: progressRows, error: progressError }, { data: certRow, error: certError }, quizAttempt] = await Promise.all([
    lessonIds.length
      ? supabase.from('lesson_progress').select('lesson_id, status').eq('user_id', userId).in('lesson_id', lessonIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.from('certificates').select('certificate_code').eq('user_id', userId).eq('course_id', c.id).maybeSingle(),
    quiz ? getQuizAttempt(quiz.id, userId) : Promise.resolve(null),
  ]);
  if (progressError) throw progressError;
  if (certError) throw certError;

  const completedIds = new Set(
    ((progressRows ?? []) as { lesson_id: string; status: string }[])
      .filter((p) => p.status === 'completed').map((p) => p.lesson_id),
  );

  return {
    id: c.id, slug: c.slug, title: c.title, description: c.description,
    lessons: ((lessonRows ?? []) as { id: string; slug: string; title: string; order_index: number }[]).map((l) => ({
      id: l.id, slug: l.slug, title: l.title, orderIndex: l.order_index, completed: completedIds.has(l.id),
    })),
    quiz: quiz ? { id: quiz.id, title: quiz.title, passingScore: quiz.passingScore } : null,
    quizAttempt,
    certificateCode: (certRow as { certificate_code: string } | null)?.certificate_code ?? null,
  };
}

export async function getLesson(slug: string): Promise<Lesson> {
  const { data, error } = await supabase
    .from('lessons').select('id, slug, title, steps, courses(slug)').eq('slug', slug).single();
  if (error) throw error;
  const row = data as unknown as { id: string; slug: string; title: string; steps: LessonStep[]; courses: { slug: string } | null };
  return { id: row.id, slug: row.slug, title: row.title, courseSlug: row.courses?.slug ?? '', steps: row.steps };
}

export async function getProgress(lessonId: string): Promise<Progress | null> {
  const { data, error } = await supabase
    .from('lesson_progress').select('step, status').eq('lesson_id', lessonId).maybeSingle();
  if (error) throw error;
  return data;
}

/** Upsert needs both an insert and an update RLS policy on lesson_progress — see 0002. */
export async function saveProgress(lessonId: string, userId: string, step: number, status: Progress['status']) {
  const { error } = await supabase
    .from('lesson_progress')
    .upsert({ user_id: userId, lesson_id: lessonId, step, status, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/** The quiz's questions come back with their answer key already stripped --
 *  get_quiz_for_course (0016) rebuilds each question object without
 *  correct_index, and quizzes has no select policy at all, so there is no way
 *  for a client to read the answer key directly. */
export async function getQuizForCourse(courseId: string): Promise<Quiz | null> {
  const { data, error } = await supabase.rpc('get_quiz_for_course', { p_course_id: courseId });
  if (error) throw error;
  const row = (data ?? [])[0] as { id: string; title: string; passing_score: number; questions: QuizQuestion[] } | undefined;
  if (!row) return null;
  return { id: row.id, title: row.title, passingScore: row.passing_score, questions: row.questions };
}

async function getQuizAttempt(quizId: string, userId: string): Promise<QuizAttemptSummary | null> {
  const { data, error } = await supabase
    .from('quiz_attempts').select('score, passed, attempt_count').eq('user_id', userId).eq('quiz_id', quizId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as { score: number; passed: boolean; attempt_count: number };
  return { score: row.score, passed: row.passed, attemptCount: row.attempt_count };
}

/** Grading happens entirely inside submit_quiz_attempt (0016): the client only
 *  ever sends raw answer indices, never a score or pass/fail flag, so a
 *  certificate can't be forged by a malicious client. A certificate is issued
 *  automatically, server-side, once every lesson is completed and the quiz is
 *  passed -- there is no separate "claim certificate" step. */
export async function submitQuizAttempt(courseId: string, answers: number[]): Promise<QuizResult> {
  const { data, error } = await supabase.rpc('submit_quiz_attempt', { p_course_id: courseId, p_answers: answers });
  if (error) throw error;
  const row = (data ?? [])[0] as { score: number; passed: boolean; certificate_code: string | null } | undefined;
  if (!row) throw new Error('No result returned.');
  return { score: row.score, passed: row.passed, certificateCode: row.certificate_code };
}

/** Certificates are readable by any signed-in user (certificates_read_any,
 *  like profiles_read) so a code can be looked up and verified by anyone Nexa
 *  shares it with, not just the learner who earned it. */
export async function getCertificate(code: string): Promise<Certificate | null> {
  const { data, error } = await supabase
    .from('certificates').select('certificate_code, issued_at, user_id, course_id').eq('certificate_code', code).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as { certificate_code: string; issued_at: string; user_id: string; course_id: string };
  const [{ data: profile }, { data: course }] = await Promise.all([
    supabase.from('profiles').select('display_name').eq('id', row.user_id).maybeSingle(),
    supabase.from('courses').select('title').eq('id', row.course_id).maybeSingle(),
  ]);
  return {
    code: row.certificate_code,
    holderName: (profile as { display_name: string } | null)?.display_name ?? 'A Nexa learner',
    courseTitle: (course as { title: string } | null)?.title ?? 'a Nexa course',
    issuedAt: row.issued_at,
  };
}

/** Feeds the "Courses" part of the profile page's combined Achievements section
 *  -- same certificates_read_any policy as getCertificate, so this works for
 *  anyone's profile, not just the signed-in learner's own. */
export async function listCertificates(userId: string): Promise<CertificateSummary[]> {
  const { data, error } = await supabase
    .from('certificates').select('certificate_code, issued_at, course_id').eq('user_id', userId).order('issued_at', { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as { certificate_code: string; issued_at: string; course_id: string }[];
  if (rows.length === 0) return [];
  const { data: courseRows, error: courseError } = await supabase
    .from('courses').select('id, title').in('id', Array.from(new Set(rows.map((r) => r.course_id))));
  if (courseError) throw courseError;
  const titleById = new Map((courseRows ?? []).map((c) => [(c as { id: string }).id, (c as { title: string }).title]));
  return rows.map((r) => ({
    code: r.certificate_code, courseTitle: titleById.get(r.course_id) ?? 'a Nexa course', issuedAt: r.issued_at,
  }));
}
