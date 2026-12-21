import type { Appearance, BoardColors, BoardTheme } from './types';

/** Temas de tablero incluidos. El primero es el predeterminado. */
export const BOARD_THEMES: readonly BoardTheme[] = [
  {
    id: 'verde-mar',
    name: 'Verde mar',
    colors: { lightSquare: '#f4e8cd', darkSquare: '#659088', highlight: '#ffdc5399', legalDot: '#10383488', check: '#ef6960' },
  },
  {
    id: 'madera',
    name: 'Madera',
    colors: { lightSquare: '#f0d9b5', darkSquare: '#b58863', highlight: '#cdd26a99', legalDot: '#3a220e66', check: '#e0533f' },
  },
  {
    id: 'azul',
    name: 'Azul hielo',
    colors: { lightSquare: '#dee3e6', darkSquare: '#8ca2ad', highlight: '#9bc70099', legalDot: '#1b2a3577', check: '#e2574c' },
  },
  {
    id: 'torneo',
    name: 'Torneo',
    colors: { lightSquare: '#eeeed2', darkSquare: '#769656', highlight: '#f6f66999', legalDot: '#1a2e0f66', check: '#e05a4a' },
  },
  {
    id: 'morado',
    name: 'Lavanda',
    colors: { lightSquare: '#efe6f7', darkSquare: '#8f75b5', highlight: '#ffd36e99', legalDot: '#2a1a4577', check: '#ef5a6f' },
  },
  {
    id: 'noche',
    name: 'Noche',
    colors: { lightSquare: '#7d8796', darkSquare: '#3e4756', highlight: '#4fb3ff80', legalDot: '#0b111a99', check: '#d9463b' },
  },
  {
    id: 'alto-contraste',
    name: 'Alto contraste',
    colors: { lightSquare: '#ffffff', darkSquare: '#4a4a4a', highlight: '#ffd000aa', legalDot: '#0077ffaa', check: '#ff2d2d' },
  },
];

export const DEFAULT_APPEARANCE: Appearance = {
  appBackground: 'default',
  boardThemeId: BOARD_THEMES[0].id,
  pieceSetId: 'glyph',
  showCoordinates: true,
  sounds: true,
  vibration: true,
  blunderAlerts: true,
  chatter: true,
};

/** Colores efectivos según lo elegido (tema incluido o colores propios). */
export function resolveBoardColors(appearance: Appearance): BoardColors {
  if (appearance.boardThemeId === 'custom' && appearance.customColors) return appearance.customColors;
  return (BOARD_THEMES.find((t) => t.id === appearance.boardThemeId) ?? BOARD_THEMES[0]).colors;
}

/** Nombre de la variable CSS de cada color (las usa src/board/board.css). */
export const CSS_VARS: Record<keyof BoardColors, string> = {
  lightSquare: '--light-square',
  darkSquare: '--dark-square',
  highlight: '--highlight',
  legalDot: '--legal-dot',
  check: '--check',
};

/** Aplica los colores como variables CSS en `target` (por defecto, todo el documento). */
export function applyBoardColors(colors: BoardColors, target: HTMLElement = document.documentElement): void {
  for (const [key, cssVar] of Object.entries(CSS_VARS) as [keyof BoardColors, string][]) {
    target.style.setProperty(cssVar, colors[key]);
  }
}

/** ¿Es un color CSS hexadecimal válido (#rgb, #rrggbb o #rrggbbaa)? */
export function isHexColor(value: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);
}
