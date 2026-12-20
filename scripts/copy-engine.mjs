// Copia los motores desde node_modules a public/engine/ para que Vite los sirva:
// - Stockfish 19 (versión "lite" de un hilo).
// - Maia 3 (modelo de 5M parámetros, ONNX) y el motor ONNX Runtime en WebAssembly que lo ejecuta.
// Se ejecuta solo antes de `npm run dev` y `npm run build` (ver package.json).
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modules = join(root, 'node_modules');
const engine = join(root, 'public', 'engine');

/** [origen relativo a node_modules, destino relativo a public/engine] */
const files = [
  ['stockfish/bin/stockfish-19-lite-single.js', 'stockfish-19-lite-single.js'],
  ['stockfish/bin/stockfish-19-lite-single.wasm', 'stockfish-19-lite-single.wasm'],
  ['stockfish/Copying.txt', 'COPYING-stockfish.txt'],
  ['maia3-js/models/maia3_5m.onnx', 'maia/maia3_5m.onnx'],
  ['maia3-js/LICENSE', 'maia/LICENSE-maia3-js.txt'],
  ['onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', 'ort/ort-wasm-simd-threaded.wasm'],
  ['onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.mjs'],
];

for (const [from, to] of files) {
  const dest = join(engine, to);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join(modules, from), dest);
  console.log('motor copiado:', to);
}
