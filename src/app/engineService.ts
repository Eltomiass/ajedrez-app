import { Engine, type MaiaEngine } from '../engine';
import { createWebMaia } from '../engine/maiaWeb';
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

// ---------- Maia (motor "humano") ----------

export type MaiaLoadState =
  | { status: 'idle' }
  | { status: 'loading'; loaded: number; total: number }
  | { status: 'ready' }
  | { status: 'error'; message: string };

let maia: MaiaEngine | null = null;
let maiaState: MaiaLoadState = { status: 'idle' };
const maiaListeners = new Set<(s: MaiaLoadState) => void>();

function setMaiaState(s: MaiaLoadState) {
  maiaState = s;
  for (const l of maiaListeners) l(s);
}

/**
 * Maia compartida por toda la app (el modelo pesa ≈22 MB en memoria: conviene uno solo).
 * La primera vez lo descarga; luego queda guardado en el dispositivo.
 */
export function getMaia(): MaiaEngine {
  if (!maia) {
    maia = createWebMaia((loaded, total) => setMaiaState({ status: 'loading', loaded, total }));
  }
  return maia;
}

/** Carga Maia avisando el progreso (para mostrar "Descargando Maia… 40 %"). */
export async function loadMaia(): Promise<MaiaEngine> {
  const m = getMaia();
  if (maiaState.status !== 'ready') setMaiaState({ status: 'loading', loaded: 0, total: 0 });
  try {
    await m.load();
    setMaiaState({ status: 'ready' });
    return m;
  } catch (err) {
    setMaiaState({ status: 'error', message: (err as Error).message });
    throw err;
  }
}

export function maiaLoadState(): MaiaLoadState {
  return maiaState;
}

/** Suscribirse a los cambios de carga de Maia. Devuelve la función para desuscribirse. */
export function onMaiaLoadState(listener: (s: MaiaLoadState) => void): () => void {
  maiaListeners.add(listener);
  return () => maiaListeners.delete(listener);
}
