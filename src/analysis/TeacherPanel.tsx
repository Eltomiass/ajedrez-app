import { useMaiaLoad, useMaiaPrediction } from '../app/useMaia';
import type { Color } from '../game';
import { MOTIF_LABEL, MOVE_CLASS_LABEL, type GameReview } from '../teacher';
import { humanNote } from './humanNote';
import { countMoves, nextMistake } from './reviewNav';

interface Props {
  elo: number;
  maiaSelected: boolean;
  review: GameReview;
  index: number;
  color?: Color;
  onJump(index: number): void;
  onVariant(step: number): void;
}

export function TeacherPanel({ elo, maiaSelected, review: { moves }, index, color, onJump, onVariant }: Props) {
  const previous = nextMistake(moves, index, -1, color);
  const next = nextMistake(moves, index, 1, color);
  const move = moves[index - 1];
  const { state } = useMaiaLoad();
  const { prediction } = useMaiaPrediction(move?.fenBefore, {
    elo, enabled: maiaSelected || state.status === 'ready',
    priorFens: moves.slice(0, Math.max(0, index - 1)).map(m => m.fenBefore),
  });
  const note = move && prediction && humanNote(move, prediction.moves);
  return <section className="review-card">
    {!move ? <p>Avanza una jugada para ver su explicación.</p> : <article>
      <strong className="badge" data-class={move.classification}>{move.san} · {MOVE_CLASS_LABEL[move.classification]}</strong>
      {move.motif && <strong>{MOTIF_LABEL[move.motif]}</strong>}
      {note && <p aria-live="polite">{note}</p>}
      {move.explanation && <p>{move.explanation}</p>}
      <p>{color === move.color ? 'Tu probabilidad' : 'La probabilidad de las ' + (move.color === 'w' ? 'blancas' : 'negras')} de ganar pasó de {Math.round(move.winBefore)} % a {Math.round(move.winAfter)} %.</p>
      {move.bestSan && move.bestMove !== move.uci && <>
        <strong>La mejor era {move.bestSan}</strong>
        <div className="pair">
          <button onClick={() => onVariant(0)}>Ver jugada correcta</button>
          <button onClick={() => onVariant(1)}>Ver línea</button>
        </div>
      </>}
    </article>}
    <div className="pair">
      <button disabled={!previous || previous === index} onClick={() => previous && onJump(previous)}>Error anterior</button>
      <button disabled={!next || next === index} onClick={() => next && onJump(next)}>Siguiente error</button>
    </div>
  </section>;
}

export function AccuracyPanel({ review: { moves, accuracy }, color }: Pick<Props, 'review' | 'color'>) {
  const counts = countMoves(moves, color);
  return <section className="review-card">
    <h2>Precisión</h2>
    <div className="pair"><strong>Blancas {accuracy.w} %</strong><strong>Negras {accuracy.b} %</strong></div>
    <p>{color ? 'Tus jugadas' : 'Ambos bandos'} · Genial {counts.genial} · Buenas {counts.buena} · Imprecisiones {counts.imprecision} · Errores {counts.error} · Graves {counts.grave}</p>
  </section>;
}
