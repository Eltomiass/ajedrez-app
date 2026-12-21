import { Chess, type Move, type Square as CjsSquare } from 'chess.js';
import { PIECE_NAME, pieceWithArticle } from './tactics';
import type { Color, PieceType, Square } from './types';

/**
 * Traductor entre jugadas habladas en español o inglés y jugadas de ajedrez, para el modo "A ciegas".
 * Vive en src/game porque usa chess.js. No sabe nada de micrófonos ni de React: recibe texto.
 */

export interface SpokenMove { from: Square; to: Square; promotion?: PieceType; san: string }

export type ParseResult =
  | { kind: 'move'; move: SpokenMove }
  | { kind: 'ambiguous'; options: SpokenMove[] }
  | { kind: 'illegal'; reason: string }
  | { kind: 'unparsed' };

const PIECE_WORDS: Record<string, PieceType> = {
  rey: 'k', dama: 'q', reina: 'q', torre: 'r', alfil: 'b', caballo: 'n', peon: 'p', peones: 'p',
};
/** Letras de SAN en español (R D T A C) que a veces escribe el reconocedor: "Cf3". */
const SAN_LETTER: Record<string, PieceType> = { r: 'k', d: 'q', t: 'r', a: 'b', c: 'n', p: 'p' };
const FILE_WORDS: Record<string, string> = {
  a: 'a', ah: 'a', b: 'b', be: 'b', ve: 'b', v: 'b', c: 'c', ce: 'c', se: 'c', d: 'd', de: 'd',
  e: 'e', he: 'e', f: 'f', efe: 'f', g: 'g', ge: 'g', je: 'g', j: 'g', h: 'h', hache: 'h', ache: 'h',
};
const RANK_WORDS: Record<string, string> = {
  uno: '1', un: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8',
};
const CAPTURE_WORDS = new Set(['toma', 'come', 'captura', 'por', 'x', 'tomo', 'como', 'capturo']);
const PROMO_WORDS = new Set(['corona', 'corono', 'coronar', 'coronando', 'promociona', 'promociono', 'promocion', 'coronacion']);

export function normalizeSpeech(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,;:!?¿¡"'()+#=]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
}

type Token =
  | { t: 'piece'; v: PieceType } | { t: 'file'; v: string; raw?: string } | { t: 'rank'; v: string }
  | { t: 'square'; v: Square } | { t: 'capture' } | { t: 'promo' } | { t: 'castle'; side?: 'k' | 'q' };

export type Lang = 'es' | 'en';
export const englishPieces = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const englishRanks = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const englishFiles: Record<string, string> = {
  bee: 'b', be: 'b', see: 'c', sea: 'c', dee: 'd', ef: 'f', gee: 'g', aitch: 'h', age: 'h',
};
const englishWords: Record<string, PieceType> = {
  king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', night: 'n', horse: 'n', pawn: 'p',
};

export function englishSquare(text: string): Square | undefined {
  const match = /^([a-z]+) ?([1-8]|one|two|too|three|four|for|five|six|seven|eight)$/.exec(text);
  if (!match) return;
  const file = englishFiles[match[1]] ?? match[1];
  if (!/^[a-h]$/.test(file)) return;
  const rank = match[2] === 'too' ? 'two' : match[2] === 'for' ? 'four' : match[2];
  return (file + (Number(rank) || englishRanks.indexOf(rank))) as Square;
}

