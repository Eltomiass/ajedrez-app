import type { Color } from '../game';
import type { MoveClass, MoveReview } from '../teacher';

type Entry = Pick<MoveReview, 'color' | 'classification' | 'ply'>;

export function countMoves(moves: Entry[], color?: Color) {
  const counts: Record<MoveClass, number> = { genial: 0, buena: 0, imprecision: 0, error: 0, grave: 0 };
  for (const move of moves) {
    if (!color || move.color === color) counts[move.classification]++;
  }
  return counts;
}

export function nextMistake(moves: Entry[], index: number, direction: 1 | -1, color?: Color) {
  const errors = moves.filter(m => (!color || m.color === color) &&
    m.classification !== 'buena' && m.classification !== 'genial');
  if (direction === -1) errors.reverse();
  return (errors.find(m => (m.ply - index) * direction > 0) ?? errors[0])?.ply;
}
