import type { PieceSet } from '../types';

/**
 * Juego «Sombrero de paja»: fan-art propio y sencillo de la tripulación de Luffy (uso personal).
 * Rey = Luffy · Dama = Nami · Torres = Usopp · Alfiles = Zoro · Caballos = Sanji · Peones = Chopper.
 * Blancas y negras se distinguen por la peana (clara u oscura) y el color del contorno.
 */

const SKIN = '#ffe0c2';

interface Colors { base: string; outline: string }

function colors(white: boolean): Colors {
  return white ? { base: '#fffaf0', outline: '#192430' } : { base: '#192430', outline: '#cfdae1' };
}

function svg(white: boolean, body: (c: Colors) => string, scale = 1): string {
  const c = colors(white);
  // Escala desde el centro de la base, para que las piezas pequeñas (peón) sigan apoyadas abajo.
  const t = scale === 1 ? '' : ` transform="translate(${(22.5 * (1 - scale)).toFixed(2)} ${(45 * (1 - scale)).toFixed(2)}) scale(${scale})"`;
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"
    stroke="${c.outline}" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"><g${t}>${body(c)}</g></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(markup);
}

/** Peana del rey (y de las demás piezas grandes). */
const pedestal = (c: Colors) => `<g fill="${c.base}">
  <path d="M15 34H30L34 40H11Z"/>
  <path d="M7 43.5Q7 39 12 39H33Q38 39 38 43.5Z"/>
</g>`;

/** Torso con chaqueta del color dado. */
const torso = (fill: string) => `<path fill="${fill}" d="M13 36Q11 26 22.5 25Q34 26 32 36Z"/>`;

// ---------- Rey: Luffy ----------
const luffy = (c: Colors) => `${pedestal(c)}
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
  </g>`;

// ---------- Dama: Nami (pelo naranja largo y corona) ----------
const nami = (c: Colors) => `${pedestal(c)}
  <path fill="#fb923c" d="M12.5 33Q10.5 15 15 10Q22.5 4.5 30 10Q34.5 15 32.5 33Q28.5 29 27.5 23H17.5Q16.5 29 12.5 33Z"/>
  ${torso('#38bdf8')}
  <path fill="none" stroke="white" stroke-width="1.3" d="M15 30.5Q22.5 29 30 30.5M14.3 33.5Q22.5 32 30.7 33.5"/>
  <ellipse fill="${SKIN}" cx="22.5" cy="17.5" rx="6.8" ry="7.2"/>
  <path fill="#fb923c" d="M15.3 16Q15.5 9.3 22.5 9.3Q29.5 9.3 29.7 16Q26.5 12.4 22.5 13.6Q18.5 12.4 15.3 16Z"/>
  <g stroke="none" fill="#7c2d12">
    <ellipse cx="20" cy="18" rx="1" ry="1.35"/>
    <ellipse cx="25" cy="18" rx="1" ry="1.35"/>
  </g>
  <path fill="none" d="M21 21.6Q22.5 22.7 24 21.6"/>
  <path fill="#ffce32" d="M16.5 9.6L17.3 4.3L19.9 7.4L22.5 2.6L25.1 7.4L27.7 4.3L28.5 9.6Q22.5 8.4 16.5 9.6Z"/>`;

// ---------- Torre: Usopp (sobre una torre con almenas) ----------
const usopp = (c: Colors) => `<g fill="${c.base}">
    <path d="M8 43.5Q8 39.5 12 39.5H33Q37 39.5 37 43.5Z"/>
    <path d="M11.5 39.5V30.5H15V32.8H18.8V30.5H22.5V32.8H26.2V30.5H30V32.8H33.5V39.5Z"/>
  </g>
  <path fill="#a16207" d="M14.5 30.5Q13.5 23.5 22.5 23Q31.5 23.5 30.5 30.5Z"/>
  <path fill="none" stroke-width="1" d="M18.5 23.6V30.5M26.5 23.6V30.5"/>
  <g fill="#111">
    <circle cx="15" cy="12" r="3.4"/><circle cx="18.5" cy="8.3" r="3.5"/><circle cx="23" cy="7" r="3.5"/>
    <circle cx="27.5" cy="8.4" r="3.4"/><circle cx="30.3" cy="12.2" r="3.2"/><circle cx="14.8" cy="16" r="2.6"/>
    <circle cx="30.5" cy="16" r="2.6"/>
  </g>
  <ellipse fill="#c68642" cx="22.5" cy="16.2" rx="6.8" ry="6.8"/>
  <path fill="none" stroke="#78350f" stroke-width="1.6" d="M15.5 11.6Q22.5 9.6 29.5 11.6"/>
  <g fill="#fbbf24"><circle cx="19.6" cy="11" r="2.1"/><circle cx="25.4" cy="11" r="2.1"/></g>
  <g stroke="none" fill="#111"><circle cx="19.8" cy="16.4" r="0.95"/><circle cx="25" cy="16.2" r="0.95"/></g>
  <path fill="#c68642" d="M22 17.6L34 19L22.4 20Z"/>
  <path fill="none" d="M19.3 21.4Q20.9 22.6 22.4 21.8"/>`;

