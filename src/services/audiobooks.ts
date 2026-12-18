import { supabase } from '../lib/supabase';
import type { Playable } from './playable';

export type BookSummary = { id: string; slug: string; title: string; authorName: string; narratorName: string; description: string };
export type ChapterProgress = { positionSeconds: number; completed: boolean };
export type Chapter = Playable & { chapterNumber: number; progress: ChapterProgress | null };
export type BookDetail = BookSummary & { chapters: Chapter[] };

type BookRow = { id: string; slug: string; title: string; author_name: string; narrator_name: string; description: string };
type ChapterRow = { id: string; title: string; playback_reference: string; duration_seconds: number | null; chapter_number: number };
type ProgressRow = { chapter_id: string; position_seconds: number; completed: boolean };

export async function listBooks(): Promise<BookSummary[]> {
  const { data, error } = await supabase
    .from('audiobooks').select('id, slug, title, author_name, narrator_name, description').order('created_at');
  if (error) throw error;
  return ((data ?? []) as BookRow[]).map((b) => ({
    id: b.id, slug: b.slug, title: b.title, authorName: b.author_name, narratorName: b.narrator_name, description: b.description,
  }));
}

/** Chapters come back mapped onto the shared Playable shape, same as podcast
 *  episodes -- the book's title stands in for "artist_name" so the whole chapter
 *  list can be handed straight to player.play(). */
export async function getBook(slug: string, userId: string): Promise<BookDetail> {
  const { data: book, error: bookError } = await supabase
    .from('audiobooks').select('id, slug, title, author_name, narrator_name, description').eq('slug', slug).single();
  if (bookError) throw bookError;
  const b = book as BookRow;

  const { data: chapterRows, error: chapterError } = await supabase
    .from('audiobook_chapters')
    .select('id, title, playback_reference, duration_seconds, chapter_number')
    .eq('book_id', b.id).order('chapter_number');
  if (chapterError) throw chapterError;

  const chapterIds = ((chapterRows ?? []) as ChapterRow[]).map((c) => c.id);
  const { data: progressRows, error: progressError } = chapterIds.length
    ? await supabase.from('audiobook_progress').select('chapter_id, position_seconds, completed').eq('user_id', userId).in('chapter_id', chapterIds)
    : { data: [] as ProgressRow[], error: null };
  if (progressError) throw progressError;
  const progressByChapter = new Map(((progressRows ?? []) as ProgressRow[]).map((p) => [p.chapter_id, { positionSeconds: p.position_seconds, completed: p.completed }]));

  return {
    id: b.id, slug: b.slug, title: b.title, authorName: b.author_name, narratorName: b.narrator_name, description: b.description,
    chapters: ((chapterRows ?? []) as ChapterRow[]).map((c) => ({
      id: c.id, title: c.title, artist_name: b.title, artwork_path: null,
      playback_reference: c.playback_reference, duration_seconds: c.duration_seconds,
      chapterNumber: c.chapter_number,
      progress: progressByChapter.get(c.id) ?? null,
    })),
  };
}

export async function saveChapterProgress(userId: string, chapterId: string, positionSeconds: number, completed: boolean): Promise<void> {
  const { error } = await supabase.from('audiobook_progress').upsert({
    user_id: userId, chapter_id: chapterId, position_seconds: Math.max(0, Math.floor(positionSeconds)),
    completed, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
