// Pruebas mínimas de humo hechas por Claude. Las pruebas completas (F1-03) las escribe Codex
// en ChessGame.test.ts.
import { describe, expect, it } from 'vitest';
import { ChessGame } from './index';

describe('ChessGame (humo)', () => {
  it('juega, rechaza ilegales y deshace', () => {
    const g = new ChessGame();
    expect(g.play({ from: 'e2', to: 'e4' })?.san).toBe('e4');
    expect(g.play({ from: 'e4', to: 'e5' })).toBeNull(); // no es su turno
    expect(g.undo()?.san).toBe('e4');
    expect(g.snapshot().history).toHaveLength(0);
  });

  it('detecta el mate del pastor y el resultado', () => {
    const g = ChessGame.fromUciMoves(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']);
    const s = g.snapshot();
    expect(s.status).toEqual({ kind: 'checkmate', winner: 'w' });
    expect(s.result).toBe('1-0');
    expect(s.checkSquare).toBe('e8');
    expect(g.play({ from: 'e8', to: 'f7' })).toBeNull();
  });

  it('ida y vuelta por PGN conserva las jugadas', () => {
    const g = ChessGame.fromUciMoves(['d2d4', 'd7d5', 'c2c4']);
    const back = ChessGame.fromPgn(g.toPgn({ white: 'Ana', black: 'Luis' }));
    expect(back.uciMoves()).toEqual(['d2d4', 'd7d5', 'c2c4']);
  });
});
