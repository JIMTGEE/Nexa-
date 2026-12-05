import { Link } from 'react-router-dom';

export default function GamesPage() {
  return (
    <section>
      <h1>Games</h1>
      <p className="empty">One lightweight game for now. Scores are private to you — there’s no leaderboard yet.</p>
      <ul className="list">
        <li><Link to="/games/goal-rush">Goal Rush — a timing game, 10 shots a round</Link></li>
      </ul>
    </section>
  );
}