function englishTokens(text: string): Token[] {
  // Conserva la mayúscula del alfil para distinguir Bxe5 de bxe5.
  const san = text.trim().match(/^([KQRBN]|[a-h](?=x))?([a-h])?(x)?([a-h][1-8])(?:=?([QRBN]))?[+#]?$/);
  const tokens: Token[] = [];
  if (san) {
    if (san[1] && /[A-Z]/.test(san[1])) tokens.push({ t: 'piece', v: san[1].toLowerCase() as PieceType });
    else if (san[1]) tokens.push({ t: 'piece', v: 'p' }, { t: 'file', v: san[1] });
    if (san[2]) tokens.push({ t: 'file', v: san[2] });
    if (san[3]) tokens.push({ t: 'capture' });
    tokens.push({ t: 'square', v: san[4] });
    if (san[5]) tokens.push({ t: 'promo' }, { t: 'piece', v: san[5].toLowerCase() as PieceType });
    return tokens;
  }
  const normalized = normalizeSpeech(text);
  if (/^(o o|0 0|oo)$/.test(normalized)) return [{ t: 'castle', side: 'k' }];
  if (/^(o o o|0 0 0|ooo)$/.test(normalized)) return [{ t: 'castle', side: 'q' }];
  const words = normalized.split(' ');
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const square = englishSquare(w);
    const pair = englishSquare(w + ' ' + words[i + 1]);
    if (w === 'a' && englishWords[words[i + 1]]) continue;
    // "castle king side" / "queen side": el lado del enroque, no una pieza.
    if ((w === 'king' || w === 'queen') && words[i + 1] === 'side') { tokens.push({ t: 'castle', side: w === 'king' ? 'k' : 'q' }); i++; continue; }
    if (square) tokens.push({ t: 'square', v: square });
    else if (pair) { tokens.push({ t: 'square', v: pair }); i++; }
    else if (w === 'castle') tokens.push({ t: 'castle' });
    else if (/^(short|kingside|long|queenside)$/.test(w)) tokens.push({ t: 'castle', side: /short|king/.test(w) ? 'k' : 'q' });
    else if (/^(takes|captures|x)$/.test(w)) tokens.push({ t: 'capture' });
    else if (/^(promotes?|equals)$/.test(w)) tokens.push({ t: 'promo' });
    else if (englishWords[w]) tokens.push({ t: 'piece', v: englishWords[w] });
    else if (/^[a-h]$/.test(w) || englishFiles[w]) tokens.push({ t: 'file', v: englishFiles[w] ?? w });
  }
  return tokens;
}

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const w of normalizeSpeech(text).split(' ')) {
    if (!w) continue;
    if (w === 'enroque' || w === 'enroco') { out.push({ t: 'castle' }); continue; }
    if (w === 'corto') { out.push({ t: 'castle', side: 'k' }); continue; }
    if (w === 'largo') { out.push({ t: 'castle', side: 'q' }); continue; }
    if (w === 'o o o' || w === 'ooo' || w === '000') { out.push({ t: 'castle' }, { t: 'castle', side: 'q' }); continue; }
    if (w === 'oo' || w === '00') { out.push({ t: 'castle' }, { t: 'castle', side: 'k' }); continue; }
    if (PIECE_WORDS[w]) { out.push({ t: 'piece', v: PIECE_WORDS[w] }); continue; }
    if (CAPTURE_WORDS.has(w)) { out.push({ t: 'capture' }); continue; }
    if (PROMO_WORDS.has(w)) { out.push({ t: 'promo' }); continue; }
    if (RANK_WORDS[w]) { out.push({ t: 'rank', v: RANK_WORDS[w] }); continue; }
    if (/^[1-8]$/.test(w)) { out.push({ t: 'rank', v: w }); continue; }
    if (FILE_WORDS[w]) { out.push({ t: 'file', v: FILE_WORDS[w], raw: w }); continue; }
    // Captura de peón: "dxe5", "axb4" (la primera letra es la columna, no una pieza).
    const pawnCapture = w.match(/^([a-h])x([a-h][1-8])([dtac])?$/);
    if (pawnCapture) {
      out.push({ t: 'piece', v: 'p' }, { t: 'file', v: pawnCapture[1] }, { t: 'capture' }, { t: 'square', v: pawnCapture[2] as Square });
      if (pawnCapture[3]) out.push({ t: 'promo' }, { t: 'piece', v: SAN_LETTER[pawnCapture[3]] });
      continue;
    }
    // Formas compactas: "e4", "cf3", "exd5", "axb4", "e8d" (promoción a dama).
    const compact = w.match(/^([rdtacp])?([a-h])?(x)?([a-h][1-8])([dtac])?$/);
    if (compact) {
      if (compact[1]) out.push({ t: 'piece', v: SAN_LETTER[compact[1]] });
      if (compact[2]) out.push({ t: 'file', v: compact[2] });
      if (compact[3]) out.push({ t: 'capture' });
      out.push({ t: 'square', v: compact[4] as Square });
      if (compact[5]) out.push({ t: 'promo' }, { t: 'piece', v: SAN_LETTER[compact[5]] });
      continue;
    }
    // Una cifra pegada a la palabra de la columna: "efe3", "de4".
    const glued = w.match(/^([a-z]+?)([1-8])$/);
    if (glued && FILE_WORDS[glued[1]]) { out.push({ t: 'square', v: (FILE_WORDS[glued[1]] + glued[2]) as Square }); continue; }
    // Palabras de relleno ("a", "en", "mi", "juego", "mueve"...) se ignoran.
  }
  // Une "columna + fila" en una casilla ("efe" "tres" → f3).
  const merged: Token[] = [];
  for (let i = 0; i < out.length; i++) {
    const cur = out[i], next = out[i + 1];
    if (cur.t === 'file' && next?.t === 'rank') { merged.push({ t: 'square', v: (cur.v + next.v) as Square }); i++; }
    else merged.push(cur);
  }
  return merged;
}

