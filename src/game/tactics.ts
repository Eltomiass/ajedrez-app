import { Chess, type Square as CjsSquare } from 'chess.js';
import type { Color, MoveInput, PieceType, Square } from './types';

/**
 * Herramientas tácticas sobre una posición (FEN). Las usa el modo profesor para explicar
 * errores. Viven en src/game porque es el único módulo que puede usar chess.js.
 */

/** Valor clásico de las piezas (en peones). El rey no se cambia nunca. */
export const PIECE_VALUE: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const PIECE_NAME: Record<PieceType, string> = {
  p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey',
};

/** "tu caballo", "tu dama"… (con artículo correcto en español). */
export function pieceWithArticle(type: PieceType, article: 'el' | 'tu' | 'su'): string {
  const fem = type === 'q' || type === 'r';
  const art = article === 'el' ? (fem ? 'la' : 'el') : article;
  return `${art} ${PIECE_NAME[type]}`;
}

export interface LocatedPiece {
  square: Square;
  type: PieceType;
  color: Color;
}

const opp = (c: Color): Color => (c === 'w' ? 'b' : 'w');

function load(fen: string): Chess {
  // skipValidation: aceptamos posiciones "raras" que usamos para mirar ataques.
  return new Chess(fen, { skipValidation: true });
}

function piecesOf(chess: Chess, color?: Color): LocatedPiece[] {
  const out: LocatedPiece[] = [];
  chess.board().forEach((row) =>
    row.forEach((sq) => {
      if (sq && (!color || sq.color === color)) out.push({ square: sq.square, type: sq.type, color: sq.color });
    }),
  );
  return out;
}

/** Material de cada bando (suma de valores, sin reyes). */
export function material(fen: string): { w: number; b: number } {
  const m = { w: 0, b: 0 };
  for (const p of piecesOf(load(fen))) m[p.color] += PIECE_VALUE[p.type];
  return m;
}

/** Diferencia de material desde el punto de vista de `color` (positivo = va ganando material). */
export function materialBalance(fen: string, color: Color): number {
  const m = material(fen);
  return m[color] - m[opp(color)];
}

/**
 * Piezas COLGADAS de `color`: atacadas por el rival y, o bien sin defensa, o bien atacadas
 * por una pieza de menor valor (cambiarla igual pierde material).
 */
export function hangingPieces(fen: string, color: Color): LocatedPiece[] {
  const chess = load(fen);
  const out: LocatedPiece[] = [];
  for (const p of piecesOf(chess, color)) {
    if (p.type === 'k') continue;
    const attackers = chess.attackers(p.square as CjsSquare, opp(color));
    if (!attackers.length) continue;
    const defenders = chess.attackers(p.square as CjsSquare, color);
    const cheapest = Math.min(...attackers.map((s) => PIECE_VALUE[chess.get(s)!.type] || 100));
    if (!defenders.length || cheapest < PIECE_VALUE[p.type]) out.push(p);
  }
  return out.sort((a, b) => PIECE_VALUE[b.type] - PIECE_VALUE[a.type]);
}

export function threats(fen: string, color: Color) {
  const chess = load(fen);
  return hangingPieces(fen, color).flatMap(({ square, type }) => {
    const defended = chess.attackers(square as CjsSquare, color).length > 0;
    return chess.attackers(square as CjsSquare, opp(color))
      .filter(from => !defended || (PIECE_VALUE[chess.get(from)!.type] || 100) < PIECE_VALUE[type])
      .map(from => ({ from, to: square, color: 'threat' as const }));
  });
}

