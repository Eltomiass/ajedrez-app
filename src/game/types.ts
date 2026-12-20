// Tipos públicos del módulo de partida. La UI solo debe depender de estos tipos,
// nunca de chess.js directamente (así podemos cambiar la biblioteca sin tocar la UI).

export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

/** Casilla en notación algebraica: 'a1' … 'h8'. */
export type Square = string;

export interface Piece {
  color: Color;
  type: PieceType;
}

/** Una jugada que se quiere hacer (lo que manda la UI). */
export interface MoveInput {
  from: Square;
  to: Square;
  promotion?: PromotionPiece;
}

/** Una jugada ya hecha, con toda la información útil para mostrarla. */
export interface PlayedMove {
  from: Square;
  to: Square;
  /** Notación algebraica estándar, p. ej. "Nf3", "exd5", "O-O", "e8=Q+". */
  san: string;
  /** Notación UCI, p. ej. "e2e4", "e7e8q". La usa el motor y el guardado. */
  uci: string;
  color: Color;
  piece: PieceType;
  captured?: PieceType;
  promotion?: PromotionPiece;
  /** Número de jugada (1, 2, 3…) como se escribe en la planilla. */
  moveNumber: number;
  /** Posición (FEN) después de esta jugada. */
  fenAfter: string;
}

export type DrawReason = 'stalemate' | 'threefold' | 'fifty-moves' | 'insufficient-material';

export type GameStatus =
  | { kind: 'playing' }
  | { kind: 'checkmate'; winner: Color }
  | { kind: 'draw'; reason: DrawReason };

/** Resultado en formato PGN. */
export type GameResult = '1-0' | '0-1' | '1/2-1/2' | '*';

/**
 * Foto inmutable del estado de la partida. La UI dibuja a partir de esto.
 * Cada jugada/deshacer produce una foto nueva (ideal para el estado de React).
 */
export interface GameSnapshot {
  fen: string;
  turn: Color;
  /** board[0] es la fila 8 y board[7] la fila 1; board[r][0] es la columna "a". */
  board: (Piece | null)[][];
  history: PlayedMove[];
  lastMove: PlayedMove | null;
  inCheck: boolean;
  /** Casilla del rey en jaque (para resaltarla), o null. */
  checkSquare: Square | null;
  status: GameStatus;
  result: GameResult;
}
