import { Chess, type Move } from 'chess.js';
import type {
  Color,
  GameResult,
  GameSnapshot,
  GameStatus,
  MoveInput,
  Piece,
  PlayedMove,
  PromotionPiece,
  Square,
} from './types';

export const STANDARD_START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Cabeceras PGN opcionales al exportar. */
export interface PgnHeaders {
  white?: string;
  black?: string;
  event?: string;
  date?: Date;
  /** Resultado guardado (p. ej. por tiempo o abandono, que el tablero no puede deducir). */
  result?: GameResult;
}

/**
 * Envoltura de chess.js con una API pensada para nuestra app.
 *
 * - Es la ÚNICA puerta a chess.js en todo el proyecto.
 * - No lanza excepciones por jugadas ilegales: `play` devuelve `null`.
 * - `snapshot()` da una foto inmutable para que React la dibuje.
 */
export class ChessGame {
  private chess: Chess;
  private readonly startFen: string;

  constructor(startFen: string = STANDARD_START_FEN) {
    this.chess = new Chess(startFen);
    this.startFen = this.chess.fen();
  }

  // ---------- Construcción desde datos guardados ----------

  /**
   * Reconstruye una partida a partir de la lista de jugadas UCI (formato de guardado).
   * Solo exige que cada jugada sea legal: NO aplica la política de fin automático de `play()`,
   * porque una partida real (p. ej. de chess.com) puede seguir tras tablas reclamables
   * (triple repetición, 50 movimientos).
   */
  static fromUciMoves(uciMoves: readonly string[], startFen: string = STANDARD_START_FEN): ChessGame {
    const game = new ChessGame(startFen);
    for (const uci of uciMoves) {
      const parsed = parseUci(uci);
      if (!parsed || !game.applyLegalMove(parsed)) {
        throw new Error(`Jugada inválida al reconstruir la partida: ${uci}`);
      }
    }
    return game;
  }

  /** Lee una partida en PGN. Lanza un Error con mensaje en español si el PGN no es válido. */
  static fromPgn(pgn: string): ChessGame {
    return ChessGame.readPgn(pgn).game;
  }

  /**
   * Lee una partida en PGN y devuelve también sus cabeceras (White, Black, Result, Date…).
   * Lanza un Error con mensaje en español si el PGN no es válido.
   */
  static readPgn(pgn: string): { game: ChessGame; headers: Record<string, string> } {
    const reader = new Chess();
    try {
      reader.loadPgn(pgn);
    } catch (err) {
      throw new Error(`No se pudo leer el PGN: ${(err as Error).message}`);
    }
    const headers = { ...reader.getHeaders() } as Record<string, string>;
    const startFen = headers.SetUp === '1' && headers.FEN ? headers.FEN : STANDARD_START_FEN;
    const uciMoves = reader.history({ verbose: true }).map(toUci);
    return { game: ChessGame.fromUciMoves(uciMoves, startFen), headers };
  }

  // ---------- Consultas ----------

  get turn(): Color {
    return this.chess.turn();
  }

  get fen(): string {
    return this.chess.fen();
  }

  get initialFen(): string {
    return this.startFen;
  }

  /** Casillas a las que puede ir la pieza de `from` (vacío si no hay pieza propia). */
  legalTargets(from: Square): Square[] {
    const moves = this.chess.moves({ square: from as never, verbose: true });
    return [...new Set(moves.map((m) => m.to))];
  }

  /** ¿Esta jugada es una coronación? (para que la UI pregunte qué pieza elegir). */
  isPromotion(from: Square, to: Square): boolean {
    return this.chess
      .moves({ square: from as never, verbose: true })
      .some((m) => m.to === to && m.promotion !== undefined);
  }

  isLegal(move: MoveInput): boolean {
    return this.chess
      .moves({ square: move.from as never, verbose: true })
      .some((m) => m.to === move.to && (!m.promotion || m.promotion === (move.promotion ?? 'q')));
  }

  pieceAt(square: Square): Piece | null {
    const p = this.chess.get(square as never);
    return p ? { color: p.color, type: p.type } : null;
  }

  /** Jugadas hechas, en UCI (formato compacto para guardar). */
  uciMoves(): string[] {
    return this.chess.history({ verbose: true }).map(toUci);
  }

