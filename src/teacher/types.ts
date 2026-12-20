import type { Color } from '../game';

/** Las 5 categorías que ve el usuario. */
export type MoveClass = 'genial' | 'buena' | 'imprecision' | 'error' | 'grave';

export const MOVE_CLASS_LABEL: Record<MoveClass, string> = {
  genial: 'Genial',
  buena: 'Buena',
  imprecision: 'Imprecisión',
  error: 'Error',
  grave: 'Error grave',
};

/** Símbolos de ajedrez clásicos para cada categoría. */
export const MOVE_CLASS_SYMBOL: Record<MoveClass, string> = {
  genial: '!!',
  buena: '',
  imprecision: '?!',
  error: '?',
  grave: '??',
};

/**
 * Motivo del error (o del acierto). Sirve para las explicaciones, para agrupar
 * estadísticas ("tus errores más frecuentes") y para filtrar ejercicios.
 */
export type Motif =
  | 'permite-mate'
  | 'mate-no-visto'
  | 'horquilla-sufrida'
  | 'pieza-colgada'
  | 'pieza-descuidada'
  | 'pieza-no-salvada'
  | 'pierde-material'
  | 'horquilla-no-vista'
  | 'captura-gratis'
  | 'tactica-no-vista'
  | 'rey-descuidado'
  | 'coronacion-no-vista'
  | 'permite-coronar'
  | 'dama-temprano'
  | 'posicional'
  | 'sacrificio'
  | 'unica-jugada';

export const MOTIF_LABEL: Record<Motif, string> = {
  'permite-mate': 'Permitiste un jaque mate',
  'mate-no-visto': 'Mate no visto',
  'horquilla-sufrida': 'Horquilla del rival',
  'pieza-colgada': 'Pieza movida a una casilla atacada',
  'pieza-descuidada': 'Pieza dejada sin defensa',
  'pieza-no-salvada': 'Pieza atacada que no salvaste',
  'pierde-material': 'Pérdida de material',
  'horquilla-no-vista': 'Horquilla no vista',
  'captura-gratis': 'Pieza gratis no capturada',
  'tactica-no-vista': 'Táctica no vista',
  'rey-descuidado': 'Rey descuidado',
  'coronacion-no-vista': 'Coronación no vista',
  'permite-coronar': 'Permitiste una coronación',
  'dama-temprano': 'Dama sacada muy pronto',
  'posicional': 'Jugada imprecisa (posición)',
  'sacrificio': 'Sacrificio correcto',
  'unica-jugada': 'Única jugada buena',
};

/** Revisión de una jugada de la partida. */
export interface MoveReview {
  /** Número de media jugada (1 = primera jugada de blancas). */
  ply: number;
  /** Número de jugada como en la planilla (1, 1, 2, 2…). */
  moveNumber: number;
  color: Color;
  uci: string;
  san: string;
  fenBefore: string;
  fenAfter: string;
  /** Probabilidad de ganar (0–100) de quien movió: antes (con la mejor jugada) y después. */
  winBefore: number;
  winAfter: number;
  /** Puntos de probabilidad perdidos con esta jugada (0 si fue la mejor). */
  loss: number;
  classification: MoveClass;
  bestMove: string | null;
  bestSan: string | null;
  /** Variante recomendada en SAN (unas pocas jugadas). */
  bestLineSan: string[];
  /** Mejor respuesta del rival tras la jugada hecha, en SAN. */
  replyLineSan: string[];
  motif?: Motif;
  /** Explicación en lenguaje de principiante. Vacía para jugadas buenas normales. */
  explanation: string;
}

export interface GameReview {
  moves: MoveReview[];
  /** Precisión (0–100) de cada bando, estilo Lichess. */
  accuracy: { w: number; b: number };
}
