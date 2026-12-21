import type { Color } from '../game';
import { MOTIF_LABEL, MOVE_CLASS_LABEL, type GameReview, type Motif, type MoveReview } from './types';

/**
 * Charla con el profesor después de una partida analizada: "¿por qué perdí?", "¿cuál fue mi peor
 * jugada?", "¿qué hice bien?". Esta parte decide QUÉ decir con hechos del análisis (Stockfish);
 * una IA local puede después decirlo con otras palabras (ver src/blindfold/coach.ts).
 */

export type ChatIntent = 'why-lost' | 'worst' | 'good' | 'improve' | 'move' | 'summary' | 'unknown';

export interface ChatAnswer {
  intent: ChatIntent;
  /** Hechos verificados para la IA. */
  facts: string[];
  /** Respuesta preparada (se usa si no hay IA). */
  text: string;
  /** Jugada (ply) a la que conviene saltar en el visor, si aplica. */
  ply?: number;
}

export const SUGGESTED_QUESTIONS = ['¿Por qué perdí?', '¿Cuál fue mi peor jugada?', '¿Qué hice bien?', '¿Qué debo practicar?'];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function detectIntent(question: string): { intent: ChatIntent; moveNumber?: number } {
  const q = norm(question);
  const num = q.match(/jugada\s*(?:numero\s*)?(\d{1,3})/);
  if (num) return { intent: 'move', moveNumber: Number(num[1]) };
  if (/(por ?que|como) (perdi|me ganaron|me gano)|que paso|donde perdi/.test(q)) return { intent: 'why-lost' };
  if (/peor|mas grave|error grave|cagada|me equivoque/.test(q)) return { intent: 'worst' };
  if (/bien|mejor jugada|acierto|genial|bueno/.test(q)) return { intent: 'good' };
  if (/practicar|mejorar|entrenar|estudiar|consejo/.test(q)) return { intent: 'improve' };
  if (/resumen|como jugue|que tal/.test(q)) return { intent: 'summary' };
  return { intent: 'unknown' };
}

const moveLabel = (m: MoveReview) => `${m.moveNumber}${m.color === 'w' ? '.' : '...'} ${m.san}`;

function describeMistake(m: MoveReview): string {
  const best = m.bestSan ? ` Lo mejor era ${m.bestSan}.` : '';
  const why = m.explanation || (m.motif ? MOTIF_LABEL[m.motif] + '.' : '');
  return `En la jugada ${moveLabel(m)} (${MOVE_CLASS_LABEL[m.classification].toLowerCase()}): ${why}${best}`.replace(/\s+/g, ' ').trim();
}

/** Responde una pregunta sobre la partida desde el punto de vista de `me`. */
export function answerGameQuestion(review: GameReview, me: Color, question: string, result?: '1-0' | '0-1' | '1/2-1/2' | '*'): ChatAnswer {
  const mine = review.moves.filter((m) => m.color === me);
  const mistakes = mine.filter((m) => m.classification === 'error' || m.classification === 'grave').sort((a, b) => b.loss - a.loss);
  const worst = mistakes[0];
  const goods = mine.filter((m) => m.classification === 'genial').concat(mine.filter((m) => m.classification === 'buena' && m.loss < 1));
  const accuracy = Math.round(review.accuracy[me]);
  const won = result === (me === 'w' ? '1-0' : '0-1');
  const lost = result === (me === 'w' ? '0-1' : '1-0');
  const motifCount = new Map<Motif, number>();
  for (const m of mistakes) if (m.motif) motifCount.set(m.motif, (motifCount.get(m.motif) ?? 0) + 1);
  const topMotif = [...motifCount.entries()].sort((a, b) => b[1] - a[1])[0];
  const base = [`Precisión del alumno: ${accuracy} %.`, `Errores y errores graves del alumno: ${mistakes.length}.`];
  const { intent, moveNumber } = detectIntent(question);

  switch (intent) {
    case 'why-lost': {
      if (won) return { intent, facts: [...base, 'El alumno ganó la partida.'], text: `¡Pero si ganaste! Tu precisión fue de ${accuracy} %.` };
      if (!worst) return { intent, facts: [...base, 'No hubo errores claros del alumno.'], text: `No cometiste errores graves (precisión ${accuracy} %). El rival simplemente jugó un poco mejor en los detalles.` };
      const turning = describeMistake(worst);
      const text = `${lost ? 'La partida se decidió' : 'El momento clave fue'} aquí: ${turning}` +
        (mistakes.length > 1 ? ` En total tuviste ${mistakes.length} errores.` : '');
      return { intent, facts: [...base, turning], text, ply: worst.ply };
    }
    case 'worst': {
      if (!worst) return { intent, facts: base, text: `No tuviste errores ni errores graves. ¡Muy bien! Precisión: ${accuracy} %.` };
      const d = describeMistake(worst);
      return { intent, facts: [...base, d], text: d, ply: worst.ply };
    }
    case 'good': {
      const g = goods.find((m) => m.classification === 'genial') ?? goods[0];
      if (!g) return { intent, facts: base, text: `Tu precisión fue de ${accuracy} %. Busquemos juntos mejores jugadas la próxima vez.` };
      const fact = `La jugada ${moveLabel(g)} fue ${MOVE_CLASS_LABEL[g.classification].toLowerCase()}.`;
      return { intent, facts: [...base, fact], text: `${fact} ${goods.length > 1 ? `Hiciste ${goods.length} jugadas muy precisas.` : ''}`.trim(), ply: g.ply };
    }
    case 'improve': {
      if (!topMotif) return { intent, facts: base, text: 'No vi un patrón de errores en esta partida. Sigue practicando tácticas y finales.' };
      const fact = `El error más repetido fue: ${MOTIF_LABEL[topMotif[0]]} (${topMotif[1]} veces).`;
      return { intent, facts: [...base, fact], text: `${fact} Te recomiendo practicarlo en "Entrena con tus errores".` };
    }
    case 'move': {
      const m = review.moves.find((x) => x.moveNumber === moveNumber && x.color === me) ?? review.moves.find((x) => x.moveNumber === moveNumber);
      if (!m) return { intent, facts: base, text: `No encuentro la jugada ${moveNumber} en esta partida.` };
      const d = m.classification === 'buena' || m.classification === 'genial'
        ? `La jugada ${moveLabel(m)} fue ${MOVE_CLASS_LABEL[m.classification].toLowerCase()}.`
        : describeMistake(m);
      return { intent, facts: [...base, d], text: d, ply: m.ply };
    }
    case 'summary': {
      const text = `Precisión ${accuracy} %, ${mistakes.length} ${mistakes.length === 1 ? 'error' : 'errores'}` +
        (worst ? `; el más caro fue ${moveLabel(worst)}.` : '. ¡Sin errores graves!');
      return { intent, facts: base, text, ply: worst?.ply };
    }
    default:
      return { intent, facts: base, text: `Puedo contarte: ${SUGGESTED_QUESTIONS.join(' · ')} o "jugada 12".` };
  }
}
