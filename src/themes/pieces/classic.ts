import type { PieceSet } from '../types';
import { svgImages } from './svg';

const plinth = '<path d="M7 40Q7 35 12 34Q22.5 32 33 34Q38 35 38 40Z"/>';
const stem = '<path d="M16 23Q17 29 11 34Q22.5 32 34 34Q28 29 29 23Z"/>' + plinth;
const collar = '<rect x="13" y="21" width="19" height="4" rx="2"/>';

export const classic: PieceSet = {
  id: 'classic', name: 'Clásico', kind: 'images',
  images: svgImages({
    k: stem + '<path d="M21 13V8H17V5H21V2H24V5H28V8H24V13Z"/>' +
      '<path d="M13 24C-1 13 13 6 22.5 15C32 6 46 13 32 24Q22.5 21 13 24ZM22.5 15V19M12 20Q22.5 17 33 20"/>',
    q: stem + '<path d="M13 23L6 10Q17 27 15 8Q22 26 22.5 5Q23 26 30 8Q28 27 39 10L32 23Z"/>' +
      [[6,10],[15,8],[22.5,5],[30,8],[39,10]].map(([x,y]) =>
        `<circle cx="${x}" cy="${y}" r="2.3"/>`).join('') + collar,
    r: stem + '<path d="M15 23C15 16 9 19 9 13V6H15V10H20V6H25V10H30V6H36V13C36 19 30 16 30 23ZM10 14H35"/>' + collar,
    b: stem + '<circle cx="22.5" cy="5" r="3"/><path d="M16 23Q8 17 22.5 7Q37 17 29 23ZM28 12L22 18"/>' + collar,
    n: '<path d="M10 35Q10 29 20 23L23 19Q18 19 12 25Q6 26 5 20L14 9L13 4L20 8L22 4Q38 10 36 35ZM16 14L18 13M9 21L10 20M25 10Q36 21 28 30"/>' + plinth,
    p: stem + '<path d="M17 22C9 9 21 5 26 9Q33 13 28 22Z"/>' + collar,
  }, 1.65),
};
