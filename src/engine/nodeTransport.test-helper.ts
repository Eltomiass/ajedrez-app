// Solo para pruebas (Vitest en Node): Stockfish real del paquete npm, sin Worker.
import { createRequire } from 'node:module';
import type { EngineTransport } from './Engine';

export function createNodeTransport(): EngineTransport {
  const require = createRequire(import.meta.url);
  const listeners: ((line: string) => void)[] = [];
  const pending: string[] = [];
  let engine: { processCommand(cmd: string): void; terminate(): void; listener?: (l: string) => void } | null = null;
  const init = require('stockfish') as (flavor: string, onMessage: (line: string) => void) => typeof engine;
  engine = init('lite-single', (line: string) => {
    for (const l of String(line).split('\n')) for (const fn of listeners) fn(l);
  });
  // El motor de Node carga la red neuronal de forma asíncrona; processCommand ya encola.
  for (const c of pending) engine!.processCommand(c);
  return {
    send: (cmd) => engine!.processCommand(cmd),
    onLine: (l) => listeners.push(l),
    terminate: () => engine!.terminate(),
  };
}
