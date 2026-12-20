import { modern } from './pieces/modern';
import { classic } from './pieces/classic';
import { strawHat } from './pieces/strawHat';
import type { PieceSet } from './types';

/**
 * Juegos de piezas incluidos en la app. El primero es el predeterminado.
 * Para agregar uno con imágenes: crear un archivo en src/themes/pieces/ que exporte un
 * PieceSet { kind: 'images', images: { wK: 'data:image/svg+xml,…', … } } y sumarlo aquí.
 */
export const BUILTIN_PIECE_SETS: readonly PieceSet[] = [
  { id: 'glyph', name: 'Símbolos', kind: 'glyph' },
  modern,
  classic,
  strawHat,
];
