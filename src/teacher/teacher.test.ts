import { afterAll, describe, expect, it } from 'vitest';
import { Engine, analyzeGame } from '../engine';
import { createNodeTransport } from '../engine/nodeTransport.test-helper';
import { forkTargets, hangingPieces } from '../game';
import {
  classifyLoss,
  computeStats,
  dueExercises,
  exercisesFromReview,
  isSolution,
  recordAttempt,
  reviewGame,
} from './index';

describe('tácticas (sin motor)', () => {
  it('detecta piezas colgadas y horquillas', () => {
    // Alfil blanco en c4 atacado por un peón en d5 → colgado.
    expect(hangingPieces('4k3/8/8/3p4/2B5/8/8/4K3 w - - 0 1', 'w').map((p) => p.square)).toEqual(['c4']);
    // Caballo en c7 ataca rey e8 y torre a8.
    expect(forkTargets('r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', 'c7').map((p) => p.type).sort()).toEqual(['k', 'r']);
  });

  it('umbrales de clasificación', () => {
    expect(classifyLoss(2)).toBe('buena');
    expect(classifyLoss(7)).toBe('imprecision');
    expect(classifyLoss(12)).toBe('error');
    expect(classifyLoss(30)).toBe('grave');
  });
});

describe('profesor con Stockfish real', () => {
  const engine = new Engine(createNodeTransport());
  afterAll(() => engine.dispose());
  const analyze = (moves: string[], startFen?: string) =>
    analyzeGame(engine, startFen, moves, { depth: 10, multiPv: 2 });

  it('mate del pastor: la jugada que lo permite es error grave y lo explica', async () => {
    const moves = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7'];
    const review = reviewGame(moves, await analyze(moves));
    const nf6 = review.moves[5];
    expect(nf6.san).toBe('Nf6');
    expect(nf6.classification).toBe('grave');
    expect(nf6.motif).toBe('permite-mate');
    expect(nf6.explanation).toMatch(/jaque mate/);
    expect(review.moves[6].classification).not.toBe('grave'); // Qxf7# es la mejor
  }, 120_000);

  it('alfil regalado: Bxf7+ pierde una pieza por un peón', async () => {
    const moves = ['e2e4', 'e7e5', 'f1c4', 'g8f6', 'c4f7', 'e8f7'];
    const review = reviewGame(moves, await analyze(moves));
    const bxf7 = review.moves[4];
    expect(bxf7.san).toBe('Bxf7+');
    expect(['error', 'grave']).toContain(bxf7.classification);
    expect(bxf7.motif).toBe('pieza-colgada');
    expect(bxf7.explanation).toMatch(/alfil/);
  }, 120_000);

  it('horquilla no vista y ejercicio creado con la solución', async () => {
    // Con peones, ganar la torre decide la partida (solo con rey y caballo serían tablas).
    const start = 'r3k3/pp4pp/8/1N6/8/8/PP4PP/4K3 w - - 0 1';
    const moves = ['e1d2'];
    const analysis = await analyze(moves, start);
    const review = reviewGame(moves, analysis);
    const m = review.moves[0];
    expect(['error', 'grave']).toContain(m.classification);
    expect(m.motif).toBe('horquilla-no-vista');
    expect(m.bestSan).toBe('Nc7+');

    const [ex] = exercisesFromReview('g1', review, analysis, 'w', 1000);
    expect(ex.fen).toBe(start);
    expect(isSolution(ex, 'b5c7')).toBe(true);
    expect(isSolution(ex, 'e1d2')).toBe(false);

    const failed = recordAttempt(ex, false, 2000);
    expect(failed.box).toBe(0);
    const ok = recordAttempt(failed, true, 3000);
    expect(ok.box).toBe(1);
    expect(dueExercises([ok], 3000)).toHaveLength(0);
    expect(dueExercises([ok], 3000 + 2 * 24 * 3600 * 1000)).toHaveLength(1);

    const stats = computeStats([{ gameId: 'g1', review, userColor: 'w', playedAt: 1 }]);
    expect(stats.topMotifs[0].motif).toBe('horquilla-no-vista');
    expect(stats.moves).toBe(1);
  }, 120_000);
});