// ---------- Alfil: Zoro (pelo verde, bandana en punta como mitra, tres katanas) ----------
const zoro = (c: Colors) => `${pedestal(c)}
  <path fill="white" d="M29.6 34L33.8 24.2L35.1 24.8L30.9 34.6Z"/>
  <path fill="#111" d="M31.4 34.6L36.2 25.6L37.4 26.3L32.6 35.2Z"/>
  <path fill="#991b1b" d="M28 33.6L31.2 23.4L32.6 23.8L29.4 34Z"/>
  ${torso('#15803d')}
  <path fill="white" d="M19 25.6H26L22.5 30.5Z"/>
  <ellipse fill="${SKIN}" cx="22.5" cy="18.3" rx="7.3" ry="7.3"/>
  <path fill="#22c55e" d="M15.2 18.6Q14.6 13.5 16 12.4H29Q30.4 13.5 29.8 18.6L28.4 15.8L26.4 17.2L24.5 15.2L22.5 16.7L20.5 15.2L18.6 17.2L16.6 15.8Z"/>
  <path fill="#1f2937" d="M14.6 14.2Q14.4 4.4 22.5 2.4Q30.6 4.4 30.4 14.2Q22.5 11.6 14.6 14.2Z"/>
  <path fill="#1f2937" d="M30 11.8L35 14.2L33.4 9.8Z"/>
  <path fill="none" stroke="#111" stroke-width="1.25" d="M18.4 19.6L21 19.9M24 19.9L26.6 19.6"/>
  <path fill="none" stroke="#9f1239" stroke-width="0.8" d="M19.7 16.8V22.2"/>
  <g stroke="none" fill="#ffce32"><circle cx="30.3" cy="19.4" r="0.65"/><circle cx="30.4" cy="20.9" r="0.65"/><circle cx="30.4" cy="22.4" r="0.65"/></g>
  <path fill="none" d="M21.4 23H23.6"/>`;

// ---------- Caballo: Sanji (rubio, ceja en espiral, traje negro, cigarro) ----------
const sanji = (c: Colors) => `${pedestal(c)}
  ${torso('#1f2937')}
  <path fill="#e5e7eb" d="M19.2 25.6H25.8L22.5 31Z"/>
  <path fill="#111" d="M22 26.6H23L23.6 30.8L22.5 32.4L21.4 30.8Z"/>
  <ellipse fill="${SKIN}" cx="22.5" cy="17.5" rx="7.4" ry="7.8"/>
  <path fill="#facc15" d="M14.6 18.5Q13.6 8.4 22.5 8.2Q31.4 8.4 30.5 15.4Q27.2 12.6 24.2 13.4Q22.4 18 15.8 22.2Z"/>
  <circle stroke="none" fill="#111" cx="26" cy="17.6" r="1.05"/>
  <path fill="none" stroke="#a16207" stroke-width="0.9" d="M24 14.7Q26.4 13.3 28 14.8Q28.4 16 27.3 15.7"/>
  <path fill="none" d="M21.6 21.9Q22.8 22.5 23.8 21.9"/>
  <path fill="white" d="M24.4 21.6L30.6 20.4L30.8 21.5L24.6 22.7Z"/>
  <circle stroke="none" fill="#f97316" cx="31" cy="20.95" r="0.7"/>
  <path fill="none" stroke="#9ca3af" stroke-width="0.8" d="M32.2 19.2Q33.7 17.2 32.2 15.6Q30.9 14 32.4 12.4"/>`;

// ---------- Peón: Chopper (sombrero de copa rosa con la X, nariz azul, cuernos) ----------
const chopper = (c: Colors) => `${pedestal(c)}
  <path fill="#7c4a24" d="M14 36Q12.5 27 22.5 26.5Q32.5 27 31 36Z"/>
  <path fill="#e11d48" d="M14.3 33.2H30.7L31 36H14Z"/>
  <ellipse fill="#a0673a" cx="22.5" cy="20" rx="8.6" ry="7.4"/>
  <ellipse fill="#e7b98a" cx="22.5" cy="22" rx="5.6" ry="4.6"/>
  <g stroke="none" fill="#111"><circle cx="19.4" cy="19.6" r="1.2"/><circle cx="25.6" cy="19.6" r="1.2"/></g>
  <ellipse fill="#3b82f6" cx="22.5" cy="22.2" rx="1.8" ry="1.25"/>
  <path fill="none" d="M21 24.6Q22.5 25.6 24 24.6"/>
  <path fill="none" stroke="#7c4a24" stroke-width="1.8" d="M14.6 12.6L10.2 7.6M12.3 10L9 11.2M12.8 7.9L12.6 4.8M30.4 12.6L34.8 7.6M32.7 10L36 11.2M32.2 7.9L32.4 4.8"/>
  <path fill="#f472b6" d="M16.2 13.6Q15.6 5.2 22.5 4.8Q29.4 5.2 28.8 13.6Z"/>
  <path fill="#f472b6" d="M12 14.2Q22.5 10.8 33 14.2Q33.2 16.6 22.5 16.6Q11.8 16.6 12 14.2Z"/>
  <path fill="none" stroke="white" stroke-width="1.7" d="M20.4 7.4L24.6 11.6M24.6 7.4L20.4 11.6"/>`;

export const strawHat = {
  id: 'straw-hat', name: 'Sombrero de paja', kind: 'images',
  images: {
    wK: svg(true, luffy), bK: svg(false, luffy),
    wQ: svg(true, nami), bQ: svg(false, nami),
    wR: svg(true, usopp, 0.95), bR: svg(false, usopp, 0.95),
    wB: svg(true, zoro, 0.95), bB: svg(false, zoro, 0.95),
    wN: svg(true, sanji, 0.93), bN: svg(false, sanji, 0.93),
    wP: svg(true, chopper, 0.82), bP: svg(false, chopper, 0.82),
  },
} satisfies PieceSet;
