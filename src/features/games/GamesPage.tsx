import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Coins, Gamepad2, Sparkles, Swords, Target } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { getPlayerBadges, getPlayerRewards, type Badge, type PlayerRewards } from '../../services/rewards';

export default function GamesPage() {
  const me = useAuth().session!.user.id;
  const [rewards, setRewards] = useState<PlayerRewards | null>(null);
  const [badges, setBadges] = useState<Badge[] | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getPlayerRewards(me), getPlayerBadges(me)])
      .then(([r, b]) => { if (active) { setRewards(r); setBadges(b); } })
      .catch(() => { if (active) { setRewards({ coins: 0, xp: 0 }); setBadges([]); } });
    return () => { active = false; };
  }, [me]);

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><Gamepad2 size={20} /></span>
        <h1>Games</h1>
      </div>

      <div className="rewards-strip">
        <span className="rewards-pill"><Coins size={16} aria-hidden="true" /> {rewards?.coins ?? '–'}</span>
        <span className="rewards-pill"><Sparkles size={16} aria-hidden="true" /> {rewards?.xp ?? '–'} XP</span>
        {badges && badges.length > 0 && (
          <span className="rewards-pill"><Award size={16} aria-hidden="true" /> {badges.length} badge{badges.length === 1 ? '' : 's'}</span>
        )}
      </div>

      <Link to="/games/challenges" className="link games-challenges-link">
        <Swords size={16} aria-hidden="true" /> Challenges &amp; matches
      </Link>

      <h2>Play against a friend</h2>
      <ul className="list">
        <li>
          <Link to="/games/challenges?new=chess">
            Chess <span className="card-sub">Classic 1v1 — take turns, play whenever you're free</span>
          </Link>
        </li>
        <li>
          <Link to="/games/challenges?new=quiz_battle">
            Quiz battle <span className="card-sub">Five questions each — highest score wins</span>
          </Link>
        </li>
      </ul>

      <h2>Play solo</h2>
      <ul className="list">
        <li>
          <Link to="/games/sudoku">
            Sudoku <span className="card-sub">Pick a difficulty, earn coins and XP for every puzzle you solve</span>
          </Link>
        </li>
        <li>
          <Link to="/games/goal-rush">
            Goal Rush <span className="card-sub">A timing game, 10 shots a round</span>
          </Link>
        </li>
      </ul>

      {badges && badges.length > 0 && (
        <>
          <h2>Your badges</h2>
          <ul className="badge-grid">
            {badges.map((b) => (
              <li key={b.code} className="badge-chip" title={b.description}>
                <Target size={16} aria-hidden="true" /> {b.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
