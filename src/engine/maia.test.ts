import { describe, expect, it } from 'vitest';
import { clampElo, MaiaEngine, sampleHumanMove, toPrediction, type MaiaModel } from './maia';

function fakeModel(): MaiaModel & { calls: unknown[]; loads: number } {
  const m = {
    calls: [] as unknown[],
    loads: 0,
    async load() {
      m.loads++;
    },
    async predict(input: Parameters<MaiaModel['predict']>[0]) {
      m.calls.push(input);
      return {
        bestMove: 'e2e4',
        moves: new Map([['d2d4', 0.3], ['e2e4', 0.6], ['a2a3', 0.01], ['g1f3', 0.09]]),
        wdl: { win: 0.4, draw: 0.3, loss: 0.3 },
        winProbability: 0.55,
      };
    },
  };
  return m;
}

describe('Maia', () => {
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  it('ordena las jugadas y da la probabilidad desde las blancas', () => {
    const raw = { bestMove: 'e2e4', moves: new Map([['a', 0.2], ['b', 0.8]]), wdl: { win: 0, draw: 0, loss: 0 }, winProbability: 0.7 };
    expect(toPrediction(start, 1500, raw).moves[0].uci).toBe('b');
    expect(toPrediction(start, 1500, raw).whiteWinChance).toBeCloseTo(70);
    expect(toPrediction(start.replace(' w ', ' b '), 1500, raw).whiteWinChance).toBeCloseTo(30);
  });

  it('elige jugadas al azar según su probabilidad e ignora las muy raras', () => {
    const moves = [{ uci: 'e2e4', probability: 0.6 }, { uci: 'd2d4', probability: 0.38 }, { uci: 'a2a3', probability: 0.02 }];
    expect(sampleHumanMove(moves, () => 0)).toBe('e2e4');
    expect(sampleHumanMove(moves, () => 0.99)).toBe('d2d4'); // a2a3 (2 %) nunca
    expect(sampleHumanMove([], () => 0)).toBeNull();
  });

  it('carga el modelo una sola vez, limita el Elo y pasa el historial', async () => {
    const model = fakeModel();
    const maia = new MaiaEngine(model);
    const fens = Array.from({ length: 10 }, (_, i) => `fen${i}`);
    const [a, b] = await Promise.all([
      maia.predict(start, { elo: 50 }),
      maia.predict(start, { elo: 1500, priorFens: fens }),
    ]);
    expect(model.loads).toBe(1);
    expect(a.elo).toBe(clampElo(50));
    expect(b.moves.map((m) => m.uci)).toEqual(['e2e4', 'd2d4', 'g1f3', 'a2a3']);
    expect((model.calls[1] as { priorFens: string[] }).priorFens).toHaveLength(7);
  });

  it('si la carga falla, avisa en español y permite reintentar', async () => {
    let fail = true;
    const model = { ...fakeModel(), load: async () => { if (fail) throw new Error('sin red'); } };
    const maia = new MaiaEngine(model);
    await expect(maia.load()).rejects.toThrow('No se pudo cargar Maia: sin red');
    fail = false;
    await expect(maia.load()).resolves.toBeUndefined();
  });
});
