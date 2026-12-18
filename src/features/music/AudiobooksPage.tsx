import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import MusicSubNav from './MusicSubNav';
import { listBooks, type BookSummary } from '../../services/audiobooks';

export default function AudiobooksPage() {
  const [books, setBooks] = useState<BookSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listBooks().then((b) => active && setBooks(b)).catch(() => active && setError('Could not load audiobooks.'));
    return () => { active = false; };
  }, []);

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><BookOpen size={20} /></span>
        <h1>Audiobooks</h1>
      </div>
      <MusicSubNav />
      <p className="empty">Nothing plays here until a chapter's rights are documented — this catalog is placeholder demo audio for now.</p>
      {error && <p role="alert" className="error">{error}</p>}
      {books === null ? (
        <p role="status" className="status">Loading…</p>
      ) : books.length === 0 ? (
        <p className="empty">No audiobooks yet.</p>
      ) : (
        <ul className="list">
          {books.map((b) => (
            <li key={b.id}>
              <Link to={`/music/audiobooks/${b.slug}`}>
                {b.title}
                <small className="card-sub">{b.authorName} · narrated by {b.narratorName}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
