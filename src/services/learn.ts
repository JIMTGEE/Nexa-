import { supabase } from '../lib/supabase';

export type LessonStep = { term: string; translation: string; example?: string };
export type LessonSummary = { id: string; slug: string; title: string; subject: string; stepCount: number };
export type Lesson = { id: string; slug: string; title: string; subject: string; steps: LessonStep[] };
export type Progress = { step: number; status: 'in_progress' | 'completed' };

export async function listLessons(): Promise<LessonSummary[]> {
  const { data, error } = await supabase.from('lessons').select('id, slug, title, subject, steps').order('subject').order('published_at');
  if (error) throw error;
  return (data ?? []).map((l) => ({ id: l.id, slug: l.slug, title: l.title, subject: l.subject, stepCount: (l.steps as LessonStep[]).length }));
}

/** Groups lessons by subject, preserving each subject's first-seen order. */
export function groupBySubject(lessons: LessonSummary[]): { subject: string; lessons: LessonSummary[] }[] {
  const order: string[] = [];
  const bySubject = new Map<string, LessonSummary[]>();
  for (const l of lessons) {
    if (!bySubject.has(l.subject)) { bySubject.set(l.subject, []); order.push(l.subject); }
    bySubject.get(l.subject)!.push(l);
  }
  return order.map((subject) => ({ subject, lessons: bySubject.get(subject)! }));
}

export async function getLesson(slug: string): Promise<Lesson> {
  const { data, error } = await supabase.from('lessons').select('id, slug, title, subject, steps').eq('slug', slug).single();
  if (error) throw error;
  return data as Lesson;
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
