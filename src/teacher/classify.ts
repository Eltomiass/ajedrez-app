import { applyUci, materialBalance, uciLineToSan, type Color } from '../game';
import { winChance, type GameAnalysis } from '../engine';
import { explainMistake } from './explain';
import type { GameReview, MoveClass, MoveReview } from './types';

/**
 * Umbrales en puntos de probabilidad de ganar perdidos (0–100).
 * Referencia: perder un peón en posición igualada ≈ 9 puntos; perder una pieza menor ≈ 25.
 */
export const THRESHOLDS = { imprecision: 5, error: 10, grave: 18 } as const;

export function classifyLoss(loss: number): Exclude<MoveClass, 'genial'> {
  if (loss >= THRESHOLDS.grave) return 'grave';
  if (loss >= THRESHOLDS.error) return 'error';
  if (loss >= THRESHOLDS.imprecision) return 'imprecision';
  return 'buena';
}

/** Probabilidad de ganar desde el punto de vista de `color`. */
const pov = (whiteWin: number, color: Color) => (color === 'w' ? whiteWin : 100 - whiteWin);

/** Precisión de una jugada (0–100) según los puntos perdidos (fórmula de Lichess). */
export function moveAccuracy(loss: number): number {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}

/**
 * Revisa todas las jugadas de una partida ya analizada por el motor.
 * `moves` son las jugadas UCI; `analysis.positions[i]` es la posición tras i jugadas.
 */
export function reviewGame(moves: readonly string[], analysis: GameAnalysis): GameReview {
  const reviews: MoveReview[] = [];
  const accSum = { w: 0, b: 0 };
  const accCount = { w: 0, b: 0 };

  for (let ply = 1; ply <= moves.length && ply < analysis.positions.length; ply++) {
    const before = analysis.positions[ply - 1];
    const after = analysis.positions[ply];
    const uci = moves[ply - 1];
    const played = applyUci(before.fen, uci);
    if (!played) break;
    const color = played.color;

    const winBefore = pov(before.winChance, color);
    const winAfter = pov(after.winChance, color);
    const isBest = before.bestMove === uci;
    // Si jugó la mejor, la pérdida es 0 (las diferencias son "ruido" del motor).
    const loss = isBest ? 0 : Math.max(0, winBefore - winAfter);
    let classification: MoveClass = classifyLoss(loss);

    const bestLine = before.lines[0]?.pv ?? (before.bestMove ? [before.bestMove] : []);
    const replyLine = after.lines[0]?.pv ?? [];
    const bestLineSan = uciLineToSan(before.fen, bestLine, 6);
    const replyLineSan = uciLineToSan(after.fen, replyLine, 6);

    let motif: MoveReview['motif'];
    let explanation = '';

    if (classification === 'buena' && loss < 2 && winBefore > 25 && winBefore < 92) {
      // ¿Genial? (a) sacrificio correcto: entrega material y la posición sigue bien;
      // (b) única jugada: la segunda mejor opción era mucho peor.
      const sacrifice = materialBalance(after.fen, color) - materialBalance(before.fen, color) <= -2 ||
        (replyLine[0] !== undefined && (() => {
          const r = applyUci(after.fen, replyLine[0]);
          return !!r?.captured && r.to === played.to && ['n', 'b', 'r', 'q'].includes(played.piece) &&
            materialBalance(r.fenAfter, color) < materialBalance(before.fen, color) - 1;
        })());
      const second = before.lines[1];
      const onlyMove = !!second && pov(winChance(second.score), color) < winBefore - 15;
      if (sacrifice && winAfter >= winBefore - 2) {
        classification = 'genial';
        motif = 'sacrificio';
        explanation = `¡Muy bien! Entregaste material a propósito y la posición sigue siendo buena: el motor confirma que el sacrificio funciona.`;
      } else if (onlyMove && isBest) {
        classification = 'genial';
        motif = 'unica-jugada';
        explanation = `¡Excelente! Era la única jugada buena: cualquier otra empeoraba mucho tu posición.`;
      }
    }

    if (classification === 'imprecision' || classification === 'error' || classification === 'grave') {
      const e = explainMistake({
        fenBefore: before.fen,
        fenAfter: after.fen,
        color,
        playedUci: uci,
        playedSan: played.san,
        bestUci: before.bestMove,
        bestSan: bestLineSan[0] ?? null,
        bestLine,
        bestLineSan,
        replyLine,
        replyLineSan,
        scoreBefore: before.score,
        scoreAfter: after.score,
      });
      motif = e.motif;
      explanation = e.text;
    }

    accSum[color] += moveAccuracy(loss);
    accCount[color]++;
    reviews.push({
      ply,
      moveNumber: Number(before.fen.split(' ')[5]) || Math.ceil(ply / 2),
      color,
      uci,
      san: played.san,
      fenBefore: before.fen,
      fenAfter: after.fen,
      winBefore,
      winAfter,
      loss,
      classification,
      bestMove: before.bestMove,
      bestSan: bestLineSan[0] ?? null,
      bestLineSan,
      replyLineSan,
      motif,
      explanation,
    });
  }

  const avg = (c: Color) => (accCount[c] ? Math.round((accSum[c] / accCount[c]) * 10) / 10 : 0);
  return { moves: reviews, accuracy: { w: avg('w'), b: avg('b') } };
}
