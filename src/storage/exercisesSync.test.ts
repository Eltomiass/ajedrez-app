import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ChessGame } from '../game';
import type { Exercise } from '../teacher';
import { _resetDbForTests } from './db';
import { createSavedGame, listExercises, saveGame, savedGameToPgn, syncGameExercises, updateExercise } from './index';

function ex(id: string, fen: string, solutions: string[]): Exercise {
  return {
    id, gameId: 'g1', ply: 1, fen, color: 'w', solutions, bestSan: 'e4', bestLineSan: ['e4'], playedSan: 'a3',
    classification: 'error', explanation: '', createdAt: 0, box: 0, due: 0, attempts: 0, correct: 0,
  };
}

describe('revisión final', () => {
  beforeEach(async () => {
    await _resetDbForTests();
  });

  it('al reanalizar conserva el progreso de los mismos ejercicios y quita los obsoletos', async () => {
    await syncGameExercises('g1', [ex('g1:1', 'A', ['e2e4']), ex('g1:3', 'B', ['d2d4'])]);
    const [first] = await listExercises();
    await updateExercise({ ...first, box: 3, attempts: 2 });
    // Nueva versión de la partida: g1:1 igual, g1:3 en otra posición, g1:5 nuevo.
    const added = await syncGameExercises('g1', [ex('g1:1', 'A', ['e2e4']), ex('g1:3', 'C', ['g1f3']), ex('g1:5', 'D', ['c2c4'])]);
    const all = await listExercises();
    expect(added).toBe(2);
    expect(all.find((e) => e.id === 'g1:1')?.box).toBe(3);
    expect(all.find((e) => e.id === 'g1:3')?.fen).toBe('C');
    expect(all).toHaveLength(3);
    await syncGameExercises('g1', []);
    expect(await listExercises()).toHaveLength(0);
  });

  it('el PGN exportado conserva un resultado por tiempo o abandono', async () => {
    const game = new ChessGame();
    game.play({ from: 'e2', to: 'e4' });
    const saved = { ...createSavedGame(game), result: '0-1' as const, termination: 'abandono' };
    await saveGame(saved);
    const pgn = savedGameToPgn(saved);
    expect(pgn).toContain('[Result "0-1"]');
    expect(pgn.trim().endsWith('0-1')).toBe(true);
  });
});
