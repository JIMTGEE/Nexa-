import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ListPlus, Music as MusicIcon, Play, Plus } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { usePlayer } from '../../app/PlayerProvider';
import {
  addTrackToMyPlaylist, createMyPlaylist, listMyPlaylists, listPlaylists, listTracks,
  type PlaylistSummary, type Track, type UserPlaylistSummary,
} from '../../services/music';
import MusicSubNav from './MusicSubNav';

export default function MusicPage() {
  const me = useAuth().session!.user.id;
  const player = usePlayer();
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [playlists, setPlaylists] = useState<PlaylistSummary[] | null>(null);
  const [myPlaylists, setMyPlaylists] = useState<UserPlaylistSummary[] | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function loadMine() {
    return listMyPlaylists(me).then(setMyPlaylists);
  }

  useEffect(() => {
    let active = true;
    Promise.all([listTracks(), listPlaylists(), loadMine()])
      .then(([t, p]) => { if (active) { setTracks(t); setPlaylists(p); } })
      .catch(() => active && setError('Could not load the music catalog.'));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onCreatePlaylist(e: FormEvent) {
    e.preventDefault();
    if (newTitle.trim().length === 0) return;
    setCreating(true);
    try { await createMyPlaylist(me, newTitle.trim()); setNewTitle(''); await loadMine(); }
    catch { setError('Could not create the playlist.'); }
    finally { setCreating(false); }
  }

  async function onAddTrack(playlistId: string, trackId: string) {
    try { await addTrackToMyPlaylist(playlistId, trackId); setAddingTo(null); await loadMine(); }
    catch { setError('Could not add that track.'); }
  }

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><MusicIcon size={20} /></span>
        <h1>Music</h1>
      </div>
      <MusicSubNav />
      <p className="empty">Nothing plays here until a track's rights are documented — this catalog is placeholder demo audio for now.</p>
      {error && <p role="alert" className="error">{error}</p>}

      <h2>Your playlists</h2>
      <form className="comment-form" onSubmit={onCreatePlaylist}>
        <input
          value={newTitle} onChange={(e) => setNewTitle(e.target.value)} maxLength={60}
          placeholder="New playlist name…" aria-label="New playlist name"
        />
        <button disabled={creating || newTitle.trim().length === 0} aria-label="Create playlist">
          <Plus aria-hidden="true" size={18} />
        </button>
      </form>
      {myPlaylists === null ? (
        <SkeletonList rows={1} />
      ) : myPlaylists.length === 0 ? (
        <p className="empty">You have not made a playlist yet.</p>
      ) : (
        <ul className="list">
          {myPlaylists.map((p) => (
            <li key={p.id}>
              <Link to={`/music/my/${p.id}`}>
                {p.title}
                <small className="card-sub">{p.trackCount} track{p.trackCount === 1 ? '' : 's'}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}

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
            <li key={t.id} className="track-row-item">
              <div className="track-row-main">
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
                <button
                  className="icon-btn" aria-label={`Add ${t.title} to a playlist`}
                  onClick={() => setAddingTo(addingTo === t.id ? null : t.id)}
                >
                  <ListPlus aria-hidden="true" size={18} />
                </button>
              </div>
              {addingTo === t.id && (
                myPlaylists && myPlaylists.length > 0 ? (
                  <ul className="list playlist-picker">
                    {myPlaylists.map((p) => (
                      <li key={p.id}>
                        <button onClick={() => void onAddTrack(p.id, t.id)}>{p.title}</button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty">Make a playlist above first.</p>
                )
              )}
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
