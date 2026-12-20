import {
  applyUci,
  fenAfterLine,
  forkTargets,
  gamePhase,
  hangingPieces,
  kingSquare,
  materialBalance,
  pieceWithArticle,
  type Color,
  type LocatedPiece,
  type PieceType,
} from '../game';
import type { Score } from '../engine';
import type { Motif } from './types';

/** Todo lo que el profesor sabe de una jugada para explicarla. */
export interface ExplainInput {
  fenBefore: string;
  fenAfter: string;
  color: Color;
  playedUci: string;
  playedSan: string;
  bestUci: string | null;
  bestSan: string | null;
  /** Mejor variante desde la posición de ANTES (UCI), empieza con bestUci. */
  bestLine: string[];
  bestLineSan: string[];
  /** Mejor variante del rival desde la posición de DESPUÉS (UCI). */
  replyLine: string[];
  replyLineSan: string[];
  /** Evaluaciones (punto de vista de blancas) antes y después. */
  scoreBefore: Score;
  scoreAfter: Score;
}

export interface Explanation {
  motif: Motif;
  text: string;
}

const RIVAL = 'el rival';

/** "tu caballo en e5". */
function where(p: LocatedPiece, article: 'tu' | 'su'): string {
  return `${pieceWithArticle(p.type, article)} en ${p.square}`;
}

/** "tu rey y tu torre" / "su dama, su torre y su alfil". */
function listPieces(ps: LocatedPiece[], article: 'tu' | 'su'): string {
  const names = ps.map((p) => pieceWithArticle(p.type, article));
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
}

function line(san: string[], n = 4): string {
  return san.slice(0, n).join(' ');
}

const mateFor = (s: Score, color: Color) => s.type === 'mate' && (color === 'w' ? s.value > 0 : s.value < 0);
const mateIn = (s: Score) => Math.abs(s.type === 'mate' ? s.value : 0);
const opp = (c: Color): Color => (c === 'w' ? 'b' : 'w');

/** Busca la primera pieza del jugador capturada en la variante del rival. */
function firstLostPiece(fen: string, uciLine: string[], victim: Color, maxPlies = 4): { type: PieceType; square: string; byUci: string } | null {
  let current = fen;
  for (const uci of uciLine.slice(0, maxPlies)) {
    const r = applyUci(current, uci);
    if (!r) return null;
    if (r.captured && r.color !== victim) return { type: r.captured, square: r.to, byUci: uci };
    current = r.fenAfter;
  }
  return null;
}

/**
 * Explica, en lenguaje de principiante, por qué una jugada fue mala (o buena).
 * Prueba los motivos del más grave al más suave y devuelve el primero que encaja.
 */
