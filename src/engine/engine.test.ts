import { afterAll, describe, expect, it } from 'vitest';
import { Engine, analyzeGame, formatScore, parseBestMove, parseInfo, toWhitePov, winChance, type EngineTransport } from './index';
import { createNodeTransport } from './nodeTransport.test-helper';

describe('UCI (funciones puras)', () => {
  it('lee líneas info', () => {
    const info = parseInfo('info depth 12 seldepth 18 multipv 2 score cp -34 nodes 1234 nps 1 pv e7e5 g1f3 b8c6');
    expect(info).toEqual({ depth: 12, multipv: 2, score: { type: 'cp', value: -34 }, pv: ['e7e5', 'g1f3', 'b8c6'], nodes: 1234 });
    expect(parseInfo('info depth 5 score mate 3 pv d1h5')?.score).toEqual({ type: 'mate', value: 3 });
    expect(parseInfo('info string NNUE evaluation')).toBeNull();
    expect(parseInfo('info depth 9 score cp 20 lowerbound pv e2e4')?.bound).toBe('lower');
  });

  it('lee bestmove', () => {
    expect(parseBestMove('bestmove e2e4 ponder e7e5')).toEqual({ best: 'e2e4' });
    expect(parseBestMove('bestmove (none)')).toEqual({ best: null });
  });

  it('convierte al punto de vista de blancas y calcula probabilidades', () => {
    expect(toWhitePov({ type: 'cp', value: 50 }, 'b')).toEqual({ type: 'cp', value: -50 });
    expect(winChance({ type: 'cp', value: 0 })).toBeCloseTo(50);
    expect(winChance({ type: 'cp', value: 100 })).toBeGreaterThan(58);
    expect(winChance({ type: 'mate', value: -2 })).toBe(0);
    expect(formatScore({ type: 'cp', value: 130 })).toBe('+1.3');
    expect(formatScore({ type: 'mate', value: -2 })).toBe('-M2');
  });
});

/** Motor falso asíncrono (como el Worker del navegador): responde en el siguiente "tick". */
function fakeAsyncTransport(): EngineTransport & { sent: string[] } {
  const listeners: ((l: string) => void)[] = [];
  const sent: string[] = [];
  let searching = false;
  const emit = (l: string) => setTimeout(() => listeners.forEach((fn) => fn(l)), 1);
  return {
    sent,
    send(cmd) {
      sent.push(cmd);
      if (cmd === 'uci') emit('uciok');
      else if (cmd === 'isready') emit('readyok');
      else if (cmd.startsWith('go depth 30')) searching = true; // "piensa" hasta recibir stop
      else if (cmd.startsWith('go')) {
        emit('info depth 6 multipv 1 score cp 20 pv e2e4');
        emit('bestmove e2e4');
      } else if (cmd === 'stop' && searching) {
        searching = false;
        emit('bestmove d2d4');
      }
    },
    onLine: (l) => listeners.push(l),
    terminate: () => undefined,
  };
}

describe('Engine con motor asíncrono', () => {
  it('cancela la búsqueda anterior si llega otra', async () => {
    const t = fakeAsyncTransport();
    const engine = new Engine(t);
    const first = engine.analyze('8/8/8/8/8/8/8/K6k w - - 0 1', { depth: 30 });
    // Esperar a que la primera llegue de verdad a "go" (en Windows los temporizadores son lentos).
    while (!t.sent.some((c) => c.startsWith('go depth 30'))) await new Promise((r) => setTimeout(r, 5));
    const second = engine.analyze('8/8/8/8/8/8/8/K6k w - - 0 1', { depth: 6 });
    await expect(first).rejects.toThrow('cancelado');
    const r = await second;
    expect(r.bestMove).toBe('e2e4');
    expect(t.sent).toContain('stop');
  });

  it('cancela también si la primera aún se estaba preparando', async () => {
    const engine = new Engine(fakeAsyncTransport());
    const first = engine.analyze('8/8/8/8/8/8/8/K6k w - - 0 1', { depth: 30 });
    const second = engine.analyze('8/8/8/8/8/8/8/K6k w - - 0 1', { depth: 6 }); // sin esperar
    await expect(first).rejects.toThrow('cancelado');
    expect((await second).bestMove).toBe('e2e4');
  });
});

describe('Stockfish real (lite, en Node)', () => {
  const engine = new Engine(createNodeTransport());
  afterAll(() => engine.dispose());

  it('encuentra el mate en 1', async () => {
    // Blancas: Qh5xf7# (mate del pastor) disponible.
    const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    const r = await engine.analyze(fen, { depth: 8 });
    expect(r.bestMove).toBe('h5f7');
    expect(r.lines[0].score).toEqual({ type: 'mate', value: 1 });
  }, 60_000);

  it('da varias variantes con MultiPV y evalúa desde las blancas', async () => {
    const r = await engine.analyze('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', { depth: 8, multiPv: 3 });
    expect(r.lines).toHaveLength(3);
    expect(new Set(r.lines.map((l) => l.pv[0])).size).toBe(3);
    // Tras 1.e4 las blancas están un poco mejor: la evaluación (desde blancas) no debe ser muy negativa.
    expect(r.lines[0].score.type === 'cp' && r.lines[0].score.value > -100).toBe(true);
  }, 60_000);

  it('analiza una partida entera (incluido el mate final)', async () => {
    const moves = ['f2f3', 'e7e5', 'g2g4', 'd8h4'];
    const progress: number[] = [];
    const a = await analyzeGame(engine, undefined, moves, { depth: 6, onProgress: (d) => progress.push(d) });
    expect(a.positions).toHaveLength(5);
    expect(progress).toEqual([1, 2, 3, 4, 5]);
    expect(a.positions[4].score).toEqual({ type: 'mate', value: -1 });
    expect(a.positions[4].winChance).toBe(0);
    expect(a.positions[3].bestMove).toBe('d8h4');
  }, 120_000);
});

describe('Engine: protección contra restos de búsquedas anteriores', () => {
  it('descarta líneas cuya jugada no es legal en la posición analizada', async () => {
    const listeners: ((l: string) => void)[] = [];
    const emit = (l: string) => setTimeout(() => listeners.forEach((fn) => fn(l)), 1);
    const engine = new Engine({
      send(cmd) {
        if (cmd === 'uci') emit('uciok');
        else if (cmd === 'isready') emit('readyok');
        else if (cmd.startsWith('go')) {
          // Resto de una búsqueda vieja (jugada de blancas) que llega tarde, y luego la buena.
          emit('info depth 9 multipv 1 score cp 30 pv d2d4');
          emit('info depth 10 multipv 1 score cp -25 pv e7e5');
          emit('bestmove e7e5');
        }
      },
      onLine: (l) => listeners.push(l),
      terminate: () => undefined,
    });
    const afterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const r = await engine.analyze(afterE4, { depth: 10 });
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].pv[0]).toBe('e7e5');
    expect(r.lines[0].score).toEqual({ type: 'cp', value: 25 }); // +0.25 para blancas
  });
});
