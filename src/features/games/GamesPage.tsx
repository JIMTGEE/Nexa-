import { Link } from 'react-router-dom';
import { Gamepad2 } from 'lucide-react';

export default function GamesPage() {
  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><Gamepad2 size={20} /></span>
        <h1>Games</h1>
      </div>
      <p className="empty">One lightweight game for now. Scores are private to you — there’s no leaderboard yet.</p>
      <ul className="list">
        <li><Link to="/games/goal-rush">Goal Rush — a timing game, 10 shots a round</Link></li>
      </ul>
    </section>
  );
}
