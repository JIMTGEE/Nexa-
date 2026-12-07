import { useEffect } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { usePlayer } from '../app/PlayerProvider';

function fmt(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Mounted once in the app shell, above the tab bar. Shows nothing until a track has
 *  been started, then stays visible across every tab — it's the one shared player. */
export default function NowPlayingBar() {
  const { track, isPlaying, position, duration, togglePlay, seek, next, prev } = usePlayer();

  // Lets the app shell's layout (main content padding, the chat composer) reserve
  // space for this bar only while it's actually showing, instead of a permanent gap.
  useEffect(() => {
    document.documentElement.style.setProperty('--now-playing-h', track ? '4.75rem' : '0px');
  }, [track]);

  if (!track) return null;

  const progress = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  return (
    <div className="now-playing" role="region" aria-label="Now playing">
      <div className="now-playing-progress" style={{ width: `${progress}%` }} aria-hidden="true" />
      <div className="now-playing-info">
        <p className="now-playing-title">{track.title}</p>
        <p className="now-playing-artist">{track.artist_name}</p>
      </div>
      <div className="now-playing-controls">
        <button className="icon-btn" aria-label="Previous track" onClick={prev}><SkipBack aria-hidden="true" size={18} /></button>
        <button className="primary now-playing-toggle" aria-label={isPlaying ? 'Pause' : 'Play'} onClick={togglePlay}>
          {isPlaying ? <Pause aria-hidden="true" size={18} /> : <Play aria-hidden="true" size={18} />}
        </button>
        <button className="icon-btn" aria-label="Next track" onClick={next}><SkipForward aria-hidden="true" size={18} /></button>
      </div>
      <div className="now-playing-scrub">
        <span aria-hidden="true">{fmt(position)}</span>
        <input
          type="range" min={0} max={duration || 0} step={1} value={Math.min(position, duration || 0)}
          aria-label="Seek" onChange={(e) => seek(Number(e.target.value))}
        />
        <span aria-hidden="true">{fmt(duration)}</span>
      </div>
    </div>
  );
}