function load(fen: string): Chess { return new Chess(fen, { skipValidation: true }); }

const toSpoken = (m: Move): SpokenMove => ({ from: m.from, to: m.to, promotion: m.promotion as PieceType | undefined, san: m.san });

/** Convierte lo que dijo (o escribió) la persona en una jugada legal de la posición. */
export function parseSpokenMove(fen: string, text: string, lang: Lang = 'es'): ParseResult {
  if (lang === 'en') return parseOnce(fen, text, lang);
  const first = parseOnce(fen, text);
  // "cxd5" puede ser peón de c toma d5 o Caballo toma d5 (notación en español): si como peón no vale, probamos la pieza.
  const sanPiece = normalizeSpeech(text).match(/^([dtac])x([a-h][1-8])$/);
  if (sanPiece && first.kind !== 'move' && first.kind !== 'ambiguous') {
    const word = { d: 'dama', t: 'torre', a: 'alfil', c: 'caballo' }[sanPiece[1] as 'd' | 't' | 'a' | 'c'];
    const second = parseOnce(fen, `${word} toma ${sanPiece[2]}`);
    if (second.kind === 'move' || second.kind === 'ambiguous') return second;
  }
  return first;
}

function parseOnce(fen: string, text: string, lang: Lang = 'es'): ParseResult {
  const chess = load(fen);
  const legal = chess.moves({ verbose: true });
  const en = lang === 'en';
  if (en) {
    const exact = legal.find(m => m.san.replace(/[+#]$/, '') === text.trim().replace(/[+#]$/, ''));
    if (exact) return { kind: 'move', move: toSpoken(exact) };
  }
  const tokens = en ? englishTokens(text) : tokenize(text);
  if (!tokens.length) return { kind: 'unparsed' };

  if (tokens.some((t) => t.t === 'castle')) {
    const side = tokens.find((t): t is { t: 'castle'; side: 'k' | 'q' } => t.t === 'castle' && !!t.side)?.side;
    const castles = legal.filter((m) => (side ? m.flags.includes(side) : m.flags.includes('k') || m.flags.includes('q')));
    if (castles.length === 1) return { kind: 'move', move: toSpoken(castles[0]) };
    if (castles.length > 1) return { kind: 'ambiguous', options: castles.map(toSpoken) };
    return { kind: 'illegal', reason: en ? (chess.inCheck() ? "You cannot castle while in check." : "Castling is unavailable. Check castling rights, blocked squares and attacks on the king’s path.") : explainCastle(chess, side) };
  }

  const squares = tokens.filter((t): t is { t: 'square'; v: Square } => t.t === 'square').map((t) => t.v);
  if (!squares.length) return { kind: 'unparsed' };
  const promoIdx = tokens.findIndex((t) => t.t === 'promo');
  const pieces = tokens.filter((t, i): t is { t: 'piece'; v: PieceType } => t.t === 'piece' && (promoIdx < 0 || i < promoIdx));
  const promoPiece = promoIdx >= 0 ? tokens.slice(promoIdx).find((t): t is { t: 'piece'; v: PieceType } => t.t === 'piece')?.v : undefined;
  const to = squares[squares.length - 1];
  const from = squares.length > 1 ? squares[0] : undefined;
  const fileToken = tokens.find((t): t is { t: 'file'; v: string; raw?: string } => t.t === 'file');
  let fileHint = fileToken?.v;
  const capture = tokens.some((t) => t.t === 'capture');
  let piece = pieces[0]?.v;
  // "c f3": si ninguna pieza de la columna c llega a f3, la "c" era la letra del caballo (C, A, T, D, R).
  // Solo con una letra suelta que no sea la preposición "a" ("de" ya no es una letra suelta).
  if (!piece && fileHint && fileToken?.raw?.length === 1 && fileToken.raw !== 'a' && SAN_LETTER[fileHint] && !legal.some((m) => m.to === to && m.from[0] === fileHint)) {
    piece = SAN_LETTER[fileHint];
    fileHint = undefined;
  }

  let candidates = legal.filter((m) => m.to === to && (!from || m.from === from));
  if (piece) candidates = candidates.filter((m) => m.piece === piece);
  else if (!from) {
    // Sin pieza nombrada, "e4" es jugada de peón (como en notación). Si ningún peón llega, se consideran todas.
    const pawns = candidates.filter((m) => m.piece === 'p');
    if (pawns.length) candidates = pawns;
  }
  if (capture) {
    const captures = candidates.filter((m) => m.captured);
    if (!captures.length && candidates.length) {
      return { kind: 'illegal', reason: en ? `There is no opponent piece to capture on ${to}.` : `En ${to} no hay ninguna pieza de tu rival para capturar.` };
    }
    candidates = captures;
  }
  if (en && fileHint) {
    candidates = candidates.filter(m => m.from[0] === fileHint);
    if (!candidates.length) return { kind: 'illegal', reason: `No matching move from the ${fileHint} file to ${to}.` };
  }
  if (en && promoIdx >= 0 && !candidates.some(m => m.promotion)) return { kind: 'illegal', reason: 'Only a pawn reaching the last rank can promote.' };
  if (fileHint && candidates.length > 1) {
    const byFile = candidates.filter((m) => m.from[0] === fileHint);
    if (byFile.length) candidates = byFile;
  }
  if (candidates.some((m) => m.promotion)) {
    const wanted = promoPiece ?? 'q';
    candidates = candidates.filter((m) => m.promotion === wanted);
  }
  if (candidates.length === 1) return { kind: 'move', move: toSpoken(candidates[0]) };
  if (candidates.length > 1) return { kind: 'ambiguous', options: candidates.map(toSpoken) };
  return { kind: 'illegal', reason: explainIllegal(chess, piece ?? (from ? (chess.get(from as CjsSquare)?.type as PieceType | undefined) : undefined), to, from, lang) };
}

const opp = (c: Color): Color => (c === 'w' ? 'b' : 'w');

function piecesOf(chess: Chess, color: Color, type?: PieceType): { square: Square; type: PieceType }[] {
  const out: { square: Square; type: PieceType }[] = [];
  chess.board().forEach((row) => row.forEach((sq) => {
    if (sq && sq.color === color && (!type || sq.type === type)) out.push({ square: sq.square, type: sq.type });
  }));
  return out;
}

function listSquares(list: { square: Square }[]): string {
  const s = list.map((p) => p.square);
  return s.length <= 1 ? s.join('') : `${s.slice(0, -1).join(', ')} y ${s[s.length - 1]}`;
}

function checkers(chess: Chess): string {
  const me = chess.turn();
  const king = piecesOf(chess, me, 'k')[0];
  if (!king) return '';
  const by = chess.attackers(king.square as CjsSquare, opp(me));
  return by.map((sq) => `${pieceWithArticle(chess.get(sq)!.type as PieceType, 'su')} de ${sq}`).join(' y ');
}

/** Explica, en lenguaje de principiante, por qué una jugada no se puede hacer. */
export function explainIllegal(chess: Chess, piece: PieceType | undefined, to: Square, from?: Square, lang: Lang = 'es'): string {
  const me = chess.turn();
  const own = chess.get(to as CjsSquare);
  if (lang === 'en') {
    if (from && !chess.get(from as CjsSquare)) return `There is no piece on ${from}.`;
    if (from && chess.get(from as CjsSquare)?.color !== me) return `The piece on ${from} belongs to your opponent.`;
    if (own?.color === me) return `Your ${englishPieces[own.type]} already occupies ${to}.`;
    if (chess.inCheck()) return 'You are in check. Protect your king first.';
    if (piece && !piecesOf(chess, me, piece).length) return `You have no ${englishPieces[piece]} left.`;
    if (piece && piece !== 'p' && chess.attackers(to as CjsSquare, me).some(sq =>
      chess.get(sq)?.type === piece && (!from || sq === from))) {
      return `Moving that ${englishPieces[piece]} to ${to} would leave your king in check.`;
    }
    return piece ? `Your ${englishPieces[piece]} cannot legally move to ${to}.` : `No legal move matches that request for ${to}.`;
  }
  const name = piece ? PIECE_NAME[piece] : 'pieza';
  if (from) {
    const there = chess.get(from as CjsSquare);
    if (!there) return `En ${from} no hay ninguna pieza.`;
    if (there.color !== me) return `En ${from} hay una pieza de tu rival, no tuya.`;
  }
  if (piece && !piecesOf(chess, me, piece).length) return `Ya no tienes ${fem(piece) ? 'ninguna' : 'ningún'} ${name}.`;
  if (own && own.color === me) return `En ${to} ya está ${pieceWithArticle(own.type as PieceType, 'tu')}: no puedes mover ahí.`;

  // ¿Alguna pieza de ese tipo "ve" la casilla, aunque la jugada no sea legal? (clavada o jaque)
  const reachers = piece && piece !== 'p'
    ? chess.attackers(to as CjsSquare, me).filter((sq) => chess.get(sq)?.type === piece && (!from || sq === from))
    : [];
  if (chess.inCheck()) {
    return `¡Estás en jaque! Te ataca ${checkers(chess)}. Primero tienes que proteger a tu rey.`;
  }
  if (reachers.length) {
    return `${capital(pieceWithArticle(piece!, 'tu'))} de ${reachers[0]} está clavado: si se mueve, tu rey queda en jaque.`;
  }
  if (piece) {
    const mine = piecesOf(chess, me, piece);
    const which = mine.length === 1 ? `Tu ${name} está en ${mine[0].square}` : `Tus ${plural(name)} están en ${listSquares(mine)}`;
    return `${fem(piece) ? 'Ninguna' : 'Ningún'} ${name} ${fem(piece) ? 'tuya' : 'tuyo'} puede llegar a ${to}. ${which}.`;
  }
  return `No encuentro ninguna jugada tuya que llegue a ${to}.`;
}

function explainCastle(chess: Chess, side?: 'k' | 'q'): string {
  if (chess.inCheck()) return 'No puedes enrocarte estando en jaque.';
  const which = side === 'q' ? 'largo' : side === 'k' ? 'corto' : '';
  return `Ahora no puedes hacer el enroque ${which}`.trim() +
    ': tu rey o la torre ya se movieron, hay piezas en medio, o el rey pasaría por una casilla atacada.';
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
const fem = (p: PieceType) => p === 'q' || p === 'r';
const PLURAL: Record<string, string> = { peón: 'peones', rey: 'reyes', dama: 'damas', torre: 'torres', alfil: 'alfiles', caballo: 'caballos' };
const plural = (n: string) => PLURAL[n] ?? n + 's';

const SPOKEN_FILE: Record<string, string> = { a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache' };
const SPOKEN_RANK = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'];
/** "f3" → "efe tres", para leerlo en voz alta. */
export function squareToSpeech(sq: string, lang: Lang = 'es'): string {
  if (lang === 'en') return sq[0] + ' ' + englishRanks[Number(sq[1])];
  return `${SPOKEN_FILE[sq[0]]} ${SPOKEN_RANK[Number(sq[1])]}`; }

/** Frase para leer en voz alta una jugada de la posición `fen` (p. ej. "caballo a efe tres, jaque"). */
export function moveToSpeech(fen: string, uciOrMove: { from: Square; to: Square; promotion?: PieceType } | null, lang: Lang = 'es'): string {
  if (!uciOrMove) return "";
  const chess = load(fen);
  const twins = chess.moves({ verbose: true }).filter((o) => o.to === uciOrMove.to && o.from !== uciOrMove.from && o.piece === chess.get(uciOrMove.from as CjsSquare)?.type);
  let m: Move;
  try { m = chess.move({ from: uciOrMove.from, to: uciOrMove.to, promotion: uciOrMove.promotion }); } catch { return ''; }
  if (lang === 'en') {
    const hint = m.piece === 'p' ? (m.captured ? ' on ' + m.from[0] : '') : twins.length ? ' from ' + squareToSpeech(m.from, lang) : '';
    const action = m.captured ? ' takes ' + englishPieces[m.captured] + ' on ' : ' to ';
    const move = m.isKingsideCastle() ? 'castle kingside' : m.isQueensideCastle() ? 'castle queenside'
      : englishPieces[m.piece] + hint + action + squareToSpeech(m.to, lang);
    return move + (m.promotion ? ', promote to ' + englishPieces[m.promotion] : '') +
      (chess.isCheckmate() ? ', checkmate' : chess.inCheck() ? ', check' : '');
  }
  let text: string;
  if (m.flags.includes('k')) text = 'enroque corto';
  else if (m.flags.includes('q')) text = 'enroque largo';
  else {
    const who = m.piece === 'p' ? 'peón' : PIECE_NAME[m.piece as PieceType];
    // Si otra pieza igual podía ir a la misma casilla, se dice de dónde sale ("caballo de b1 a d2").
    const fromHint = m.piece === 'p' ? (m.captured ? ` de ${SPOKEN_FILE[m.from[0]]}` : '') : twins.length ? ` de ${squareToSpeech(m.from)}` : '';
    text = m.captured
      ? `${who}${fromHint} toma ${PIECE_NAME[m.captured as PieceType]} en ${squareToSpeech(m.to)}`
      : `${who}${fromHint} a ${squareToSpeech(m.to)}`;
    if (m.promotion) text += `, corona ${PIECE_NAME[m.promotion as PieceType]}`;
  }
  if (chess.isCheckmate()) text += ', jaque mate';
  else if (chess.inCheck()) text += ', jaque';
  return text;
}

/** Describe dónde están las piezas de un bando: "rey en g1; dama en d1; torres en a1 y f1; …". */
export function describePieces(fen: string, color: Color, lang: Lang = 'es'): string {
  const chess = load(fen);
  const order: PieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];
  const parts: string[] = [];
  for (const type of order) {
    const list = piecesOf(chess, color, type);
    if (!list.length) continue;
    if (lang === 'en') {
      parts.push(englishPieces[type] + (list.length > 1 ? 's' : '') + ' on ' + listSquares(list).replace(' y ', ' and '));
      continue;
    }
    const name = list.length === 1 ? PIECE_NAME[type] : plural(PIECE_NAME[type]);
    parts.push(`${name} en ${listSquares(list)}`);
  }
  return parts.join('; ');
}

/** Piezas del rival que atacan una casilla (para "¿qué ataca mi dama?" o "¿está defendido e5?"). */
export function attackersOf(fen: string, square: Square, by: Color): { square: Square; type: PieceType }[] {
  const chess = load(fen);
  return chess.attackers(square as CjsSquare, by).map((sq) => ({ square: sq, type: chess.get(sq)!.type as PieceType }));
}
