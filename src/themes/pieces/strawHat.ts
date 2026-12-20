import type { PieceSet } from '../types';
import { modern } from './modern';

function king(white: boolean) {
  const base = white ? '#fffaf0' : '#192430';
  const outline = white ? '#192430' : '#cfdae1';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"
    stroke="${outline}" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round">
    <g fill="${base}">
      <path d="M15 34H30L34 40H11Z"/>
      <path d="M7 43.5Q7 39 12 39H33Q38 39 38 43.5Z"/>
    </g>
    <rect fill="#ffce32" x="14" y="32.5" width="17" height="4" rx="1.5"/>
    <g fill="#e52d34">
      <path d="M14 34Q9 25 18 24H27Q36 25 31 34Z"/>
      <path fill="white" d="M17 25H28L24 33H21Z"/>
      <path d="M21 31L13 26L16 23L19 25ZM24 31L32 26L29 23L26 25Z"/>
      <path d="M31 27Q37 34 30 34L18 31L19 28L29 30"/>
      <ellipse fill="white" cx="17.5" cy="29" rx="2.6" ry="2"/>
      <path d="M14 27Q8 34 15 34L27 31L26 28L16 30"/>
      <ellipse fill="white" cx="27.5" cy="29" rx="2.6" ry="2"/>
    </g>
    <ellipse fill="white" cx="22.5" cy="19" rx="10.7" ry="8.2"/>
    <path fill="#101116" d="M10 15L8 23L12 21L13 25L16 19L19 22L20 18L24 21L26 18L30 22L30 19L33 25L34 21L37 23L35 15Z"/>
    <g fill="#ffce32">
      <path d="M21 9L21.3 5.7L18 6.2V3.1L21.3 3.5L20.8 1H24.2L23.7 3.5L27 3.1V6.2L23.7 5.7L24 9Z"/>
      <path d="M10 16C12 13 11 7 22.5 7S33 13 35 16Z"/>
      <path fill="#e52d34" d="M11.5 11.7Q22.5 10 33.5 11.7L35 16H10Z"/>
      <path d="M2 16Q22.5 12.5 43 16C44 20 1 20 2 16Z"/>
    </g>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

export const strawHat = {
  id: 'straw-hat', name: 'Sombrero de paja', kind: 'images',
  images: { ...modern.images, wK: king(true), bK: king(false) },
} satisfies PieceSet;
