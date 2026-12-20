import { MaiaEngine } from './maia';

const BASE = import.meta.env.BASE_URL;
export const MAIA_MODEL_URL = `${BASE}engine/maia/maia3_5m.onnx`;
export const ORT_WASM_PATH = `${BASE}engine/ort/`;

/**
 * Crea Maia para el navegador. La biblioteca (maia3-js + onnxruntime-web) se importa
 * solo aquí y de forma diferida: quien nunca elige Maia no la descarga.
 */
export function createWebMaia(onProgress?: (loaded: number, total: number) => void): MaiaEngine {
  let maia: import('maia3-js/web').Maia3 | null = null;
  return new MaiaEngine({
    async load() {
      const [{ Maia3 }, ort] = await Promise.all([import('maia3-js/web'), import('onnxruntime-web')]);
      // Solo el .wasm se carga desde public/engine/ort/; el código JS ya viene incluido en el paquete.
      ort.env.wasm.wasmPaths = { wasm: new URL(`${ORT_WASM_PATH}ort-wasm-simd-threaded.wasm`, location.href).href };
      maia = new Maia3({
        variant: '5m',
        url: new URL(MAIA_MODEL_URL, location.href).href,
        executionProviders: ['wasm'],
        onProgress,
      });
      await maia.load();
    },
    predict(input) {
      if (!maia) throw new Error('Maia no está cargada.');
      return maia.predict(input);
    },
    async close() {
      await maia?.close();
      maia = null;
    },
  });
}