export function blunderWarning(fenBefore: string, move: MoveInput): string | null {
  const played = applyUci(fenBefore, move.from + move.to + (move.promotion ?? ''));
  if (!played || played.san.endsWith('#')) return null;
  const before = hangingPieces(fenBefore, played.color);
  const gain = played.captured ? PIECE_VALUE[played.captured] : 0;
  const risk = hangingPieces(played.fenAfter, played.color).find(({ square, type }) => {
    if (PIECE_VALUE[type] < 3 || gain >= PIECE_VALUE[type]) return false;
    // Seguir la misma pieza aunque se haya desplazado (incluida la torre del enroque).
    let origin = square === played.to ? played.from : square;
    if (played.san.startsWith('O-O') && type === 'r') {
      const long = played.san.startsWith('O-O-O');
      if (square[0] === (long ? 'd' : 'f')) origin = (long ? 'a' : 'h') + square[1];
    }
    return !before.some(p => p.square === origin && p.type === type);
  });
  if (!risk) return null;
  const defended = load(played.fenAfter).attackers(risk.square as CjsSquare, played.color).length;
  return `¿Seguro? Tu ${PIECE_NAME[risk.type]} de ${risk.square} quedaría ${defended ? 'en peligro' : 'sin defensa'}.`;
}

/** Piezas del rival (de `victimColor`) que ataca la pieza situada en `from`. */
export function attackedBy(fen: string, from: Square): LocatedPiece[] {
  const chess = load(fen);
  const attacker = chess.get(from as CjsSquare);
  if (!attacker) return [];
  return piecesOf(chess, opp(attacker.color)).filter((p) =>
    chess.attackers(p.square as CjsSquare, attacker.color).includes(from as CjsSquare),
  );
}

/**
 * ¿La pieza en `from` hace una HORQUILLA? (ataca a la vez 2 o más objetivos valiosos:
 * el rey, o piezas que valen más que ella o que están sin defensa).
 * Devuelve los objetivos, o [] si no es horquilla.
 */
export function forkTargets(fen: string, from: Square): LocatedPiece[] {
  const chess = load(fen);
  const attacker = chess.get(from as CjsSquare);
  if (!attacker) return [];
  const myValue = PIECE_VALUE[attacker.type] || 100;
  const targets = attackedBy(fen, from).filter((t) => {
    if (t.type === 'k') return true;
    if (t.type === 'p') return false;
    const defended = chess.attackers(t.square as CjsSquare, t.color).length > 0;
    return PIECE_VALUE[t.type] > myValue || !defended;
  });
  return targets.length >= 2 ? targets : [];
}

/** Casilla del rey de `color`. */
export function kingSquare(fen: string, color: Color): Square | null {
  return piecesOf(load(fen), color).find((p) => p.type === 'k')?.square ?? null;
}

/** ¿El bando que mueve está en jaque? */
export function isCheck(fen: string): boolean {
  return load(fen).inCheck();
}

/** Aplica una jugada UCI a un FEN. Devuelve info de la jugada o null si es ilegal. */
export function applyUci(fen: string, uci: string): {
  fenAfter: string; san: string; piece: PieceType; captured?: PieceType; color: Color; from: Square; to: Square; promotion?: PieceType;
} | null {
  const chess = load(fen);
  try {
    const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return { fenAfter: chess.fen(), san: m.san, piece: m.piece, captured: m.captured, color: m.color, from: m.from, to: m.to, promotion: m.promotion as PieceType | undefined };
  } catch {
    return null;
  }
}

/** Convierte una variante UCI a SAN ("e2e4 e7e5" → ["e4", "e5"]); se corta en la primera ilegal. */
export function uciLineToSan(fen: string, uciMoves: readonly string[], max = 99): string[] {
  const out: string[] = [];
  let current = fen;
  for (const uci of uciMoves.slice(0, max)) {
    const r = applyUci(current, uci);
    if (!r) break;
    out.push(r.san);
    current = r.fenAfter;
  }
  return out;
}

/** FEN tras recorrer una variante UCI (hasta `max` jugadas). */
export function fenAfterLine(fen: string, uciMoves: readonly string[], max = 99): string {
  let current = fen;
  for (const uci of uciMoves.slice(0, max)) {
    const r = applyUci(current, uci);
    if (!r) break;
    current = r.fenAfter;
  }
  return current;
}

/** Fase de la partida según el material que queda y el número de jugada. */
export function gamePhase(fen: string): 'apertura' | 'medio juego' | 'final' {
  const m = material(fen);
  const fullmove = Number(fen.split(' ')[5]) || 1;
  const total = m.w + m.b;
  if (total <= 26) return 'final';
  if (fullmove <= 10) return 'apertura';
  return 'medio juego';
}