export function explainMistake(x: ExplainInput): Explanation {
  const me = x.color;
  const them = opp(me);
  const best = x.bestSan ? `La mejor jugada era ${x.bestSan}${x.bestLineSan.length > 1 ? ` (${line(x.bestLineSan)})` : ''}.` : '';
  const reply = x.replyLineSan[0];

  // 1) Permite mate.
  if (mateFor(x.scoreAfter, them)) {
    const n = mateIn(x.scoreAfter);
    return {
      motif: 'permite-mate',
      text: `Después de ${x.playedSan}, ${RIVAL} puede darte jaque mate en ${n === 1 ? 'una jugada' : `${n} jugadas`}: ${line(x.replyLineSan, n * 2)}. Antes de mover, revisa siempre los jaques y las amenazas del rival. ${best}`,
    };
  }

  // 2) Mate no visto.
  if (mateFor(x.scoreBefore, me) && !mateFor(x.scoreAfter, me)) {
    const n = mateIn(x.scoreBefore);
    return {
      motif: 'mate-no-visto',
      text: `¡Tenías jaque mate en ${n === 1 ? 'una jugada' : `${n} jugadas`}! Empezaba con ${x.bestSan}: ${line(x.bestLineSan, n * 2)}. Cuando atacas al rey, busca primero los jaques: a veces uno de ellos es mate.`,
    };
  }

  // 3) Pierdo material por la respuesta del rival.
  const balanceNow = materialBalance(x.fenAfter, me);
  const balanceAfterReply = materialBalance(fenAfterLine(x.fenAfter, x.replyLine, 4), me);
  const materialLost = balanceNow - balanceAfterReply;
  if (materialLost >= 2) {
    // 3a) ¿La respuesta del rival es una horquilla?
    const r1 = x.replyLine[0] ? applyUci(x.fenAfter, x.replyLine[0]) : null;
    if (r1) {
      const targets = forkTargets(r1.fenAfter, r1.to);
      if (targets.length >= 2) {
        return {
          motif: 'horquilla-sufrida',
          text: `${RIVAL[0].toUpperCase() + RIVAL.slice(1)} responde ${reply}: una horquilla. ${pieceWithArticle(r1.piece, 'su')[0].toUpperCase() + pieceWithArticle(r1.piece, 'su').slice(1)} ataca a la vez ${listPieces(targets, 'tu')}, y solo puedes salvar una cosa. Fíjate en qué casillas puede saltar el rival para atacar dos piezas a la vez. ${best}`,
        };
      }
    }
    const lost = firstLostPiece(x.fenAfter, x.replyLine, me);
    const played = applyUci(x.fenBefore, x.playedUci);
    if (lost && played && lost.square === played.to) {
      return {
        motif: 'pieza-colgada',
        text: `Moviste ${pieceWithArticle(played.piece, 'tu')} a ${played.to}, donde ${RIVAL} lo puede capturar (${reply}) y no lo recuperas. Antes de soltar una pieza, mira si esa casilla está atacada y si la defiende alguna de tus piezas. ${best}`,
      };
    }
    if (lost) {
      const hangingBefore = hangingPieces(x.fenBefore, me).some((p) => p.square === lost.square);
      const piece: LocatedPiece = { square: lost.square, type: lost.type, color: me };
      if (hangingBefore) {
        return {
          motif: 'pieza-no-salvada',
          text: `${where(piece, 'tu')[0].toUpperCase() + where(piece, 'tu').slice(1)} estaba atacado y no lo pusiste a salvo: ${RIVAL} lo captura con ${reply}. Cuando el rival ataca una pieza tuya, primero muévela, defiéndela o contraataca algo más valioso. ${best}`,
        };
      }
      return {
        motif: 'pieza-descuidada',
        text: `Con ${x.playedSan} dejaste ${where(piece, 'tu')} sin protección y ${RIVAL} lo gana (${line(x.replyLineSan, 3)}). A veces una pieza que mueves estaba defendiendo a otra: revisa qué dejas de proteger. ${best}`,
      };
    }
    return {
      motif: 'pierde-material',
      text: `Esta jugada pierde material: tras ${line(x.replyLineSan)} quedas con ${materialLost} punto${materialLost === 1 ? '' : 's'} menos. ${best}`,
    };
  }

  // 4) Me perdí ganar material.
  if (x.bestUci) {
    const gainBest = materialBalance(fenAfterLine(x.fenBefore, x.bestLine, 5), me);
    const gainPlayed = materialBalance(fenAfterLine(x.fenAfter, x.replyLine, 4), me);
    if (gainBest - gainPlayed >= 2) {
      const b1 = applyUci(x.fenBefore, x.bestUci);
      const targets = b1 ? forkTargets(b1.fenAfter, b1.to) : [];
      if (b1 && targets.length >= 2) {
        return {
          motif: 'horquilla-no-vista',
          text: `No viste la horquilla ${x.bestSan}: ${pieceWithArticle(b1.piece, 'tu')} atacaba a la vez ${listPieces(targets, 'su')} y ganabas material. Busca casillas desde donde una pieza tuya ataque dos cosas a la vez.`,
        };
      }
      const freePiece = hangingPieces(x.fenBefore, them).find((p) => b1 && p.square === b1.to);
      if (b1 && freePiece) {
        return {
          motif: 'captura-gratis',
          text: `${RIVAL[0].toUpperCase() + RIVAL.slice(1)} había dejado ${where(freePiece, 'su')} sin defensa: podías capturarlo gratis con ${x.bestSan}. En cada jugada pregúntate: ¿qué piezas del rival puedo capturar?`,
        };
      }
      return {
        motif: 'tactica-no-vista',
        text: `Había una jugada que ganaba material: ${x.bestSan} (${line(x.bestLineSan)}). Busca jaques, capturas y amenazas antes de mover.`,
      };
    }
  }

  // 5) Coronaciones.
  if (x.bestLine.slice(0, 3).some((u, i) => i % 2 === 0 && u.length === 5) && x.playedUci.length !== 5) {
    return { motif: 'coronacion-no-vista', text: `Podías llevar tu peón a coronar: ${line(x.bestLineSan)}. Un peón que corona se vuelve dama. ${best}` };
  }
  if (x.replyLine.slice(0, 3).some((u, i) => i % 2 === 0 && u.length === 5)) {
    return { motif: 'permite-coronar', text: `Tu jugada deja que el peón del rival llegue a coronar (${line(x.replyLineSan)}). Los peones pasados del rival hay que frenarlos a tiempo. ${best}` };
  }

  // 6) Rey descuidado.
  const played = applyUci(x.fenBefore, x.playedUci);
  if (played) {
    const king = kingSquare(x.fenBefore, me);
    const kingSide = king && 'fgh'.includes(king[0]) ? 'fgh' : king && 'abc'.includes(king[0]) ? 'abc' : '';
    const replyHasCheck = x.replyLineSan.slice(0, 4).some((s, i) => i % 2 === 0 && /[+#]/.test(s));
    if (played.piece === 'p' && kingSide.includes(played.from[0]) && replyHasCheck) {
      return {
        motif: 'rey-descuidado',
        text: `Moviste un peón que protegía a tu rey, y ahora ${RIVAL} puede atacarlo (${line(x.replyLineSan)}). Los peones delante del rey enrocado son su escudo: muévelos solo con un buen motivo. ${best}`,
      };
    }
    const castled = /O-O/.test(x.playedSan);
    if (played.piece === 'k' && !castled && gamePhase(x.fenBefore) !== 'final') {
      return {
        motif: 'rey-descuidado',
        text: `Mover el rey tan pronto lo deja expuesto y pierdes el derecho a enrocar. En la apertura y el medio juego, el rey está más seguro enrocado. ${best}`,
      };
    }
    // 7) Principios de apertura.
    if (played.piece === 'q' && gamePhase(x.fenBefore) === 'apertura') {
      return {
        motif: 'dama-temprano',
        text: `Sacar la dama tan pronto suele ser mala idea: el rival la ataca desarrollando sus piezas y ganando tiempo. En la apertura, primero caballos y alfiles, controla el centro y enroca. ${best}`,
      };
    }
  }

  // 8) Sin un motivo táctico claro.
  return {
    motif: 'posicional',
    text: `Esta jugada no pierde material enseguida, pero empeora tu posición. ${best} Intenta mejorar tus piezas menos activas y controlar casillas centrales.`,
  };
}
