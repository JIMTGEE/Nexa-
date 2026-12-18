import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Playable } from '../services/playable';

type PlayerState = {
  queue: Playable[];
  index: number;
  track: Playable | null;
  isPlaying: boolean;
  position: number;
  duration: number;
  volume: number;
};

type PlayerApi = PlayerState & {
  /** Starts a queue at the given index (defaults to 0), optionally resuming from a
   *  saved position (defaults to 0) -- this is the only way playback starts. Works
   *  for any Playable: a music track, a podcast episode, or an audiobook chapter. */
  play: (queue: Playable[], startIndex?: number, startPosition?: number) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  next: () => void;
  prev: () => void;
  setVolume: (v: number) => void;
};

const Ctx = createContext<PlayerApi | null>(null);
export const usePlayer = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
};

/** Owns the one and only <audio> element in the app, so Home and Music (or anywhere
 *  else) can never end up with two tracks playing at once — that was a bug in the
 *  original prototype. Mount this once, above the router's <Outlet/>. */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<PlayerState>({
    queue: [], index: -1, track: null, isPlaying: false, position: 0, duration: 0, volume: 1,
  });

  if (!audioRef.current && typeof Audio !== 'undefined') {
    audioRef.current = new Audio();
    audioRef.current.preload = 'metadata';
  }

  const play = useCallback((queue: Playable[], startIndex = 0, startPosition = 0) => {
    const audio = audioRef.current;
    if (!audio || queue.length === 0) return;
    const index = Math.max(0, Math.min(startIndex, queue.length - 1));
    const track = queue[index];
    setState((s) => ({ ...s, queue, index, track, position: startPosition, isPlaying: true }));
    audio.src = track.playback_reference;
    audio.currentTime = startPosition;
    void audio.play().catch(() => setState((s) => ({ ...s, isPlaying: false })));
  }, []);

  const goTo = useCallback((delta: number) => {
    setState((s) => {
      if (s.queue.length === 0) return s;
      const nextIndex = s.index + delta;
      if (nextIndex < 0 || nextIndex >= s.queue.length) {
        audioRef.current?.pause();
        return { ...s, isPlaying: false };
      }
      const track = s.queue[nextIndex];
      const audio = audioRef.current;
      if (audio) {
        audio.src = track.playback_reference;
        audio.currentTime = 0;
        void audio.play().catch(() => setState((p) => ({ ...p, isPlaying: false })));
      }
      return { ...s, index: nextIndex, track, position: 0, isPlaying: true };
    });
  }, []);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    if (audio.paused) void audio.play().catch(() => {});
    else audio.pause();
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seconds;
    setState((s) => ({ ...s, position: seconds }));
  }, []);

  const setVolume = useCallback((v: number) => {
    const audio = audioRef.current;
    const clamped = Math.max(0, Math.min(1, v));
    if (audio) audio.volume = clamped;
    setState((s) => ({ ...s, volume: clamped }));
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    const onTime = () => setState((s) => ({ ...s, position: audio.currentTime }));
    const onMeta = () => setState((s) => ({ ...s, duration: audio.duration || 0 }));
    const onPlay = () => setState((s) => ({ ...s, isPlaying: true }));
    const onPause = () => setState((s) => ({ ...s, isPlaying: false }));
    const onEnded = () => goTo(1);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
  }, [goTo]);

  const api = useMemo<PlayerApi>(() => ({
    ...state, play, togglePlay, seek, setVolume,
    next: () => goTo(1), prev: () => goTo(-1),
  }), [state, play, togglePlay, seek, setVolume, goTo]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
