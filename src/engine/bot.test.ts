import { afterAll, describe, expect, it } from 'vitest';
import { BOT_LEVELS, Engine, botLevel, botMove, pickBotMove, type AnalysisLine } from './index';
import { createNodeTransport } from './nodeTransport.test-helper';

const line = (move: string, cp: number, multipv: number): AnalysisLine => ({ multipv, depth: 5, score: { type: 'cp', value: cp }, pv: [move] });

describe('bot', () => {
  const lines = [line('e2e4', 50, 1), line('d2d4', 40, 2), line('a2a3', -300, 3)];

  it('nivel máximo siempre elige la mejor', () => {
    expect(pickBotMove(lines, 'w', botLevel(8), () => 0)).toBe('e2e4');
  });

  it('en niveles bajos a veces elige otra, pero no una demasiado mala', () => {
    const cfg = { ...botLevel(4), maxLossCp: 100 };
    // random()=0 → descuido; segunda llamada elige el índice 0 de las "otras" permitidas.
    expect(pickBotMove(lines, 'w', cfg, () => 0)).toBe('d2d4');
  });

  it('respeta el bando: con negras, "mejor" es la evaluación más baja', () => {
    const black = [line('e7e5', 30, 1), line('a7a6', 200, 2)];
    expect(pickBotMove(black, 'b', botLevel(8), () => 0.99)).toBe('e7e5');
  });

  it('los niveles van de menos a más fuertes', () => {
    for (let i = 1; i < BOT_LEVELS.length; i++) {
      expect(BOT_LEVELS[i].depth).toBeGreaterThanOrEqual(BOT_LEVELS[i - 1].depth);
      expect(BOT_LEVELS[i].mistakeRate).toBeLessThanOrEqual(BOT_LEVELS[i - 1].mistakeRate);
    }
  });

  const engine = new Engine(createNodeTransport());
  afterAll(() => engine.dispose());

  it('con el motor real devuelve una jugada legal en cualquier nivel', async () => {
    for (const lvl of [1, 4, 8]) {
      const m = await botMove(engine, 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', lvl);
      expect(m).toMatch(/^[a-h][1-8][a-h][1-8][qrbn]?$/);
    }
  }, 60_000);
});
