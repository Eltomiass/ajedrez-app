import { botMove, winChance } from '../engine';
import { templateCoach, type BlindfoldDeps, type Coach } from '../blindfold';
import { appleCoach } from './appleCoach';
import { getEngine, getMaia, loadMaia } from './engineService';

export type RivalChoice = { engine: 'maia'; elo: number } | { engine: 'stockfish'; level: number };

/**
 * Conecta la sesión a ciegas con los motores reales:
 * - evaluate: Stockfish (motor 'batch') a profundidad 12, para el profesor.
 * - rivalMove: Maia (como una persona) o Stockfish con el nivel del villano (motor 'bot').
 * - coach: Apple Intelligence si el iPhone lo tiene; si no, el profesor clásico.
 */
export async function createBlindfoldDeps(rival: RivalChoice): Promise<BlindfoldDeps & { coachName: string }> {
  const coach: Coach = (await appleCoach.available().catch(() => false)) ? appleCoach : templateCoach;
  if (rival.engine === 'maia') await loadMaia();
  return {
    coach,
    coachName: coach.name,
    async evaluate(fen) {
      const r = await getEngine('batch').analyze(fen, { depth: 12 });
      const line = r.lines[0];
      return { whiteWin: line ? winChance(line.score) : 50, bestUci: r.bestMove };
    },
    async rivalMove(fen, priorFens) {
      if (rival.engine === 'maia') {
        return getMaia().move(fen, { elo: rival.elo, oppoElo: rival.elo, priorFens });
      }
      return botMove(getEngine('bot'), fen, rival.level);
    },
  };
}
