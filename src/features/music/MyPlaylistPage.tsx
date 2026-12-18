import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Copy, Pencil, Play, Share2, Trash2, X } from 'lucide-react';
import { usePlayer } from '../../app/PlayerProvider';
import {
  deleteMyPlaylist, getMyPlaylist, removeTrackFromMyPlaylist, renameMyPlaylist, setPlaylistShared,
  type UserPlaylist,
} from '../../services/music';

export default function MyPlaylistPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const player = usePlayer();
  const [playlist, setPlaylist] = useState<UserPlaylist | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  function load() {
    return getMyPlaylist(id).then((p) => { setPlaylist(p); setTitle(p.title); });
  }

  useEffect(() => {
    let active = true;
    setPlaylist(null); setError(null);
    load().catch(() => active && setError('Could not load this playlist.'));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function onRename(e: FormEvent) {
    e.preventDefault();
    if (!playlist || title.trim().length === 0) return;
    setBusy(true);
    try { await renameMyPlaylist(playlist.id, title.trim()); setPlaylist({ ...playlist, title: title.trim() }); setRenaming(false); }
    catch { setError('Could not rename this playlist.'); }
    finally { setBusy(false); }
  }

  async function onDelete() {
    if (!playlist) return;
    setBusy(true);
    try { await deleteMyPlaylist(playlist.id); navigate('/music'); }
    catch { setError('Could not delete this playlist.'); setBusy(false); }
  }

  async function onRemoveTrack(trackId: string) {
    if (!playlist) return;
    setPlaylist({ ...playlist, tracks: playlist.tracks.filter((t) => t.id !== trackId) });
    try { await removeTrackFromMyPlaylist(playlist.id, trackId); }
    catch { setError('Could not remove that track.'); await load().catch(() => {}); }
  }

  async function onToggleShare() {
    if (!playlist) return;
    const next = !playlist.isShared;
    setSharing(true);
    try { await setPlaylistShared(playlist.id, next); setPlaylist({ ...playlist, isShared: next }); setCopied(false); }
    catch { setError('Could not change sharing for this playlist.'); }
    finally { setSharing(false); }
  }

  async function onCopyLink() {
    if (!playlist) return;
    const url = `${window.location.origin}/music/shared/${playlist.id}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setError('Could not copy the link — you can select and copy it instead.'); }
  }

  if (error && !playlist) {
    return (
      <section>
        <h1>Music</h1>
        <p role="alert" className="error">{error}</p>
        <Link to="/music">Back to music</Link>
      </section>
    );
  }
  if (!playlist) return <p role="status" className="status">Loading…</p>;

  return (
    <section>
      {renaming ? (
        <form className="comment-form" onSubmit={onRename}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} aria-label="Playlist name" autoFocus />
          <button className="primary" disabled={busy || title.trim().length === 0}>Save</button>
          <button type="button" className="icon-btn" aria-label="Cancel rename" onClick={() => { setRenaming(false); setTitle(playlist.title); }}>
            <X aria-hidden="true" size={18} />
          </button>
        </form>
      ) : (
        <div className="playlist-head">
          <h1>{playlist.title}</h1>
          <button
            className="icon-btn" aria-label={playlist.isShared ? 'Stop sharing playlist' : 'Share playlist'}
            aria-pressed={playlist.isShared} disabled={sharing} onClick={() => void onToggleShare()}
          >
            <Share2 aria-hidden="true" size={18} />
          </button>
          <button className="icon-btn" aria-label="Rename playlist" onClick={() => setRenaming(true)}>
            <Pencil aria-hidden="true" size={18} />
          </button>
          <button className="icon-btn" aria-label="Delete playlist" disabled={busy} onClick={() => void onDelete()}>
            <Trash2 aria-hidden="true" size={18} />
          </button>
        </div>
      )}
      {playlist.isShared && (
        <div className="share-box">
          <p className="card-sub">Anyone signed in to Nexa can view this playlist (not edit it) with this link:</p>
          <div className="share-link-row">
            <code className="share-link">{`${window.location.origin}/music/shared/${playlist.id}`}</code>
            <button className="icon-btn" aria-label="Copy share link" onClick={() => void onCopyLink()}>
              {copied ? <Check aria-hidden="true" size={18} /> : <Copy aria-hidden="true" size={18} />}
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}

      {playlist.tracks.length === 0 ? (
        <p className="empty">No tracks yet — add some from the Music page.</p>
      ) : (
        <ul className="list">
          {playlist.tracks.map((t, i) => (
            <li key={t.id} className="track-row-item">
              <div className="track-row-main">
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
                <button className="icon-btn" aria-label={`Remove ${t.title}`} onClick={() => void onRemoveTrack(t.id)}>
                  <X aria-hidden="true" size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p><Link to="/music">Back to music</Link></p>
    </section>
  );
}
