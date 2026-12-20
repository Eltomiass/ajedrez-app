import { useEffect, useRef, useState } from 'react';
import { Board } from '../board/Board';
import { ChessGame, type Color, type GameSnapshot } from '../game';
import { getGame, toChessGame, type SavedGame } from '../storage';
import { gameDate, playersLabel, resultLabel } from './gamesFormat';
import './game.css';
import './review.css';

interface ReviewPageProps {
  gameId: string;
  onBack(): void;
}

export function ReviewPage({ gameId, onBack }: ReviewPageProps) {
  const [data, setData] = useState<{ game: SavedGame; history: GameSnapshot['history'] }>();
  const [error, setError] = useState(false);
  const [orientation, setOrientation] = useState<Color>('w');
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const total = data?.history.length ?? 0;

  useEffect(() => {
    let active = true;
    setData(undefined);
    setError(false);
    getGame(gameId).then(game => {
      if (!active) return;
      if (!game) throw new Error('Partida no encontrada');
      const { history } = toChessGame(game).snapshot();
      setOrientation(game.userColor ?? 'w');
      setIndex(0);
      setData({ game, history });
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [gameId]);

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      switch (event.key) {
        case 'Home': setIndex(0); break;
        case 'End': setIndex(total); break;
        case 'ArrowLeft': setIndex(i => Math.max(0, i - 1)); break;
        case 'ArrowRight': setIndex(i => Math.min(total, i + 1)); break;
        default: return;
      }
      event.preventDefault();
    }
    window.addEventListener('keydown', navigate);
    return () => window.removeEventListener('keydown', navigate);
  }, [total]);

  useEffect(() => {
    const container = list.current;
    if (!container) return;
    const item = container.children[index - 1] as HTMLElement | undefined;
    if (!item) container.scrollTop = 0;
    else if (item.offsetTop < container.scrollTop ||
      item.offsetTop + item.offsetHeight > container.scrollTop + container.clientHeight) {
      container.scrollTop = item.offsetTop - (container.clientHeight - item.offsetHeight) / 2;
    }
  }, [index]);

  const move = data?.history[index - 1];
  const position = data && new ChessGame(move?.fenAfter ?? data.game.startFen).snapshot();
  const current = move ? `${move.moveNumber}${move.color === 'w' ? '.' : '…'} ${move.san}` : 'Posición inicial';

  return (
    <main className="game review">
      <header>
        <div>
          <h1>{data ? playersLabel(data.game) : 'Revisar partida'}</h1>
          {data && <p>{gameDate(data.game)} · {resultLabel(data.game.result)}</p>}
        </div>
        <button onClick={onBack}>Mis partidas</button>
      </header>
      {error ? <p role="alert">No se pudo cargar la partida.</p> : !data || !position ?
        <p role="status">Cargando…</p> : <>
          <div role="img" aria-label={`Tablero desde las ${orientation === 'w' ? 'blancas' : 'negras'} · ${current}`}>
            <div inert>
              <Board board={position.board} orientation={orientation} selected={null} legalTargets={[]}
                lastMove={move ?? null} checkSquare={position.checkSquare}
                canDrag={() => false} onMove={() => {}} onSquareClick={() => {}} />
            </div>
          </div>
          <aside aria-label="Reproducción">
            <div className="review-controls">
              <button disabled={!index} aria-label="Ir al inicio" onClick={() => setIndex(0)}>⏮</button>
              <button disabled={!index} aria-label="Jugada anterior" onClick={() => setIndex(index - 1)}>◀</button>
              <button disabled={index === total} aria-label="Jugada siguiente" onClick={() => setIndex(index + 1)}>▶</button>
              <button disabled={index === total} aria-label="Ir al final" onClick={() => setIndex(total)}>⏭</button>
              <button onClick={() => setOrientation(orientation === 'w' ? 'b' : 'w')}>Girar</button>
            </div>
            <section className="moves">
              <h2 aria-live="polite">{current} · {index} de {total}</h2>
              <ol ref={list} aria-label="Jugadas">
                {data.history.map((entry, i) => (
                  <li key={i}>
                    <button aria-current={index === i + 1 ? 'step' : undefined} onClick={() => setIndex(i + 1)}>
                      {entry.moveNumber}{entry.color === 'w' ? '.' : '…'} {entry.san}
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
          <aside className="analysis-slot">{/* Fase 4: barra de evaluación y análisis. */}</aside>
        </>}
    </main>
  );
}
