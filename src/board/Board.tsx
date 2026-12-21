import { useRef, useState } from 'react';
import type { Color, GameSnapshot, MoveInput, Square } from '../game';
import { useTheme } from '../themes';
import { squareCenter } from './geometry';
import { pieceLabel, renderPiece } from './pieces';
import './board.css';

export interface BoardProps {
  arrows?: { from: Square; to: Square; color?: 'best' | 'played' | 'alt' | 'threat' }[];
  board: GameSnapshot['board'];
  orientation: Color;
  selected: Square | null;
  legalTargets: Square[];
  lastMove: Pick<MoveInput, 'from' | 'to'> | null;
  checkSquare: Square | null;
  onSquareClick: (square: Square) => void;
  onMove: (from: Square, to: Square) => void;
  canDrag?: (square: Square) => boolean;
  captureTargets?: Square[];
}

export function Board({
  board, orientation, selected, legalTargets, lastMove, checkSquare,
  onSquareClick, onMove, canDrag, captureTargets = [], arrows = [],
}: BoardProps) {
  const { appearance, activePieceSet } = useTheme();
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number } | null>(null);
  const cells = board.flatMap((row, r) => row.map((piece, f) => ({
    piece, square: 'abcdefgh'[f] + (8 - r),
  })));
  if (orientation === 'b') cells.reverse();

  return (
    <div className="board" role="group" aria-label="Tablero de ajedrez">
      {cells.map(({ piece, square }, index) => {
        const target = legalTargets.includes(square);
        const capture = target && (piece || captureTargets.includes(square));
        const moving = drag?.from === square;
        const hanging = arrows.some(a => a.color === 'threat' && a.to === square);
        const classes = [
          hanging && 'hanging',
          'square', (index + Math.floor(index / 8)) % 2 ? 'dark' : 'light',
          (lastMove?.from === square || lastMove?.to === square) && 'last',
          checkSquare === square && 'check', target && (capture ? 'capture' : 'target'),
        ].filter(Boolean).join(' ');
        const label = [square, piece && pieceLabel(piece), target && (capture ? 'captura' : 'destino legal'),
          hanging && 'en peligro', checkSquare === square && 'en jaque'].filter(Boolean).join(', ');

        return (
          <button key={square} data-square={square} className={classes}
            aria-label={label} aria-pressed={selected === square}
            onClick={event => {
              if (!event.detail || !dragged.current) onSquareClick(square);
            }}
            onPointerDown={event => {
              if (!event.isPrimary || event.button !== 0 || start.current) return;
              dragged.current = false;
              if (!piece || canDrag?.(square) === false) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            }}
            onPointerMove={event => {
              const origin = start.current;
              if (origin?.id !== event.pointerId || !origin) return;
              const { clientX: x, clientY: y } = event;
              if (!dragged.current && Math.hypot(x - origin.x, y - origin.y) < 5) return;
              if (!dragged.current && selected !== square) onSquareClick(square);
              dragged.current = true;
              setDrag({ from: square, x, y });
            }}
            onPointerUp={event => {
              if (start.current?.id !== event.pointerId) return;
              start.current = null;
              setDrag(null);
              if (!dragged.current) return;
              const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-square]');
              if (hit?.dataset.square && hit.parentElement === event.currentTarget.parentElement) {
                onMove(square, hit.dataset.square);
              }
            }}
            onLostPointerCapture={event => {
              if (start.current?.id === event.pointerId) {
                start.current = null;
                setDrag(null);
              }
            }}>
            {appearance.showCoordinates && index % 8 === 0 && <small className="rank">{square[1]}</small>}
            {appearance.showCoordinates && index >= 56 && <small className="file">{square[0]}</small>}
            {piece && (moving
              ? <span className="drag" style={{ left: drag.x, top: drag.y }}>{renderPiece(piece, activePieceSet)}</span>
              : renderPiece(piece, activePieceSet))}
          </button>
        );
      })}
      {arrows.length > 0 && <svg className="board-arrows" viewBox="0 0 8 8" aria-hidden="true">
        {arrows.map(({ from, to, color = 'best' }, i) => {
          const a = squareCenter(from, orientation);
          const b = squareCenter(to, orientation);
          const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
          const length = Math.hypot(b.y - a.y, b.x - a.x);
          return <path key={i} fill={`var(--arrow-${color})`}
            stroke={color === 'alt' ? 'var(--arrow-alt)' : 'none'} strokeWidth=".08"
            transform={`translate(${b.x} ${b.y}) rotate(${angle})`}
            d={`M0 0 L-.44 -.29 V-.09 H${.14 - length} V.09 H-.44 V.29 Z`} />;
        })}
      </svg>}
    </div>
  );
}
