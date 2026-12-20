import { winChance, type GameAnalysis } from '../engine';
import type { Color } from '../game';
import type { GameReview, Motif, MoveClass } from './types';

/** Ejercicio creado a partir de un error propio: "encuentra la jugada correcta". */
export interface Exercise {
  /** `${gameId}:${ply}` (un ejercicio por jugada mala). */
  id: string;
  gameId: string;
  ply: number;
  /** Posición ANTES del error: el usuario debe encontrar la buena. */
  fen: string;
  /** Color que mueve (el del usuario). */
  color: Color;
  /** Jugadas aceptadas como solución (UCI): la mejor y otras casi igual de buenas. */
  solutions: string[];
  bestSan: string;
  bestLineSan: string[];
  /** Lo que jugó en la partida (para recordarle). */
  playedSan: string;
  classification: MoveClass;
  motif?: Motif;
  explanation: string;
  createdAt: number;
  // ----- Repaso espaciado (cajas de Leitner) -----
  /** 0 = nuevo/fallado … 5 = dominado. */
  box: number;
  /** Cuándo toca repasarlo (ms). */
  due: number;
  attempts: number;
  correct: number;
}

/** Días hasta el próximo repaso según la caja. */
export const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
const DAY = 24 * 60 * 60 * 1000;

/** Una jugada alternativa vale como solución si pierde menos de esto (puntos de probabilidad). */
const SOLUTION_TOLERANCE = 3;

/**
 * Crea ejercicios con los errores (y errores graves) de `userColor` en una partida.
 * Si no se sabe el color del usuario (partida local entre dos personas), usa ambos bandos.
 */
export function exercisesFromReview(
  gameId: string,
  review: GameReview,
  analysis: GameAnalysis,
  userColor: Color | undefined,
  now = Date.now(),
): Exercise[] {
  const out: Exercise[] = [];
  for (const m of review.moves) {
    if (m.classification !== 'error' && m.classification !== 'grave') continue;
    if (userColor && m.color !== userColor) continue;
    if (!m.bestMove || !m.bestSan) continue;
    const before = analysis.positions[m.ply - 1];
    const bestWin = m.winBefore;
    const solutions = new Set<string>([m.bestMove]);
    for (const l of before.lines) {
      const win = m.color === 'w' ? winChance(l.score) : 100 - winChance(l.score);
      if (l.pv[0] && bestWin - win < SOLUTION_TOLERANCE) solutions.add(l.pv[0]);
    }
    solutions.delete(m.uci); // nunca aceptar la jugada mala
    if (!solutions.size) continue;
    out.push({
      id: `${gameId}:${m.ply}`,
      gameId,
      ply: m.ply,
      fen: m.fenBefore,
      color: m.color,
      solutions: [...solutions],
      bestSan: m.bestSan,
      bestLineSan: m.bestLineSan,
      playedSan: m.san,
      classification: m.classification,
      motif: m.motif,
      explanation: m.explanation,
      createdAt: now,
      box: 0,
      due: now,
      attempts: 0,
      correct: 0,
    });
  }
  return out;
}

/** ¿La jugada (UCI) resuelve el ejercicio? */
export function isSolution(ex: Exercise, uci: string): boolean {
  // Coronación sin pieza indicada = dama.
  return ex.solutions.some((s) => s === uci || (s.length === 5 && s.endsWith('q') && s.slice(0, 4) === uci));
}

/** Actualiza el ejercicio tras un intento (repaso espaciado). */
export function recordAttempt(ex: Exercise, correct: boolean, now = Date.now()): Exercise {
  const box = correct ? Math.min(ex.box + 1, BOX_INTERVAL_DAYS.length - 1) : 0;
  return {
    ...ex,
    box,
    // Si falla, vuelve a aparecer pronto (10 minutos).
    due: correct ? now + BOX_INTERVAL_DAYS[box] * DAY : now + 10 * 60 * 1000,
    attempts: ex.attempts + 1,
    correct: ex.correct + (correct ? 1 : 0),
  };
}

/** Ejercicios pendientes hoy, los más atrasados primero. */
export function dueExercises(all: Exercise[], now = Date.now()): Exercise[] {
  return all.filter((e) => e.due <= now).sort((a, b) => a.due - b.due || a.box - b.box);
}
