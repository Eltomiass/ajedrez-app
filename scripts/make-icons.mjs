// Genera los íconos PNG provisionales de la PWA (un tablerito 4x4) sin dependencias.
// Uso: node scripts/make-icons.mjs   → escribe en public/icons/
// En la fase 2 se pueden reemplazar por un diseño propio con los mismos nombres de archivo.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
const BG = [31, 41, 55]; // #1f2937
const LIGHT = [240, 217, 181];
const DARK = [181, 136, 99];

/** padding: fracción del lado que queda como margen (las "maskable" necesitan más). */
function drawIcon(size, padding) {
  const px = Buffer.alloc(size * size * 3);
  const start = Math.round(size * padding);
  const boardSize = size - 2 * start;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = BG;
      const bx = x - start;
      const by = y - start;
      if (bx >= 0 && by >= 0 && bx < boardSize && by < boardSize) {
        const cell = Math.floor((bx * 4) / boardSize) + Math.floor((by * 4) / boardSize);
        color = cell % 2 === 0 ? LIGHT : DARK;
      }
      px.set(color, (y * size + x) * 3);
    }
  }
  return encodePng(size, size, px);
}

function encodePng(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0; // filtro "ninguno"
    rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

mkdirSync(OUT, { recursive: true });
const icons = [
  ['icon-192.png', 192, 0.12],
  ['icon-512.png', 512, 0.12],
  ['maskable-512.png', 512, 0.22],
  ['apple-touch-icon.png', 180, 0.12],
  ['favicon-32.png', 32, 0.06],
];
for (const [name, size, pad] of icons) {
  writeFileSync(join(OUT, name), drawIcon(size, pad));
  console.log('ok', name);
}
