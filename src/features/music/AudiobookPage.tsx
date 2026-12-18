import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Play } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { usePlayer } from '../../app/PlayerProvider';
import { getBook, saveChapterProgress, type BookDetail } from '../../services/audiobooks';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function AudiobookPage() {
  const { bookSlug = '' } = useParams();
  const me = useAuth().session!.user.id;
  const player = usePlayer();
  const [book, setBook] = useState<BookDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastSaved = useRef<{ id: string; sec: number }>({ id: '', sec: -1 });

  useEffect(() => {
    let active = true;
    setBook(null); setError(null);
    getBook(bookSlug, me).then((b) => active && setBook(b)).catch(() => active && setError('Could not load this audiobook.'));
    return () => { active = false; };
  }, [bookSlug, me]);

  // Autosave resume position: every ~10s while this book's chapter is playing, and
  // once more when it pauses -- mirrors the podcast ShowPage / Learn lesson_progress.
  useEffect(() => {
    if (!book || !player.track) return;
    const chapter = book.chapters.find((c) => c.id === player.track!.id);
    if (!chapter) return;
    const sec = Math.floor(player.position);
    const last = lastSaved.current;
    const dueWhilePlaying = player.isPlaying && (last.id !== player.track.id || sec - last.sec >= 10 || sec < last.sec);
    const dueOnPause = !player.isPlaying && (last.id !== player.track.id || last.sec !== sec);
    if (!dueWhilePlaying && !dueOnPause) return;
    lastSaved.current = { id: player.track.id, sec };
    const completed = player.duration > 0 && player.duration - sec < 15;
    void saveChapterProgress(me, chapter.id, sec, completed);
  }, [player.position, player.isPlaying, player.track, player.duration, book, me]);

  if (error) {
    return (
      <section>
        <h1>Audiobooks</h1>
        <p role="alert" className="error">{error}</p>
        <Link to="/music/audiobooks">Back to audiobooks</Link>
      </section>
    );
  }
  if (!book) return <p role="status" className="status">Loading…</p>;

  return (
    <section>
      <h1>{book.title}</h1>
      <p className="card-sub">{book.authorName} · narrated by {book.narratorName}</p>
      <p className="course-description">{book.description}</p>
      {book.chapters.length === 0 ? (
        <p className="empty">No chapters yet.</p>
      ) : (
        <ul className="list">
          {book.chapters.map((c, i) => (
            <li key={c.id} className="track-row-item">
              <button
                className="track-row"
                aria-pressed={player.track?.id === c.id && player.isPlaying}
                onClick={() => player.play(book.chapters, i, c.progress?.completed ? 0 : (c.progress?.positionSeconds ?? 0))}
              >
                {c.progress?.completed
                  ? <CheckCircle2 aria-hidden="true" size={18} className="lesson-done-icon" />
                  : <Play aria-hidden="true" size={18} />}
                <span className="track-row-text">
                  <span className="track-row-title">{c.title}</span>
                  <small className="card-sub">
                    {c.progress?.completed
                      ? 'Completed'
                      : c.progress && c.progress.positionSeconds > 0
                        ? `Resume at ${formatTime(c.progress.positionSeconds)}`
                        : c.duration_seconds ? formatTime(c.duration_seconds) : ''}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p><Link to="/music/audiobooks">Back to audiobooks</Link></p>
    </section>
  );
}
