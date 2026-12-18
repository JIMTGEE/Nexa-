import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mic } from 'lucide-react';
import MusicSubNav from './MusicSubNav';
import { listShows, type ShowSummary } from '../../services/podcasts';

export default function PodcastsPage() {
  const [shows, setShows] = useState<ShowSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listShows().then((s) => active && setShows(s)).catch(() => active && setError('Could not load podcasts.'));
    return () => { active = false; };
  }, []);

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><Mic size={20} /></span>
        <h1>Podcasts</h1>
      </div>
      <MusicSubNav />
      <p className="empty">Nothing plays here until an episode's rights are documented — this catalog is placeholder demo audio for now.</p>
      {error && <p role="alert" className="error">{error}</p>}
      {shows === null ? (
        <p role="status" className="status">Loading…</p>
      ) : shows.length === 0 ? (
        <p className="empty">No shows yet.</p>
      ) : (
        <ul className="list">
          {shows.map((s) => (
            <li key={s.id}>
              <Link to={`/music/podcasts/${s.slug}`}>
                {s.title}
                <small className="card-sub">{s.hostName}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
