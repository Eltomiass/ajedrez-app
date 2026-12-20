import { useEffect, useRef, useState } from 'react';
import { Board, type BoardProps } from '../board/Board';
import { pieceNames, renderPiece } from '../board/pieces';
import type { ChessGame, Color, GameSnapshot, MoveInput, Square } from '../game';
import { useTheme } from '../themes';

export function PlayableBoard({ game, snapshot, orientation, locked, play, arrows }: {
  game: ChessGame;
  snapshot: GameSnapshot;
  orientation: Color;
  locked: boolean;
  play(move: MoveInput): void;
  arrows?: BoardProps['arrows'];
}) {
  const { activePieceSet } = useTheme();
  const [selected, setSelected] = useState<Square | null>(null);
  const [pending, setPending] = useState<MoveInput | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { board, turn, lastMove, checkSquare, status } = snapshot;
  const targets = selected ? game.legalTargets(selected) : [];
  const enPassant = snapshot.fen.split(' ')[3];

  useEffect(() => {
    if (locked) {
      if (dialog.current?.open) dialog.current.close();
    } else if (pending) dialog.current?.showModal();
  }, [pending, locked]);

  function canSelect(square: Square) {
    return !locked && status.kind === 'playing' && game.pieceAt(square)?.color === turn;
  }

  function move(from: Square, to: Square) {
    if (!canSelect(from) || !game.isLegal({ from, to })) return;
    setSelected(null);
    if (game.isPromotion(from, to)) setPending({ from, to });
    else play({ from, to });
  }

  function select(square: Square) {
    if (selected && targets.includes(square)) move(selected, square);
    else setSelected(square !== selected && canSelect(square) ? square : null);
  }

  return <>
    <Board arrows={arrows} board={board} orientation={orientation} selected={selected}
      legalTargets={targets} lastMove={lastMove} checkSquare={checkSquare}
      captureTargets={selected && game.pieceAt(selected)?.type === 'p' ? [enPassant] : []}
      canDrag={canSelect} onSquareClick={select} onMove={move} />
    <dialog ref={dialog} aria-labelledby="promotion-title" onClose={() => setPending(null)}>
      <h2 id="promotion-title">Elige una pieza para coronar</h2>
      <form method="dialog">
        {(['q', 'r', 'b', 'n'] as const).map(promotion => (
          <button key={promotion} onClick={() => !locked && pending && play({ ...pending, promotion })}>
            <span className="piece-sample">{renderPiece({ color: turn, type: promotion }, activePieceSet)}</span> {pieceNames[promotion]}
          </button>
        ))}
        <button>Cancelar</button>
      </form>
    </dialog>
  </>;
}
