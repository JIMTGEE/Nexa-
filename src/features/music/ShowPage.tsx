import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Play } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { usePlayer } from '../../app/PlayerProvider';
import { getShow, saveEpisodeProgress, type ShowDetail } from '../../services/podcasts';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function ShowPage() {
  const { showSlug = '' } = useParams();
  const me = useAuth().session!.user.id;
  const player = usePlayer();
  const [show, setShow] = useState<ShowDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastSaved = useRef<{ id: string; sec: number }>({ id: '', sec: -1 });

  useEffect(() => {
    let active = true;
    setShow(null); setError(null);
    getShow(showSlug, me).then((s) => active && setShow(s)).catch(() => active && setError('Could not load this show.'));
    return () => { active = false; };
  }, [showSlug, me]);

  // Autosave resume position: every ~10s while this show's episode is playing, and
  // once more when it pauses -- mirrors the lesson_progress pattern in Learn.
  useEffect(() => {
    if (!show || !player.track) return;
    const episode = show.episodes.find((e) => e.id === player.track!.id);
    if (!episode) return;
    const sec = Math.floor(player.position);
    const last = lastSaved.current;
    const dueWhilePlaying = player.isPlaying && (last.id !== player.track.id || sec - last.sec >= 10 || sec < last.sec);
    const dueOnPause = !player.isPlaying && (last.id !== player.track.id || last.sec !== sec);
    if (!dueWhilePlaying && !dueOnPause) return;
    lastSaved.current = { id: player.track.id, sec };
    const completed = player.duration > 0 && player.duration - sec < 15;
    void saveEpisodeProgress(me, episode.id, sec, completed);
  }, [player.position, player.isPlaying, player.track, player.duration, show, me]);

  if (error) {
    return (
      <section>
        <h1>Podcasts</h1>
        <p role="alert" className="error">{error}</p>
        <Link to="/music/podcasts">Back to podcasts</Link>
      </section>
    );
  }
  if (!show) return <p role="status" className="status">Loading…</p>;

  return (
    <section>
      <h1>{show.title}</h1>
      <p className="card-sub">{show.hostName}</p>
      <p className="course-description">{show.description}</p>
      {show.episodes.length === 0 ? (
        <p className="empty">No episodes yet.</p>
      ) : (
        <ul className="list">
          {show.episodes.map((e, i) => (
            <li key={e.id} className="track-row-item">
              <button
                className="track-row"
                aria-pressed={player.track?.id === e.id && player.isPlaying}
                onClick={() => player.play(show.episodes, i, e.progress?.completed ? 0 : (e.progress?.positionSeconds ?? 0))}
              >
                {e.progress?.completed
                  ? <CheckCircle2 aria-hidden="true" size={18} className="lesson-done-icon" />
                  : <Play aria-hidden="true" size={18} />}
                <span className="track-row-text">
                  <span className="track-row-title">{e.title}</span>
                  <small className="card-sub">
                    {e.progress?.completed
                      ? 'Completed'
                      : e.progress && e.progress.positionSeconds > 0
                        ? `Resume at ${formatTime(e.progress.positionSeconds)}`
                        : e.duration_seconds ? formatTime(e.duration_seconds) : ''}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p><Link to="/music/podcasts">Back to podcasts</Link></p>
    </section>
  );
}
