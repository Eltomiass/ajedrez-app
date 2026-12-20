/**
 * Maia 3: una red neuronal entrenada con millones de partidas de PERSONAS.
 * No busca la mejor jugada (eso hace Stockfish): predice qué jugaría una persona de cierto Elo.
 * Sirve para un rival que juega "como humano" y para decir "a tu nivel, la mayoría jugaría X".
 *
 * Archivos (copiados por scripts/copy-engine.mjs a public/engine/):
 *   maia/maia3_5m.onnx (≈22 MB) y ort/ (ONNX Runtime en WebAssembly).
 * Se cargan solo la primera vez que se usa Maia.
 */

/** Lo mínimo que usamos de maia3-js (así las pruebas pueden usar un modelo falso). */
export interface MaiaModel {
  load(): Promise<void>;
  predict(input: {
    fen: string;
    selfElo: number;
    oppoElo?: number;
    priorFens?: string[];
    temperature?: number;
    topK?: number;
  }): Promise<{
    bestMove: string;
    moves: Map<string, number>;
    wdl: { win: number; draw: number; loss: number };
    winProbability: number;
  }>;
  close?(): Promise<void>;
}

export interface MaiaMove {
  uci: string;
  /** Probabilidad (0–1) de que una persona de ese Elo juegue esta jugada. */
  probability: number;
}

export interface MaiaPrediction {
  fen: string;
  elo: number;
  /** Jugadas ordenadas de más a menos probable. */
  moves: MaiaMove[];
  /** Probabilidad de ganar (0–100) para las BLANCAS, según cómo juegan humanos de ese nivel. */
  whiteWinChance: number;
}

/** Elo que puede elegir el usuario para Maia (el modelo entiende ≈ 600–2600). */
export const MAIA_ELOS = [600, 800, 1000, 1200, 1400, 1600, 1800, 2000, 2200] as const;
export const MAIA_MIN_ELO = 400;
export const MAIA_MAX_ELO = 2800;

export function clampElo(elo: number): number {
  return Math.max(MAIA_MIN_ELO, Math.min(MAIA_MAX_ELO, Math.round(elo)));
}

export interface PredictOptions {
  /** Elo de quien mueve. */
  elo: number;
  /** Elo del rival (por defecto el mismo). */
  oppoElo?: number;
  /** Posiciones anteriores (FEN, de la más vieja a la más nueva, sin la actual): Maia juega mejor si conoce la historia reciente. */
  priorFens?: string[];
}

/** Convierte la salida del modelo a nuestro formato (ordenado y con % de las blancas). */
export function toPrediction(
  fen: string,
  elo: number,
  raw: Awaited<ReturnType<MaiaModel['predict']>>,
): MaiaPrediction {
  const moves = [...raw.moves].map(([uci, probability]) => ({ uci, probability }));
  moves.sort((a, b) => b.probability - a.probability);
  const sideWin = raw.winProbability * 100; // desde quien mueve
  const whiteWinChance = fen.split(' ')[1] === 'b' ? 100 - sideWin : sideWin;
  return { fen, elo, moves, whiteWinChance };
}

/**
 * Elige una jugada "humana": al azar según las probabilidades de Maia, ignorando las muy raras
 * (menos del `minProbability`), para que el rival varíe como una persona real.
 */
export function sampleHumanMove(moves: MaiaMove[], random: () => number = Math.random, minProbability = 0.03): string | null {
  if (!moves.length) return null;
  const pool = moves.filter((m) => m.probability >= minProbability);
  const list = pool.length ? pool : [moves[0]];
  const total = list.reduce((s, m) => s + m.probability, 0);
  let r = random() * total;
  for (const m of list) {
    r -= m.probability;
    if (r <= 0) return m.uci;
  }
  return list[list.length - 1].uci;
}

export class MaiaEngine {
  private loading: Promise<void> | null = null;
  /** Una predicción a la vez (el modelo no es re-entrante). */
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private readonly model: MaiaModel) {}

  /** Descarga/carga el modelo (solo la primera vez). */
  load(): Promise<void> {
    this.loading ??= this.model.load().catch((err: Error) => {
      this.loading = null; // permitir reintentar
      throw new Error(`No se pudo cargar Maia: ${err.message}`);
    });
    return this.loading;
  }

  predict(fen: string, opts: PredictOptions): Promise<MaiaPrediction> {
    const elo = clampElo(opts.elo);
    const run = this.chain.then(async () => {
      await this.load();
      const raw = await this.model.predict({
        fen,
        selfElo: elo,
        oppoElo: clampElo(opts.oppoElo ?? elo),
        ...(opts.priorFens?.length ? { priorFens: opts.priorFens.slice(-7) } : {}),
        temperature: 0,
        topK: 0, // no necesitamos la evaluación por jugada (ahorra tiempo)
      });
      return toPrediction(fen, elo, raw);
    });
    this.chain = run.catch(() => undefined);
    return run;
  }

  /** Jugada de un rival humano de ese Elo. */
  async move(fen: string, opts: PredictOptions, random: () => number = Math.random): Promise<string | null> {
    const p = await this.predict(fen, opts);
    return sampleHumanMove(p.moves, random);
  }

  async dispose(): Promise<void> {
    await this.model.close?.();
    this.loading = null;
  }
}
