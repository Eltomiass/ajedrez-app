import type { MaiaMove } from '../engine/maia';
import type { MoveReview } from '../teacher';

type Move = Pick<MoveReview, 'classification' | 'uci' | 'san' | 'bestMove'>;

export function humanNote({ classification, uci, san, bestMove }: Move, moves: MaiaMove[]) {
  const played = moves.find(m => m.uci === uci)?.probability;
  const best = moves.find(m => m.uci === bestMove)?.probability;
  if ((classification === 'error' || classification === 'grave') && played !== undefined && played >= .3) {
    return `Tranquilo: el ${Math.round(played * 100)} % de las personas de tu nivel también habría jugado ${san}. Es un error muy común.`;
  }
  if ((classification === 'genial' || classification === 'buena') && played !== undefined && played < .15) {
    return `¡Bien visto! Solo el ${Math.round(played * 100)} % de las personas de tu nivel la habría encontrado.`;
  }
  if (best !== undefined && best < .1) {
    return `La jugada correcta es difícil de ver: solo el ${Math.round(best * 100)} % de las personas de tu nivel la encuentra.`;
  }
  return null;
}
