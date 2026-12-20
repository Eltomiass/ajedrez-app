// Pruebas de los hallazgos de la revisión de Codex (F1-10).
import { describe, expect, it } from 'vitest';
import { ChessGame } from './index';

describe('ChessGame (revisión F1-10)', () => {
  it('reconstruye partidas que siguen tras una triple repetición (tablas reclamables)', () => {
    const repeat = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    const moves = [...repeat, ...repeat, 'e2e4'];
    const game = ChessGame.fromUciMoves(moves);
    expect(game.uciMoves()).toEqual(moves);
  });

  it('importa un PGN que continúa tras la triple repetición', () => {
    const pgn = '1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 5. e4 *';
    expect(ChessGame.fromPgn(pgn).uciMoves()).toHaveLength(9);
  });

  it('en juego local, play() sigue deteniéndose al llegar a la triple repetición', () => {
    const game = ChessGame.fromUciMoves(['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']);
    expect(game.status()).toEqual({ kind: 'draw', reason: 'threefold' });
    expect(game.play({ from: 'e2', to: 'e4' })).toBeNull();
  });

  it('reconstruye una partida larga rápido (sin costo cuadrático)', () => {
    const shuffle = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    // Repeticiones con un peón que avanza para cambiar la posición: ~200 medias jugadas.
    const moves: string[] = [];
    for (let i = 0; i < 50; i++) moves.push(...shuffle);
    const t0 = performance.now();
    ChessGame.fromUciMoves(moves);
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});
