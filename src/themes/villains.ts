// Fichas (retratos) de los villanos de One Piece que dan nombre a cada nivel de Stockfish.
// Cada ficha es un SVG redondo de 100×100 con el busto del personaje y sus rasgos clave.

const url = (svg: string) => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
const INK = '#1b1b1f';
const SKIN = '#f6d2b0';

function portrait(bg: string, ring: string, body: string): string {
  return url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><clipPath id="c"><circle cx="50" cy="50" r="46"/></clipPath></defs>
<circle cx="50" cy="50" r="49" fill="${ring}"/>
<g clip-path="url(#c)"><rect width="100" height="100" fill="${bg}"/>${body}</g>
<circle cx="50" cy="50" r="46" fill="none" stroke="${INK}" stroke-width="2"/>
</svg>`);
}

/** Hombros/torso con el color de la ropa. */
const shoulders = (fill: string) =>
  `<path d="M12 104 Q14 76 34 72 L66 72 Q86 76 88 104 Z" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;
const neck = (skin = SKIN) => `<rect x="43" y="62" width="14" height="13" fill="${skin}" stroke="${INK}" stroke-width="2"/>`;
const head = (skin = SKIN, rx = 17, ry = 19, cy = 46) =>
  `<ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}" stroke="${INK}" stroke-width="2"/>`;
const eyes = (y = 46, gap = 7) =>
  `<circle cx="${50 - gap}" cy="${y}" r="2" fill="${INK}"/><circle cx="${50 + gap}" cy="${y}" r="2" fill="${INK}"/>`;

const alvida = portrait('#fbd5c4', '#c2410c',
  shoulders('#f8fafc') +
  `<path d="M42 72 L50 84 L58 72" fill="#e11d48" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M28 70 Q22 50 30 32 Q40 18 52 20 Q68 20 74 36 Q80 54 72 72 Q70 58 66 52 L34 52 Q30 60 28 70 Z" fill="${INK}"/>` +
  neck() + head() +
  `<path d="M32 40 Q36 24 52 24 Q66 26 68 40 Q60 30 50 32 Q40 30 32 40 Z" fill="${INK}"/>` +
  eyes(46) +
  `<path d="M40 44 l5 -2 M60 44 l-5 -2" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M44 56 Q50 60 56 56 Q50 54 44 56 Z" fill="#e11d48" stroke="#9f1239" stroke-width="1.5"/>`);

const buggy = portrait('#dbeafe', '#1d4ed8',
  shoulders('#dc2626') +
  `<path d="M38 72 L50 80 L62 72" fill="#fbbf24" stroke="${INK}" stroke-width="2"/>` +
  neck('#f8fafc') + head('#f8fafc') +
  `<path d="M30 42 Q20 52 22 66 Q30 58 34 48 Z M70 42 Q80 52 78 66 Q70 58 66 48 Z" fill="#2563eb" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M22 32 Q50 2 78 32 Q50 24 22 32 Z" fill="#1e3a8a" stroke="${INK}" stroke-width="2"/>` +
  `<circle cx="50" cy="22" r="4" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` +
  `<path d="M38 44 q5 -6 10 0 M52 44 q5 -6 10 0" fill="none" stroke="#2563eb" stroke-width="2.5"/>` +
  eyes(46) +
  `<circle cx="50" cy="52" r="6" fill="#ef4444" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M38 59 Q50 67 62 59" fill="none" stroke="#dc2626" stroke-width="3"/>`);

const arlong = portrait('#ccfbf1', '#0f766e',
  shoulders('#16a34a') +
  `<circle cx="34" cy="86" r="4" fill="#facc15"/><circle cx="62" cy="92" r="4" fill="#facc15"/>` +
  neck('#7fa7c9') + head('#7fa7c9', 17, 19) +
  `<path d="M33 36 L36 22 L41 33 L46 20 L50 32 L55 20 L59 33 L64 22 L67 36 Q50 28 33 36 Z" fill="${INK}"/>` +
  `<path d="M36 52 l-6 2 M36 56 l-6 2 M64 52 l6 2 M64 56 l6 2" stroke="${INK}" stroke-width="1.5"/>` +
  `<path d="M40 43 l6 3 M60 43 l-6 3" stroke="${INK}" stroke-width="2"/>` + eyes(47) +
  `<path d="M47 49 L50 49 L88 46 L86 50 L82 49 L80 52 L76 50 L74 53 L70 51 L68 54 L64 52 L50 54 Z" fill="#7fa7c9" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
  `<path d="M40 58 L60 58 L57 63 L43 63 Z" fill="#fff" stroke="${INK}" stroke-width="1.8"/>` +
  `<path d="M44 58 l2 4 l2 -4 l2 4 l2 -4 l2 4 l2 -4" fill="none" stroke="${INK}" stroke-width="1"/>`);

const lucci = portrait('#e5e7eb', '#374151',
  shoulders('#111827') +
  `<path d="M42 72 L50 90 L58 72 Z" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M48 76 L52 76 L51 88 L49 88 Z" fill="${INK}"/>` +
  `<path d="M30 48 Q24 66 32 74 L38 56 Z M70 48 Q76 66 68 74 L62 56 Z" fill="${INK}"/>` +
  neck() + head(SKIN, 16, 19) +
  `<path d="M42 58 Q50 68 58 58 L56 64 Q50 70 44 64 Z" fill="${INK}"/>` +
  `<path d="M40 44 l7 2 M60 44 l-7 2" stroke="${INK}" stroke-width="2.5"/>` + eyes(48) +
  `<rect x="30" y="30" width="40" height="5" rx="2" fill="${INK}"/><rect x="36" y="6" width="28" height="26" fill="${INK}"/><rect x="36" y="25" width="28" height="4" fill="#4b5563"/>` +
  `<ellipse cx="74" cy="70" rx="9" ry="7" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="78" cy="62" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M82 62 l4 1 l-4 1" fill="#f59e0b" stroke="${INK}" stroke-width="1"/><circle cx="79" cy="61" r="1" fill="${INK}"/>`);

const kid = portrait('#fee2e2', '#b91c1c',
  shoulders('#111827') +
  `<path d="M14 104 Q16 78 30 74 L38 104 Z M86 104 Q84 78 70 74 L62 104 Z" fill="#b91c1c" stroke="${INK}" stroke-width="2"/>` +
  neck() + head() +
  `<path d="M26 44 L18 30 L30 32 L26 16 L38 24 L42 8 L50 22 L58 8 L62 24 L74 16 L70 32 L82 30 L74 44 Q64 30 50 32 Q36 30 26 44 Z" fill="#dc2626" stroke="${INK}" stroke-width="2"/>` +
  `<rect x="31" y="31" width="38" height="9" rx="4" fill="#9ca3af" stroke="${INK}" stroke-width="2"/>` +
  `<circle cx="40" cy="35.5" r="4" fill="#fde68a" stroke="${INK}" stroke-width="1.5"/><circle cx="60" cy="35.5" r="4" fill="#fde68a" stroke="${INK}" stroke-width="1.5"/>` +
  `<path d="M39 46 l6 2 M61 46 l-6 2" stroke="${INK}" stroke-width="2"/>` + eyes(49) +
  `<path d="M42 58 Q50 54 58 58 Q50 62 42 58 Z" fill="#4c1d95"/>`);

const doflamingo = portrait('#fce7f3', '#db2777',
  `<path d="M6 104 Q4 70 26 66 Q20 74 24 80 Q30 70 36 72 L64 72 Q70 70 76 80 Q80 74 74 66 Q96 70 94 104 Z" fill="#f472b6" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M22 72 q-6 -4 -4 -10 q4 6 10 6 M78 72 q6 -4 4 -10 q-4 6 -10 6" fill="#f9a8d4" stroke="${INK}" stroke-width="1.5"/>` +
  `<path d="M38 72 L62 72 L58 104 L42 104 Z" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
  neck() + head(SKIN, 17, 19) +
  `<path d="M33 38 Q34 24 50 24 Q66 24 67 38 Q60 32 50 33 Q40 32 33 38 Z" fill="#fde047" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M32 42 L68 42 L66 50 Q58 54 52 48 L48 48 Q42 54 34 50 Z" fill="#e11d48" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M36 44 L44 44" stroke="#fecdd3" stroke-width="1.5"/>` +
  `<path d="M38 56 Q50 70 62 56 Z" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M40 57 L60 57" stroke="${INK}" stroke-width="1"/>`);

const akainu = portrait('#fed7aa', '#991b1b',
  `<path d="M0 80 Q14 70 22 82 Q30 66 40 80 L0 104 Z M100 80 Q86 70 78 82 Q70 66 60 80 L100 104 Z" fill="#f97316" opacity=".7"/>` +
  shoulders('#991b1b') +
  `<path d="M42 72 L50 86 L58 72" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
  `<circle cx="66" cy="82" r="5" fill="#fb7185" stroke="${INK}" stroke-width="1.5"/><circle cx="66" cy="82" r="1.8" fill="#fde047"/>` +
  neck('#e8b894') + head('#e8b894', 17, 19) +
  `<path d="M28 36 Q30 16 50 16 Q70 16 72 36 Z" fill="#f8fafc" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M24 36 Q50 30 76 36 L76 40 Q50 34 24 40 Z" fill="#1e3a8a" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M45 26 L55 26 L50 32 Z" fill="#1e3a8a"/>` +
  `<path d="M38 45 l9 3 M62 45 l-9 3" stroke="${INK}" stroke-width="3"/>` + eyes(50) +
  `<path d="M44 60 L56 60" stroke="${INK}" stroke-width="2.5"/>`);

const kaido = portrait('#ddd6fe', '#4c1d95',
  shoulders('#4c1d95') +
  `<path d="M36 72 L50 84 L64 72" fill="#f8fafc" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M26 40 Q18 70 22 96 L34 92 Q30 66 34 50 Z M74 40 Q82 70 78 96 L66 92 Q70 66 66 50 Z" fill="${INK}"/>` +
  neck('#e8b894') + head('#e8b894', 17, 19) +
  `<path d="M32 40 Q32 24 50 24 Q68 24 68 40 Q58 30 50 31 Q42 30 32 40 Z" fill="${INK}"/>` +
  `<path d="M36 30 Q22 22 16 4 Q30 14 42 26 Z M64 30 Q78 22 84 4 Q70 14 58 26 Z" fill="#f1f5f9" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M38 44 l8 3 M62 44 l-8 3" stroke="${INK}" stroke-width="3"/>` + eyes(49) +
  `<path d="M38 58 Q44 54 50 57 Q56 54 62 58 L62 64 Q56 60 50 63 Q44 60 38 64 Z" fill="${INK}"/>` +
  `<path d="M42 64 Q50 84 58 64 Z" fill="${INK}"/>`);

/** Maia: la rival "humana". Una chica con cola de caballo, lentes y un peón en el broche. */
export const MAIA_PORTRAIT = portrait('#ede9fe', '#7c3aed',
  shoulders('#7c3aed') +
  `<path d="M42 72 L50 80 L58 72" fill="#f8fafc" stroke="${INK}" stroke-width="2"/>` +
  `<circle cx="50" cy="88" r="5" fill="#fde68a" stroke="${INK}" stroke-width="1.5"/>` +
  `<path d="M64 34 Q86 30 84 52 Q82 68 74 74 Q76 58 68 46 Z" fill="#7c2d12" stroke="${INK}" stroke-width="2"/>` +
  neck() + head() +
  `<path d="M31 44 Q30 24 50 23 Q70 24 69 44 Q64 32 52 31 Q40 30 31 44 Z" fill="#7c2d12" stroke="${INK}" stroke-width="2"/>` +
  `<circle cx="66" cy="33" r="4" fill="#f472b6" stroke="${INK}" stroke-width="1.5"/>` +
  `<circle cx="43" cy="47" r="5.5" fill="#fff" fill-opacity=".5" stroke="${INK}" stroke-width="2"/><circle cx="57" cy="47" r="5.5" fill="#fff" fill-opacity=".5" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M48.5 47 L51.5 47" stroke="${INK}" stroke-width="2"/>` + eyes(47) +
  `<path d="M43 57 Q50 63 57 57" fill="none" stroke="${INK}" stroke-width="2"/>` +
  `<circle cx="38" cy="55" r="2.5" fill="#fda4af" opacity=".8"/><circle cx="62" cy="55" r="2.5" fill="#fda4af" opacity=".8"/>`);

/** Stockfish: un pez con corona de rey (el motor más fuerte). */
export const STOCKFISH_PORTRAIT = portrait('#cffafe', '#0e7490',
  `<path d="M14 70 Q20 62 30 66 Q40 58 50 64 Q60 58 70 66 Q80 62 86 70 L100 100 L0 100 Z" fill="#67e8f9" opacity=".6"/>` +
  `<path d="M76 50 L92 36 L90 64 Z" fill="#0891b2" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
  `<ellipse cx="50" cy="52" rx="30" ry="20" fill="#22d3ee" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M44 34 Q52 22 62 34" fill="#0891b2" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M54 40 Q60 52 54 64 M62 42 Q68 52 62 62" fill="none" stroke="#0e7490" stroke-width="2"/>` +
  `<circle cx="34" cy="48" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="33" cy="48" r="2.8" fill="${INK}"/>` +
  `<path d="M22 58 Q28 62 32 58" fill="none" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M24 32 L26 20 L32 27 L36 16 L40 27 L46 20 L46 32 Z" fill="#facc15" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
  `<circle cx="36" cy="16" r="2" fill="#facc15" stroke="${INK}" stroke-width="1.5"/>`);

export const VILLAIN_PORTRAITS: Record<number, string> = {
  1: alvida, 2: buggy, 3: arlong, 4: lucci, 5: kid, 6: doflamingo, 7: akainu, 8: kaido,
};

export function villainPortrait(level: number): string {
  return VILLAIN_PORTRAITS[level] ?? VILLAIN_PORTRAITS[1];
}
