// Copia el motor Stockfish (versión "lite" de un hilo) desde node_modules a public/engine/,
// para que Vite lo sirva y la PWA lo guarde para usarlo sin internet.
// Se ejecuta solo antes de `npm run dev` y `npm run build` (ver package.json).
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules', 'stockfish', 'bin');
const to = join(root, 'public', 'engine');
mkdirSync(to, { recursive: true });
for (const file of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm', '../Copying.txt']) {
  const name = file.replace('../', '');
  copyFileSync(join(from, file), join(to, name === 'Copying.txt' ? 'COPYING-stockfish.txt' : name));
  console.log('motor copiado:', name);
}
