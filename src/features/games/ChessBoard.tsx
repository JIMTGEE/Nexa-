import { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { submitChessMove } from '../../services/chess';
import type { ChessState } from '../../services/gameMatches';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;
const GLYPHS: Record<string, string> = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

type Props = {
  matchId: string;
  state: ChessState;
  isMyTurn: boolean;
  myColor: 'w' | 'b';
  onMoved: () => void;
};

export default function ChessBoard({ matchId, state, isMyTurn, myColor, onMoved }: Props) {
  const game = useMemo(() => new Chess(state.fen), [state.fen]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [targets, setTargets] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function selectIfOwnPiece(sq: Square): boolean {
    const piece = game.get(sq);
    if (!piece || piece.color !== myColor) return false;
    const moves = game.moves({ square: sq, verbose: true });
    if (moves.length === 0) return false;
    setSelected(sq);
    setTargets(moves.map((m) => m.to));
    return true;
  }

  function onSquareClick(sq: Square) {
    if (!isMyTurn || submitting) return;
    setError(null);
    if (!selected) { selectIfOwnPiece(sq); return; }
    if (sq === selected) { setSelected(null); setTargets([]); return; }
    if (!targets.includes(sq)) { if (!selectIfOwnPiece(sq)) { setSelected(null); setTargets([]); } return; }

    const result = game.move({ from: selected, to: sq, promotion: 'q' });
    setSelected(null); setTargets([]);
    if (!result) return;

    const status = game.isCheckmate() ? 'checkmate' : game.isGameOver() ? 'draw' : 'active';
    setSubmitting(true);
    submitChessMove(matchId, game.fen(), result.san, status)
      .then(onMoved)
      .catch(() => setError('Could not submit your move.'))
      .finally(() => setSubmitting(false));
  }

  return (
    <div>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="chess-board" role="grid" aria-label="Chess board">
        {RANKS.flatMap((rank) => FILES.map((file) => {
          const sq = `${file}${rank}` as Square;
          const piece = game.get(sq);
          const isLight = (FILES.indexOf(file) + rank) % 2 === 1;
          const classes = ['chess-square', isLight ? 'light' : 'dark'];
          if (sq === selected) classes.push('selected');
          if (targets.includes(sq)) classes.push('target');
          return (
            <button
              key={sq} type="button" className={classes.join(' ')}
              disabled={!isMyTurn || submitting} onClick={() => onSquareClick(sq)}
              aria-label={sq}
            >
              {piece && GLYPHS[piece.color + piece.type]}
            </button>
          );
        }))}
      </div>
      {state.moves.length > 0 && (
        <p className="card-sub chess-moves">{state.moves.join('  ')}</p>
      )}
    </div>
  );
}
