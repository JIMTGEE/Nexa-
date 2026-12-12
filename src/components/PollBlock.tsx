import type { Poll } from '../services/social';

export default function PollBlock({ poll, onVote }: { poll: Poll; onVote: (optionId: string) => void }) {
  const total = poll.options.reduce((sum, o) => sum + o.votes, 0);
  return (
    <div className="poll-block">
      {poll.options.map((o) => {
        const pct = total > 0 ? Math.round((o.votes / total) * 100) : 0;
        const mine = poll.myVote === o.id;
        return (
          <button
            key={o.id} type="button" className={`poll-option${mine ? ' mine' : ''}`}
            aria-pressed={mine} onClick={() => onVote(o.id)}
          >
            <span className="poll-option-fill" style={{ width: `${pct}%` }} aria-hidden="true" />
            <span className="poll-option-label">{o.label}</span>
            <span className="poll-option-pct">{pct}%</span>
          </button>
        );
      })}
      <p className="poll-total">{total} vote{total === 1 ? '' : 's'}</p>
    </div>
  );
}
