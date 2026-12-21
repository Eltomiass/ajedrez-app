import type { Color, PieceType } from '../game';

/** Colores del tablero. Cada campo se vuelve una variable CSS (ver applyBoardTheme). */
export interface BoardColors {
  lightSquare: string;
  darkSquare: string;
  /** Resaltado de la última jugada (admite transparencia, p. ej. "#ffdc5399"). */
  highlight: string;
  /** Puntos/anillos de destinos legales. */
  legalDot: string;
  /** Casilla del rey en jaque. */
  check: string;
}

export interface BoardTheme {
  id: string;
  name: string;
  colors: BoardColors;
}

/** Clave de una pieza: color + tipo en mayúscula, p. ej. "wK", "bP". */
export type PieceKey = `${Color}${Uppercase<PieceType>}`;

export const PIECE_KEYS: readonly PieceKey[] = [
  'wK', 'wQ', 'wR', 'wB', 'wN', 'wP',
  'bK', 'bQ', 'bR', 'bB', 'bN', 'bP',
];

/**
 * Juego de piezas.
 * - 'glyph': símbolos Unicode (el provisional de la fase 1).
 * - 'images': una imagen por pieza. `images[key]` es una URL de datos
 *   ("data:image/svg+xml;base64,…" o "data:image/png;base64,…") o una ruta a un archivo.
 *   SIEMPRE se dibuja con <img>, nunca insertando el SVG en la página (seguridad).
 */
export type PieceSet =
  | { id: string; name: string; kind: 'glyph' }
  | { id: string; name: string; kind: 'images'; images: Record<PieceKey, string>; custom?: boolean };

/** Lo que el usuario eligió. Se guarda en settings con la clave 'appearance'. */
export interface Appearance {
  appBackground?: 'default' | 'oled';
  boardThemeId: string;
  pieceSetId: string;
  /** Colores propios: si existe y boardThemeId === 'custom', se usan estos. */
  customColors?: BoardColors;
  /** Mostrar coordenadas en el borde del tablero. */
  showCoordinates: boolean;
  sounds: boolean;
  vibration: boolean;
  blunderAlerts: boolean;
  chatter: boolean;
}

export function pieceKey(color: Color, type: PieceType): PieceKey {
  return `${color}${type.toUpperCase()}` as PieceKey;
}
