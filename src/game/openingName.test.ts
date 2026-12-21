import { describe, expect, it } from 'vitest';
import { ChessGame } from './ChessGame';
import { openingName } from './openingName';
import book from '../data/openings.json';

function fensOf(...moves: string[]) {
  const g = new ChessGame();
  for (const m of moves) g.play({ from: m.slice(0, 2), to: m.slice(2, 4) } as never);
  return g.snapshot().history.map((h) => h.fenAfter);
}

describe('nombre de la apertura', () => {
  it('reconoce aperturas comunes', () => {
    expect(openingName(book, fensOf('e2e4', 'c7c5'))).toMatch(/^Sicilian Defense/);
    expect(openingName(book, fensOf('e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'))).toMatch(/^Ruy Lopez/);
  });
  it('mantiene el último nombre conocido al salir de la teoría', () => {
    const fens = fensOf('d2d4', 'd7d5', 'c2c4', 'h7h6', 'a2a3', 'a7a6');
    expect(openingName(book, fens)).toMatch(/Queen's Gambit/);
    expect(openingName(book, [])).toBeUndefined();
  });
});
