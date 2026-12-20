import { gamePhase, type Color } from '../game';
import type { GameReview, Motif, MoveClass } from './types';

export interface ReviewedGame {
  gameId: string;
  review: GameReview;
  /** Color del usuario; si no se sabe, se cuentan ambos bandos. */
  userColor?: Color;
  playedAt: number;
}

export interface MistakeStats {
  games: number;
  moves: number;
  byClass: Record<MoveClass, number>;
  /** Motivos de error ordenados del más frecuente al menos (solo imprecisiones/errores/graves). */
  topMotifs: { motif: Motif; count: number }[];
  /** Errores y graves por fase de la partida. */
  byPhase: Record<'apertura' | 'medio juego' | 'final', number>;
  /** Precisión media del usuario y su evolución (una entrada por partida, en orden de fecha). */
  averageAccuracy: number;
  accuracyTrend: { gameId: string; playedAt: number; accuracy: number }[];
}

const emptyClass = (): Record<MoveClass, number> => ({ genial: 0, buena: 0, imprecision: 0, error: 0, grave: 0 });

/** Estadísticas de errores del usuario a partir de las partidas revisadas. */
export function computeStats(games: ReviewedGame[]): MistakeStats {
  const byClass = emptyClass();
  const motifs = new Map<Motif, number>();
  const byPhase = { apertura: 0, 'medio juego': 0, final: 0 };
  let moves = 0;
  const trend: MistakeStats['accuracyTrend'] = [];

  for (const g of [...games].sort((a, b) => a.playedAt - b.playedAt)) {
    const mine = g.review.moves.filter((m) => !g.userColor || m.color === g.userColor);
    for (const m of mine) {
      moves++;
      byClass[m.classification]++;
      const bad = m.classification === 'imprecision' || m.classification === 'error' || m.classification === 'grave';
      if (bad && m.motif) motifs.set(m.motif, (motifs.get(m.motif) ?? 0) + 1);
      if (m.classification === 'error' || m.classification === 'grave') byPhase[gamePhase(m.fenBefore)]++;
    }
    const acc = g.userColor ? g.review.accuracy[g.userColor] : (g.review.accuracy.w + g.review.accuracy.b) / 2;
    trend.push({ gameId: g.gameId, playedAt: g.playedAt, accuracy: acc });
  }

  return {
    games: games.length,
    moves,
    byClass,
    topMotifs: [...motifs].map(([motif, count]) => ({ motif, count })).sort((a, b) => b.count - a.count),
    byPhase,
    averageAccuracy: trend.length ? Math.round((trend.reduce((s, t) => s + t.accuracy, 0) / trend.length) * 10) / 10 : 0,
    accuracyTrend: trend,
  };
}
