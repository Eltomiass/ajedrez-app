import type { AnalysisLine, Engine } from './Engine';
import { scoreToNumber } from './uci';

/**
 * Rival automático con niveles para principiantes.
 * Stockfish "a medio gas" sigue jugando demasiado bien para alguien que empieza, así que en
 * niveles bajos se piensa poco y se elige al azar entre varias jugadas razonables, con
 * cierta probabilidad de un descuido (como haría una persona).
 */
export interface BotLevel {
  level: number;
  name: string;
  rank: string;
  /** Elo aproximado, solo orientativo. */
  elo: string;
  depth: number;
  /** Cuántas jugadas candidatas mira. */
  multiPv: number;
  /** Probabilidad de elegir una jugada que no es la mejor (0–1). */
  mistakeRate: number;
  /** No elige candidatas que pierdan más que esto (centipeones) frente a la mejor. */
  maxLossCp: number;
  /** "Skill Level" de Stockfish (0–20). */
  skill: number;
}

export const BOT_LEVELS: readonly BotLevel[] = [
  { level: 1, name: 'Alvida', rank: 'East Blue', elo: '~400', depth: 1, multiPv: 5, mistakeRate: 0.7, maxLossCp: 900, skill: 0 },
  { level: 2, name: 'Buggy', rank: 'East Blue', elo: '~600', depth: 2, multiPv: 5, mistakeRate: 0.5, maxLossCp: 500, skill: 1 },
  { level: 3, name: 'Arlong', rank: 'East Blue', elo: '~800', depth: 3, multiPv: 4, mistakeRate: 0.35, maxLossCp: 300, skill: 3 },
  { level: 4, name: 'Rob Lucci', rank: 'CP9', elo: '~1000', depth: 5, multiPv: 4, mistakeRate: 0.25, maxLossCp: 200, skill: 5 },
  { level: 5, name: 'Eustass Kid', rank: 'Supernova', elo: '~1300', depth: 7, multiPv: 3, mistakeRate: 0.15, maxLossCp: 120, skill: 8 },
  { level: 6, name: 'Doflamingo', rank: 'Shichibukai', elo: '~1600', depth: 9, multiPv: 3, mistakeRate: 0.08, maxLossCp: 70, skill: 12 },
  { level: 7, name: 'Akainu', rank: 'Almirante', elo: '~2000', depth: 12, multiPv: 2, mistakeRate: 0.03, maxLossCp: 40, skill: 16 },
  { level: 8, name: 'Kaido', rank: 'Yonko', elo: '2500+', depth: 16, multiPv: 1, mistakeRate: 0, maxLossCp: 0, skill: 20 },
];

export function botLevel(level: number): BotLevel {
  return BOT_LEVELS.find((l) => l.level === level) ?? BOT_LEVELS[0];
}

/**
 * Elige la jugada entre las candidatas del motor según el nivel.
 * `lines` ya vienen desde el punto de vista de las blancas; `side` es quien mueve.
 * `random` se puede inyectar para pruebas.
 */
export function pickBotMove(lines: AnalysisLine[], side: 'w' | 'b', cfg: BotLevel, random: () => number = Math.random): string | null {
  const candidates = lines.filter((l) => l.pv[0]);
  if (!candidates.length) return null;
  const sign = side === 'w' ? 1 : -1;
  const value = (l: AnalysisLine) => sign * scoreToNumber(l.score);
  const sorted = [...candidates].sort((a, b) => value(b) - value(a));
  const best = sorted[0];
  if (random() >= cfg.mistakeRate || sorted.length === 1) return best.pv[0];
  // Un "descuido": cualquiera de las otras candidatas que no pierda demasiado.
  const others = sorted.slice(1).filter((l) => value(best) - value(l) <= cfg.maxLossCp);
  if (!others.length) return best.pv[0];
  return others[Math.floor(random() * others.length)].pv[0];
}

/** Pide al motor una jugada para el nivel dado. */
export async function botMove(engine: Engine, fen: string, level: number): Promise<string | null> {
  const cfg = botLevel(level);
  await engine.setOption('Skill Level', cfg.skill);
  const r = await engine.analyze(fen, { depth: cfg.depth, multiPv: cfg.multiPv });
  const side = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  return pickBotMove(r.lines, side, cfg) ?? r.bestMove;
}
