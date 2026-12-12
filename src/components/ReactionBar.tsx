import { REACTION_KINDS, type ReactionKind, type ReactionSummary } from '../services/social';

const EMOJI: Record<ReactionKind, string> = {
  love: '❤️', funny: '😂', fire: '🔥', respect: '👏', insightful: '💡',
};
const LABEL: Record<ReactionKind, string> = {
  love: 'Love', funny: 'Funny', fire: 'Fire', respect: 'Respect', insightful: 'Insightful',
};

export default function ReactionBar({
  reactions, onToggle,
}: { reactions: ReactionSummary; onToggle: (kind: ReactionKind) => void }) {
  return (
    <div className="reaction-bar">
      {REACTION_KINDS.map((kind) => {
        const count = reactions.counts[kind] ?? 0;
        const mine = reactions.myReaction === kind;
        return (
          <button
            key={kind} type="button" className={`reaction-pill${mine ? ' mine' : ''}`}
            aria-pressed={mine} aria-label={LABEL[kind]}
            onClick={() => onToggle(kind)}
          >
            <span aria-hidden="true">{EMOJI[kind]}</span>
            {count > 0 && <span className="reaction-count">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
