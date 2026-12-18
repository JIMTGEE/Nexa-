import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import { usePlayer } from '../../app/PlayerProvider';
import { getSharedPlaylist, type SharedPlaylist } from '../../services/music';

export default function SharedPlaylistPage() {
  const { id = '' } = useParams();
  const player = usePlayer();
  const [playlist, setPlaylist] = useState<SharedPlaylist | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setPlaylist(null); setError(null);
    getSharedPlaylist(id)
      .then((p) => active && setPlaylist(p))
      .catch(() => active && setError('This playlist is not available. It may be private or no longer shared.'));
    return () => { active = false; };
  }, [id]);

  if (error) {
    return (
      <section>
        <h1>Shared playlist</h1>
        <p role="alert" className="error">{error}</p>
        <Link to="/music">Back to music</Link>
      </section>
    );
  }
  if (!playlist) return <p role="status" className="status">Loading…</p>;

  return (
    <section>
      <h1>{playlist.title}</h1>
      <p className="card-sub">Shared by {playlist.ownerName}</p>
      {playlist.tracks.length === 0 ? (
        <p className="empty">This playlist has no tracks yet.</p>
      ) : (
        <ul className="list">
          {playlist.tracks.map((t, i) => (
            <li key={t.id} className="track-row-item">
              <button
                className="track-row"
                aria-pressed={player.track?.id === t.id && player.isPlaying}
                onClick={() => player.play(playlist.tracks, i)}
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
      <p><Link to="/music">Back to music</Link></p>
    </section>
  );
}
