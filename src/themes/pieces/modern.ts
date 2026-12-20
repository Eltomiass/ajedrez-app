import type { PieceSet } from '../types';
import { svgImages } from './svg';

const foot = '<path d="M11 34H34L38 40H7Z"/>';

export const modern = {
  id: 'modern', name: 'Moderno', kind: 'images',
  images: svgImages({
    k: '<path d="M22.5 3V15M17 8H28M14 34L7 19L13 13L22.5 17L32 13L38 19L31 34ZM15 28H30M22.5 17V23"/>' + foot,
    q: '<path d="M12 34L5 10L16 19L22.5 5L29 19L40 10L33 34ZM14 28H31M22.5 20V23"/>' + foot,
    r: '<path d="M13 34L15 20L9 16V7H15V12H20V7H25V12H30V7H36V16L30 20L32 34ZM15 20H30M22.5 25V29"/>' + foot,
    b: '<path d="M12 34L18 26L12 18L22.5 4L33 18L27 26L33 34ZM18 26H27M28 12L22 19"/>' + foot,
    n: '<path d="M11 34L22 22L11 26L6 21L16 10L15 4L28 9L36 21V34ZM17 16L19 15M27 17L30 24L25 30"/>' + foot,
    p: '<path d="M13 34L19 21H26L32 34Z"/><circle cx="22.5" cy="15" r="8"/>' + foot,
  }, 2.1),
} satisfies PieceSet;
