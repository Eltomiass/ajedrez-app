import { ChessGame, STANDARD_START_FEN } from '../game';
import type { AnalysisLine, Engine } from './Engine';
import { winChance, type Score } from './uci';

/** Evaluación de UNA posición de la partida (después de la jugada `ply`; ply 0 = inicial). */
export interface PositionEval {
  ply: number;
  fen: string;
  /** Desde el punto de vista de las blancas. */
  score: Score;
  /** Probabilidad de ganar de las blancas, 0–100 (para la gráfica). */
  winChance: number;
  /** Mejor jugada en esta posición (UCI) o null si la partida terminó aquí. */
  bestMove: string | null;
  /** Variantes (la primera es la mejor). */
  lines: AnalysisLine[];
  depth: number;
}

export interface GameAnalysis {
  /** Huella de la partida analizada (posición inicial + jugadas): si cambia, hay que reanalizar. */
  key: string;
  depth: number;
  createdAt: number;
  /** positions[i] = posición tras i medias jugadas. Longitud = jugadas + 1. */
  positions: PositionEval[];
}

export function analysisKey(startFen: string, moves: readonly string[]): string {
  return `${startFen}|${moves.join(' ')}`;
}

/** FEN de cada posición de la partida: [inicial, tras jugada 1, tras jugada 2, …]. */
export function positionsOf(startFen: string, moves: readonly string[]): string[] {
  const game = ChessGame.fromUciMoves(moves, startFen);
  const fens = [game.initialFen, ...game.snapshot().history.map((m) => m.fenAfter)];
  return fens;
}

/** Evaluación de una posición final (mate o tablas) sin preguntar al motor. */
function terminalScore(fen: string): Score | null {
  const game = new ChessGame(fen);
  const status = game.status();
  if (status.kind === 'checkmate') return { type: 'mate', value: status.winner === 'w' ? 1 : -1 } as Score & { value: number };
  if (status.kind === 'draw' && (status.reason === 'stalemate' || status.reason === 'insufficient-material')) {
    return { type: 'cp', value: 0 };
  }
  return null;
}

export interface AnalyzeGameOptions {
  depth?: number;
  multiPv?: number;
  /** Progreso: posiciones analizadas / total. */
  onProgress?: (done: number, total: number, latest: PositionEval) => void;
  signal?: AbortSignal;
}

/**
 * Analiza todas las posiciones de una partida, una por una.
 * Con el motor "lite" en un celular, profundidad 12–14 tarda ~0,3–1 s por posición.
 */
export async function analyzeGame(
  engine: Engine,
  startFen: string = STANDARD_START_FEN,
  moves: readonly string[],
  opts: AnalyzeGameOptions = {},
): Promise<GameAnalysis> {
  const depth = opts.depth ?? 12;
  const fens = positionsOf(startFen, moves);
  const positions: PositionEval[] = [];
  for (let ply = 0; ply < fens.length; ply++) {
    if (opts.signal?.aborted) throw new Error('Análisis cancelado.');
    const fen = fens[ply];
    const terminal = terminalScore(fen);
    let evalAt: PositionEval;
    if (terminal) {
      evalAt = { ply, fen, score: terminal, winChance: winChance(terminal), bestMove: null, lines: [], depth: 0 };
    } else {
      const r = await engine.analyze(fen, { depth, multiPv: opts.multiPv ?? 1 });
      const score = r.lines[0]?.score ?? { type: 'cp', value: 0 };
      evalAt = { ply, fen, score, winChance: winChance(score), bestMove: r.bestMove, lines: r.lines, depth: r.depth };
    }
    positions.push(evalAt);
    opts.onProgress?.(ply + 1, fens.length, evalAt);
  }
  return { key: analysisKey(startFen, moves), depth, createdAt: Date.now(), positions };
}
