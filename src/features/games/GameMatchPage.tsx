import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import {
  getMatch, respondToChallenge, resignMatch, subscribeToMatch,
  type ChessState, type MatchDetail,
} from '../../services/gameMatches';
import ChessBoard from './ChessBoard';
import QuizBattleView from './QuizBattleView';

const GAME_LABEL = { chess: 'Chess', quiz_battle: 'Quiz battle' } as const;

export default function GameMatchPage() {
  const { id = '' } = useParams();
  const me = useAuth().session!.user.id;
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    getMatch(id).then((m) => (m ? setMatch(m) : setNotFound(true))).catch(() => setError('Could not load this match.'));
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => subscribeToMatch(id, load), [id, load]);

  async function respond(accept: boolean) {
    setBusy(true);
    try { await respondToChallenge(id, accept); load(); }
    catch { setError('Could not respond to this challenge.'); }
    finally { setBusy(false); }
  }

  async function resign() {
    setBusy(true);
    try { await resignMatch(id); load(); }
    catch { setError('Could not resign.'); }
    finally { setBusy(false); }
  }

  if (notFound) {
    return (
      <section>
        <h1>Match</h1>
        <p className="empty">Could not find this match.</p>
        <Link to="/games/challenges">Back to challenges</Link>
      </section>
    );
  }
  if (error && !match) return <section><p role="alert" className="error">{error}</p></section>;
  if (!match) return <p role="status" className="status">Loading…</p>;

  return (
    <section>
      <div className="page-head">
        <h1>{GAME_LABEL[match.gameType]} vs {match.opponentName}</h1>
      </div>
      {error && <p role="alert" className="error">{error}</p>}

      {match.status === 'pending' && match.createdBy !== me && (
        <div className="challenge-actions">
          <button type="button" className="secondary" disabled={busy} onClick={() => void respond(false)}>Decline</button>
          <button type="button" className="primary" disabled={busy} onClick={() => void respond(true)}>Accept</button>
        </div>
      )}
      {match.status === 'pending' && match.createdBy === me && (
        <p className="status">Waiting for {match.opponentName} to respond.</p>
      )}
      {match.status === 'declined' && <p className="empty">This challenge was declined.</p>}

      {(match.status === 'active' || match.status === 'completed') && match.gameType === 'chess' && (
        <>
          <p className="card-sub">You're playing {match.createdBy === me ? 'White' : 'Black'}</p>
          <ChessBoard
            matchId={match.id}
            state={match.state as ChessState}
            isMyTurn={match.status === 'active' && match.turnUserId === me}
            myColor={match.createdBy === me ? 'w' : 'b'}
            onMoved={load}
          />
          {match.status === 'completed' && (
            <p className="quiz-result-verdict">
              {!match.winnerId ? "It's a draw" : match.winnerId === me ? 'You won!' : `${match.opponentName} won`}
            </p>
          )}
          {match.status === 'active' && (
            <button type="button" className="secondary" disabled={busy} onClick={() => void resign()}>Resign</button>
          )}
        </>
      )}

      {(match.status === 'active' || match.status === 'completed') && match.gameType === 'quiz_battle' && (
        <>
          <QuizBattleView match={match} me={me} onAnswered={load} />
          {match.status === 'active' && (
            <button type="button" className="secondary" disabled={busy} onClick={() => void resign()}>Forfeit</button>
          )}
        </>
      )}

      <p><Link to="/games/challenges">Back to challenges</Link></p>
    </section>
  );
}
