import { expect, it } from 'vitest';
import { countMoves, nextMistake } from './reviewNav';

const moves: Parameters<typeof countMoves>[0] = [
  { ply: 1, classification: 'buena', color: 'w' },
  { ply: 2, classification: 'error', color: 'b' },
  { ply: 3, classification: 'grave', color: 'w' },
  { ply: 4, classification: 'genial', color: 'b' },
  { ply: 5, classification: 'imprecision', color: 'w' },
];

it('cuenta ambos bandos o solo el solicitado', () => {
  expect(Object.values(countMoves(moves))).toEqual([1, 1, 1, 1, 1]);
  expect(countMoves(moves, 'b')).toEqual({ genial: 1, buena: 0, imprecision: 0, error: 1, grave: 0 });
});

it('recorre errores por color en ambos sentidos y vuelve al inicio', () => {
  expect(nextMistake(moves, 0, 1)).toBe(2);
  expect(nextMistake(moves, 0, 1, 'w')).toBe(3);
  expect(nextMistake(moves, 5, 1, 'w')).toBe(3);
  expect(nextMistake(moves, 3, -1, 'w')).toBe(5);
  expect(nextMistake(moves, 5, -1)).toBe(3);
  expect(nextMistake([], 0, 1)).toBeUndefined();
});
