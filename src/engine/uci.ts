// Lectura del protocolo UCI (cómo habla Stockfish). Funciones puras, fáciles de probar.

/** Evaluación: en centipeones (100 = un peón) o mate en N (positivo = gana quien se indica). */
export type Score = { type: 'cp'; value: number } | { type: 'mate'; value: number };

export interface InfoLine {
  depth: number;
  multipv: number;
  /** Desde el punto de vista del BANDO QUE MUEVE (así lo envía UCI). */
  score: Score;
  /** Variante principal en UCI ("e2e4 e7e5 …"). */
  pv: string[];
  nodes?: number;
  /** "lowerbound"/"upperbound": evaluación provisional, mejor ignorarla. */
  bound?: 'lower' | 'upper';
}

/** Lee una línea "info …" con evaluación y variante. Devuelve null si no es de ese tipo. */
export function parseInfo(line: string): InfoLine | null {
  if (!line.startsWith('info ') || !line.includes(' pv ') || !line.includes(' score ')) return null;
  const tokens = line.split(/\s+/);
  const info: Partial<InfoLine> & { multipv: number } = { multipv: 1 };
  for (let i = 1; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'depth') info.depth = Number(tokens[++i]);
    else if (t === 'multipv') info.multipv = Number(tokens[++i]);
    else if (t === 'nodes') info.nodes = Number(tokens[++i]);
    else if (t === 'score') {
      const kind = tokens[++i];
      const value = Number(tokens[++i]);
      if (kind === 'cp' || kind === 'mate') info.score = { type: kind, value };
      if (tokens[i + 1] === 'lowerbound' || tokens[i + 1] === 'upperbound') {
        info.bound = tokens[++i] === 'lowerbound' ? 'lower' : 'upper';
      }
    } else if (t === 'pv') {
      info.pv = tokens.slice(i + 1).filter(Boolean);
      break;
    }
  }
  if (info.depth === undefined || !info.score || !info.pv?.length) return null;
  return info as InfoLine;
}

/** Lee "bestmove e2e4 ponder e7e5". "(none)" significa que no hay jugadas (mate o ahogado). */
export function parseBestMove(line: string): { best: string | null } | null {
  const m = /^bestmove\s+(\S+)/.exec(line);
  if (!m) return null;
  return { best: m[1] === '(none)' ? null : m[1] };
}

/** Cambia la evaluación al punto de vista de las BLANCAS (positivo = mejor para blancas). */
export function toWhitePov(score: Score, sideToMove: 'w' | 'b'): Score {
  return sideToMove === 'w' ? score : { type: score.type, value: -score.value };
}

/**
 * Probabilidad de ganar (0–100) para las blancas según la evaluación.
 * Fórmula usada por Lichess (ajustada con millones de partidas): con +1 peón ≈ 59 %.
 */
export function winChance(score: Score): number {
  if (score.type === 'mate') return score.value > 0 ? 100 : score.value < 0 ? 0 : 50;
  const cp = Math.max(-1000, Math.min(1000, score.value));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

/** Texto corto para mostrar: "+1.3", "-0.4", "M3", "-M2". */
export function formatScore(score: Score): string {
  if (score.type === 'mate') return score.value >= 0 ? `M${score.value}` : `-M${-score.value}`;
  const v = score.value / 100;
  return `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
}

/** Para ordenar: un mate vale más que cualquier ventaja (mates más cortos, más). */
export function scoreToNumber(score: Score): number {
  if (score.type === 'cp') return score.value;
  return score.value > 0 ? 100_000 - score.value : -100_000 - score.value;
}
