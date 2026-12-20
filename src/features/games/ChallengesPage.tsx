import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Swords } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { listPeople, type Person } from '../../services/chat';
import {
  createChallenge, listMyMatches, respondToChallenge, type GameType, type MatchSummary,
} from '../../services/gameMatches';

const GAME_LABEL: Record<GameType, string> = { chess: 'Chess', quiz_battle: 'Quiz battle' };

function statusFor(m: MatchSummary, me: string): string {
  if (m.status === 'completed') {
    if (!m.winnerId) return 'Draw';
    return m.winnerId === me ? 'You won' : 'You lost';
  }
  if (m.status === 'active') {
    if (m.gameType === 'chess') return m.turnUserId === me ? 'Your turn' : "Opponent's turn";
    return 'In progress';
  }
  return '';
}

export default function ChallengesPage() {
  const me = useAuth().session!.user.id;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [matches, setMatches] = useState<MatchSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [composing, setComposing] = useState(Boolean(params.get('new')));
  const [gameType, setGameType] = useState<GameType>((params.get('new') as GameType) || 'chess');
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<Person[] | null>(null);
  const [creating, setCreating] = useState(false);

  function load() {
    listMyMatches().then(setMatches).catch(() => setError('Could not load your matches.'));
  }
  useEffect(load, []);

  useEffect(() => {
    if (!composing) return;
    const t = setTimeout(() => listPeople(query).then(setPeople).catch(() => setPeople([])), 250);
    return () => clearTimeout(t);
  }, [composing, query]);

  const { pending, active, completed } = useMemo(() => {
    const rows = matches ?? [];
    return {
      pending: rows.filter((m) => m.status === 'pending'),
      active: rows.filter((m) => m.status === 'active'),
      completed: rows.filter((m) => m.status === 'completed' || m.status === 'declined'),
    };
  }, [matches]);

  async function respond(m: MatchSummary, accept: boolean) {
    setBusyId(m.id);
    try {
      await respondToChallenge(m.id, accept);
      if (accept) navigate(`/games/match/${m.id}`);
      else load();
    } catch {
      setError('Could not respond to this challenge.');
    } finally {
      setBusyId(null);
    }
  }

  async function challenge(p: Person) {
    setCreating(true);
    setError(null);
    try {
      const matchId = await createChallenge(p.id, gameType);
      navigate(`/games/match/${matchId}`);
    } catch {
      setError('Could not send that challenge.');
      setCreating(false);
    }
  }

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><Swords size={20} /></span>
        <h1>Challenges &amp; matches</h1>
      </div>
      {error && <p role="alert" className="error">{error}</p>}

      {composing ? (
        <div className="report-form">
          <label>Game
            <div className="segmented">
              <button type="button" aria-pressed={gameType === 'chess'} onClick={() => setGameType('chess')}>Chess</button>
              <button type="button" aria-pressed={gameType === 'quiz_battle'} onClick={() => setGameType('quiz_battle')}>Quiz battle</button>
            </div>
          </label>
          <label>Challenge someone
            <input
              type="search" placeholder="Search, or leave blank to browse everyone"
              value={query} onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {people === null ? (
            <p role="status" className="status">Loading…</p>
          ) : people.length === 0 ? (
            <p className="empty">No one found.</p>
          ) : (
            <ul className="list">
              {people.filter((p) => p.id !== me).map((p) => (
                <li key={p.id}>
                  <button type="button" disabled={creating} onClick={() => void challenge(p)}>{p.display_name}</button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="secondary" onClick={() => setComposing(false)}>Cancel</button>
        </div>
      ) : (
        <button type="button" className="primary" onClick={() => setComposing(true)}>Challenge someone</button>
      )}

      {matches === null ? (
        <p role="status" className="status">Loading…</p>
      ) : (
        <>
          {pending.length > 0 && (
            <>
              <h2>Challenges</h2>
              <ul className="list">
                {pending.map((m) => (
                  <li key={m.id} className="challenge-row">
                    <span>
                      {m.createdBy === me ? `Waiting on ${m.opponentName}` : `${m.opponentName} challenged you`}
                      <span className="card-sub">{GAME_LABEL[m.gameType]}</span>
                    </span>
                    {m.createdBy !== me && (
                      <span className="challenge-actions">
                        <button type="button" className="secondary" disabled={busyId === m.id} onClick={() => void respond(m, false)}>Decline</button>
                        <button type="button" className="primary" disabled={busyId === m.id} onClick={() => void respond(m, true)}>Accept</button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2>Active matches</h2>
          {active.length === 0 ? (
            <p className="empty">No matches in progress.</p>
          ) : (
            <ul className="list">
              {active.map((m) => (
                <li key={m.id}>
                  <Link to={`/games/match/${m.id}`}>
                    {GAME_LABEL[m.gameType]} vs {m.opponentName} <span className="card-sub">{statusFor(m, me)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {completed.length > 0 && (
            <>
              <h2>Past matches</h2>
              <ul className="list">
                {completed.slice(0, 10).map((m) => (
                  <li key={m.id}>
                    <Link to={`/games/match/${m.id}`}>
                      {GAME_LABEL[m.gameType]} vs {m.opponentName}
                      <span className="card-sub">{m.status === 'declined' ? 'Declined' : statusFor(m, me)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
