import { Board } from '../board/Board';
import { ChessGame, type Color } from '../game';

const EMPTY = Array.from({ length: 8 }, () => Array<null>(8).fill(null));

/**
 * Tablero de solo lectura. Con `blind` se dibuja vacío y sin coordenadas (modo A ciegas):
 * mide exactamente lo mismo, así que al espiar no se mueve nada de la página.
 */
export function StudyBoard({ fen, color = 'w', blind = false }: { fen: string; color?: Color; blind?: boolean }) {
  return <div className={'study-board' + (blind ? ' blind-board' : '')} inert>
    <Board board={blind ? EMPTY : new ChessGame(fen).snapshot().board} orientation={color} selected={null}
      legalTargets={[]} lastMove={null} checkSquare={null} canDrag={() => false}
      onSquareClick={() => {}} onMove={() => {}} />
  </div>;
}
