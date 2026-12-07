import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Music as MusicIcon, Play } from 'lucide-react';
import { usePlayer } from '../../app/PlayerProvider';
import { listPlaylists, listTracks, type PlaylistSummary, type Track } from '../../services/music';

export default function MusicPage() {
  const player = usePlayer();
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [playlists, setPlaylists] = useState<PlaylistSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listTracks(), listPlaylists()])
      .then(([t, p]) => { if (active) { setTracks(t); setPlaylists(p); } })
      .catch(() => active && setError('Could not load the music catalog.'));
    return () => { active = false; };
  }, []);

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><MusicIcon size={20} /></span>
        <h1>Music</h1>
      </div>
      <p className="empty">Nothing plays here until a track's rights are documented — this catalog is placeholder demo audio for now.</p>
      {error && <p role="alert" className="error">{error}</p>}

      <h2>Playlists</h2>
      {playlists === null ? (
        <SkeletonList rows={1} />
      ) : playlists.length === 0 ? (
        <p className="empty">No playlists yet.</p>
      ) : (
        <ul className="list">
          {playlists.map((p) => (
            <li key={p.id}>
              <Link to={`/music/playlists/${p.id}`}>
                {p.title}
                {p.description && <small className="card-sub">{p.description}</small>}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <h2>All tracks</h2>
      {tracks === null ? (
        <SkeletonList rows={4} />
      ) : tracks.length === 0 ? (
        <p className="empty">No tracks yet.</p>
      ) : (
        <ul className="list">
          {tracks.map((t, i) => (
            <li key={t.id}>
              <button
                className="track-row"
                aria-pressed={player.track?.id === t.id && player.isPlaying}
                onClick={() => player.play(tracks, i)}
              >
                <Play aria-hidden="true" size={18} />
                <span className="track-row-text">
                  <span className="track-row-title">{t.title}</span>
                  <small className="card-sub">{t.artist_name}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SkeletonList({ rows }: { rows: number }) {
  return (
    <ul className="list" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => <li key={i} className="skeleton" />)}
    </ul>
  );
}
