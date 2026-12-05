import { useCallback, useEffect, useRef, useState } from 'react';
import { advance, isHit, randomZoneStart, SHOTS, ZONE_WIDTH, type Direction } from '../../lib/goalRush';
import { myRecentScores, submitScore, type ScoreRow } from '../../services/games';

const GAME_ID = 'goal-rush';

type Phase = 'playing' | 'done';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export default function GoalRush() {
  const [ball, setBall] = useState(0);
  const [zoneStart, setZoneStart] = useState(() => randomZoneStart());
  const [shot, setShot] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastResult, setLastResult] = useState<'hit' | 'miss' | null>(null);
  const [phase, setPhase] = useState<Phase>('playing');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [recent, setRecent] = useState<ScoreRow[] | null>(null);
  const dirRef = useRef<Direction>(1);
  const rafRef = useRef<number>();
  const lastTsRef = useRef<number>();
  const ballRef = useRef(0);
  ballRef.current = ball;

  useEffect(() => {
    let active = true;
    myRecentScores(GAME_ID).then((rows) => active && setRecent(rows)).catch(() => active && setRecent([]));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    function tick(ts: number) {
      if (lastTsRef.current == null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      const next = advance(ballRef.current, dirRef.current, dt);
      dirRef.current = next.dir;
      setBall(next.position);
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = undefined;
    };
  }, [phase, shot]);

  const shoot = useCallback(() => {
    if (phase !== 'playing') return;
    const hit = isHit(ballRef.current, zoneStart);
    setLastResult(hit ? 'hit' : 'miss');
    setHits((h) => h + (hit ? 1 : 0));
    const nextShot = shot + 1;
    if (nextShot >= SHOTS) {
      setPhase('done');
    } else {
      setShot(nextShot);
      setZoneStart(randomZoneStart());
      dirRef.current = 1;
    }
  }, [phase, zoneStart, shot]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === 'Space') { e.preventDefault(); shoot(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shoot]);

  async function save() {
    setSaveState('saving');
    try {
      await submitScore(GAME_ID, hits);
      setSaveState('saved');
      setRecent((r) => [{ score: hits, created_at: new Date().toISOString() }, ...(r ?? [])].slice(0, 5));
    } catch {
      setSaveState('error');
    }
  }

  function again() {
    setBall(0); setZoneStart(randomZoneStart()); setShot(0); setHits(0);
    setLastResult(null); setPhase('playing'); setSaveState('idle'); dirRef.current = 1;
  }

  return (
    <section>
      <h1>Goal Rush</h1>
      <p className="empty">Tap Shoot — or press Space — the instant the ball is in the gold zone. {SHOTS} shots a round.</p>

      {phase === 'playing' ? (
        <>
          <p aria-live="polite">Shot {shot + 1} of {SHOTS} · Goals {hits}</p>
          <div className="goalrush-track" role="img" aria-label={`Ball at ${Math.round(ball)} percent of the track`}>
            <div className="goalrush-zone" style={{ left: `${zoneStart}%`, width: `${ZONE_WIDTH}%` }} />
            <div className="goalrush-ball" style={{ left: `${ball}%` }} />
          </div>
          <button className="primary" onClick={shoot}>Shoot</button>
          {lastResult && (
            <p role="status" className={lastResult === 'hit' ? 'notice' : 'error'}>
              {lastResult === 'hit' ? 'Goal!' : 'Missed.'}
            </p>
          )}
        </>
      ) : (
        <>
          <p>Round over — {hits} / {SHOTS} goals.</p>
          {saveState === 'saved' ? (
            <p className="notice">Score saved.</p>
          ) : saveState === 'error' ? (
            <p role="alert" className="error">Could not save that score — wait a few seconds and try again.</p>
          ) : (
            <button className="primary" disabled={saveState === 'saving'} onClick={() => void save()}>
              {saveState === 'saving' ? 'Saving…' : 'Save score'}
            </button>
          )}
          <button onClick={again}>Play again</button>
        </>
      )}

      {recent && recent.length > 0 && (
        <>
          <h2>Your recent scores</h2>
          <ul className="list">
            {recent.map((r, i) => (
              <li key={i}>{r.score} / {SHOTS} · {new Date(r.created_at).toLocaleDateString()}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
