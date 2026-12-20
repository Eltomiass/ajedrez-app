import { Engine } from '../engine';
import { createWorkerTransport } from '../engine/workerTransport';

/**
 * Un solo motor para toda la app (cada Stockfish ocupa memoria; en celular conviene uno).
 * Se crea la primera vez que se pide. Para análisis en vivo y análisis de partidas a la vez,
 * se crean instancias con nombre: 'live' (en vivo), 'batch' (partida completa) y 'bot' (rival; usa un nivel reducido).
 */
const engines = new Map<string, Engine>();

export function getEngine(name: 'live' | 'batch' | 'bot' = 'live'): Engine {
  let e = engines.get(name);
  if (!e) {
    e = new Engine(createWorkerTransport());
    engines.set(name, e);
  }
  return e;
}

/** Apaga un motor (por ejemplo al salir del análisis) para liberar memoria. */
export function releaseEngine(name: 'live' | 'batch' | 'bot'): void {
  engines.get(name)?.dispose();
  engines.delete(name);
}
