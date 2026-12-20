import { useTheme } from '../themes';
import { useEffect, useRef, useState } from 'react';
import { Board } from '../board/Board';
import { pieceNames, renderPiece } from '../board/pieces';
import type { Color, GameSnapshot, MoveInput, Square } from '../game';
import { useChessGame } from './useChessGame';
import { usePersistentGame } from './usePersistentGame';
import './game.css';

const sides = { w: 'blancas', b: 'negras' };
const reasons = {
  stalemate: 'ahogado',
  threefold: 'triple repetición',
  'fifty-moves': 'la regla de los 50 movimientos',
  'insufficient-material': 'material insuficiente',
};

function statusText({ status, turn, inCheck }: GameSnapshot) {
  if (status.kind === 'checkmate') return 'Jaque mate — ganan las ' + sides[status.winner];
  if (status.kind === 'draw') return 'Tablas por ' + reasons[status.reason];
  return 'Turno de las ' + sides[turn] + (inCheck ? ' · Jaque' : '');
}

function MoveList({ history }: Pick<GameSnapshot, 'history'>) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [history]);
  const pairs = new Map<number, Partial<Record<Color, string>>>();
  for (const move of history) {
    const pair = pairs.get(move.moveNumber) ?? {};
    pair[move.color] = move.san;
    pairs.set(move.moveNumber, pair);
  }
  return (
    <section className="moves">
      <h2>Jugadas</h2>
      {!history.length && <p>Aún no hay jugadas.</p>}
      <ol ref={list} aria-label="Historial de jugadas" tabIndex={0}>
        {Array.from(pairs, ([number, pair]) => (
          <li key={number}>
            <span>{number}.</span><strong>{pair.w ?? '…'}</strong><strong>{pair.b}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function GamePage({ onShowGames, onShowAppearance }: {
  onShowGames?: () => void;
  onShowAppearance?: () => void;
}) {
  const { activePieceSet } = useTheme();
  const { snapshot, game, play, undo, reset, load } = useChessGame();
  const persist = usePersistentGame(game, snapshot, load);
  const [orientation, setOrientation] = useState<Color>('w');
  const [selected, setSelected] = useState<Square | null>(null);
  const [pending, setPending] = useState<MoveInput | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { board, history, turn, lastMove, checkSquare, status } = snapshot;
  const targets = selected ? game.legalTargets(selected) : [];
  const enPassant = snapshot.fen.split(' ')[3];

  useEffect(() => {
    if (pending) dialog.current?.showModal();
  }, [pending]);

  if (!persist.ready) return <main className="app">Cargando…</main>;

  function canSelect(square: Square) {
    return status.kind === 'playing' && game.pieceAt(square)?.color === turn;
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

  function newGame() {
    if (history.length && !window.confirm('¿Empezar una partida nueva?')) return;
    setSelected(null);
    reset();
    persist.startNew();
  }

  return (
    <main className="game">
      <header>
        <h1>Ajedrez</h1>
        {onShowGames && <button onClick={onShowGames}>Mis partidas</button>}
        {onShowAppearance && <button onClick={onShowAppearance}>Apariencia</button>}
        <div role="status" className={'turn ' + turn}>{statusText(snapshot)}</div>
      </header>
      {persist.error && <p role="alert">{persist.error}</p>}
      <Board board={board} orientation={orientation} selected={selected}
        legalTargets={targets} lastMove={lastMove} checkSquare={checkSquare}
        captureTargets={selected && game.pieceAt(selected)?.type === 'p' ? [enPassant] : []}
        canDrag={canSelect} onSquareClick={select} onMove={move} />
      <aside>
        <div className="controls">
          <button onClick={newGame}>Nueva partida</button>
          <button disabled={!history.length} onClick={() => { setSelected(null); undo(); }}>Deshacer</button>
          <button onClick={() => setOrientation(orientation === 'w' ? 'b' : 'w')}>Girar tablero</button>
        </div>
        <MoveList history={history} />
      </aside>
      <dialog ref={dialog} aria-labelledby="promotion-title" onClose={() => setPending(null)}>
        <h2 id="promotion-title">Elige una pieza para coronar</h2>
        <form method="dialog">
          {(['q', 'r', 'b', 'n'] as const).map(promotion => (
            <button key={promotion} onClick={() => pending && play({ ...pending, promotion })}>
              <span className="piece-sample">{renderPiece({ color: turn, type: promotion }, activePieceSet)}</span> {pieceNames[promotion]}
            </button>
          ))}
          <button>Cancelar</button>
        </form>
      </dialog>
    </main>
  );
}
