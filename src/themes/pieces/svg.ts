import type { PieceType } from '../../game';
import { PIECE_KEYS, type PieceKey } from '../types';

export function svgImages(drawings: Record<PieceType, string>, width: number) {
  const images = {} as Record<PieceKey, string>;
  for (const key of PIECE_KEYS) {
    const white = key[0] === 'w';
    const shape = drawings[key[1].toLowerCase() as PieceType];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"
      fill="${white ? '#fffaf0' : '#192430'}" stroke="${white ? '#192430' : '#cfdae1'}"
      stroke-width="${white ? width : width * 0.8}" stroke-linecap="round" stroke-linejoin="round">
      ${shape}</svg>`;
    images[key] = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }
  return images;
}
