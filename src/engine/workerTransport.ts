import type { EngineTransport } from './Engine';

/** Archivos del motor copiados a public/engine/ por scripts/copy-engine.mjs. */
export const ENGINE_URL = `${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`;

/** Stockfish corriendo en un Web Worker (otro hilo: la página no se congela mientras piensa). */
export function createWorkerTransport(url: string = ENGINE_URL): EngineTransport {
  const worker = new Worker(url);
  const listeners: ((line: string) => void)[] = [];
  worker.onmessage = (e: MessageEvent) => {
    const text = typeof e.data === 'string' ? e.data : String(e.data ?? '');
    for (const line of text.split('\n')) for (const l of listeners) l(line);
  };
  worker.onerror = (e) => console.error('Error del motor', e.message);
  return {
    send: (cmd) => worker.postMessage(cmd),
    onLine: (l) => listeners.push(l),
    terminate: () => worker.terminate(),
  };
}