  status(): GameStatus {
    const c = this.chess;
    if (c.isCheckmate()) return { kind: 'checkmate', winner: c.turn() === 'w' ? 'b' : 'w' };
    if (c.isStalemate()) return { kind: 'draw', reason: 'stalemate' };
    if (c.isInsufficientMaterial()) return { kind: 'draw', reason: 'insufficient-material' };
    if (c.isThreefoldRepetition()) return { kind: 'draw', reason: 'threefold' };
    if (c.isDrawByFiftyMoves()) return { kind: 'draw', reason: 'fifty-moves' };
    return { kind: 'playing' };
  }

  result(): GameResult {
    const s = this.status();
    if (s.kind === 'checkmate') return s.winner === 'w' ? '1-0' : '0-1';
    if (s.kind === 'draw') return '1/2-1/2';
    return '*';
  }

  isOver(): boolean {
    return this.status().kind !== 'playing';
  }

  // ---------- Acciones ----------

  /**
   * Hace una jugada. Devuelve la jugada hecha, o `null` si es ilegal o la partida terminó.
   * Si es coronación y no se indica pieza, corona a dama.
   */
  play(input: MoveInput): PlayedMove | null {
    if (this.isOver()) return null;
    return this.applyLegalMove(input);
  }

  /** Deshace la última jugada. Devuelve la jugada deshecha o null si no había. */
  undo(): PlayedMove | null {
    const move = this.chess.undo();
    return move ? toPlayedMove(move) : null;
  }

  /** Aplica una jugada si es legal, sin mirar si la partida ya terminó. */
  private applyLegalMove(input: MoveInput): PlayedMove | null {
    try {
      const move = this.chess.move({ from: input.from, to: input.to, promotion: input.promotion ?? 'q' });
      return toPlayedMove(move);
    } catch {
      return null;
    }
  }

  // ---------- Exportar ----------

  toPgn(headers: PgnHeaders = {}): string {
    const pgnGame = new Chess(this.startFen);
    if (this.startFen !== STANDARD_START_FEN) {
      pgnGame.setHeader('SetUp', '1');
      pgnGame.setHeader('FEN', this.startFen);
    }
    pgnGame.setHeader('Event', headers.event ?? 'Partida local');
    pgnGame.setHeader('Date', formatPgnDate(headers.date ?? new Date()));
    pgnGame.setHeader('White', headers.white ?? 'Blancas');
    pgnGame.setHeader('Black', headers.black ?? 'Negras');
    for (const m of this.chess.history({ verbose: true })) {
      pgnGame.move({ from: m.from, to: m.to, promotion: m.promotion });
    }
    const boardResult = this.result();
    pgnGame.setHeader('Result', boardResult === '*' && headers.result ? headers.result : boardResult);
    return pgnGame.pgn();
  }

  /** Foto inmutable del estado actual (para React). */
  snapshot(): GameSnapshot {
    const c = this.chess;
    const verbose = c.history({ verbose: true });
    const history = verbose.map((m) => toPlayedMove(m));
    const inCheck = c.inCheck();
    return {
      fen: c.fen(),
      turn: c.turn(),
      board: c.board().map((row) => row.map((sq) => (sq ? { color: sq.color, type: sq.type } : null))),
      history,
      lastMove: history.at(-1) ?? null,
      inCheck,
      checkSquare: inCheck ? findKing(c, c.turn()) : null,
      status: this.status(),
      result: this.result(),
    };
  }
}

// ---------- Utilidades internas ----------

function toUci(m: Move): string {
  return m.from + m.to + (m.promotion ?? '');
}

/** "e7e8q" → { from: 'e7', to: 'e8', promotion: 'q' }. Devuelve null si el formato no es válido. */
export function parseUci(uci: string): MoveInput | null {
  const match = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(uci);
  if (!match) return null;
  return { from: match[1], to: match[2], promotion: match[3] as PromotionPiece | undefined };
}

/** Convierte la jugada de chess.js a nuestro tipo. El número de jugada sale del FEN previo. */
function toPlayedMove(m: Move): PlayedMove {
  return {
    from: m.from,
    to: m.to,
    san: m.san,
    uci: toUci(m),
    color: m.color,
    piece: m.piece,
    captured: m.captured,
    promotion: m.promotion as PromotionPiece | undefined,
    moveNumber: moveNumberFromFen(m.before),
    fenAfter: m.after,
  };
}

function moveNumberFromFen(fenBefore: string): number {
  const n = Number(fenBefore.split(' ')[5]);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function findKing(c: Chess, color: Color): Square | null {
  const files = 'abcdefgh';
  const board = c.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (p && p.type === 'k' && p.color === color) return `${files[f]}${8 - r}`;
    }
  }
  return null;
}

function formatPgnDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}
