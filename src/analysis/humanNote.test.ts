import { expect, it } from 'vitest';
import { humanNote } from './humanNote';

const move = { uci: 'g1f3', san: 'Nf3', bestMove: 'e2e4' };
const played = (probability: number) => ({ uci: move.uci, probability });
const best = (probability: number) => ({ uci: move.bestMove, probability });

it.each(['grave', 'error'] as const)('prioriza el %s común desde el 30 %', classification => {
  const m = { ...move, classification };
  expect(humanNote(m, [played(.3), best(.04)])).toContain('30 % de las personas de tu nivel también habría jugado Nf3');
  expect(humanNote(m, [played(.299), best(.1)])).toBeNull();
  expect(humanNote(m, [played(.2), best(.09)])).toContain('difícil de ver: solo el 9 %');
  expect(humanNote(m, [])).toBeNull();
});

it.each(['genial', 'buena'] as const)('felicita una jugada %s por debajo del 15 %', classification => {
  const m = { ...move, classification, bestMove: move.uci };
  expect(humanNote(m, [played(.07)])).toContain('¡Bien visto! Solo el 7 %');
  expect(humanNote(m, [played(.15)])).toBeNull();
});
