import { useEffect, useState, useSyncExternalStore } from 'react';
import type { MaiaPrediction } from '../engine/maia';
import { getMaia, loadMaia, maiaLoadState, onMaiaLoadState } from './engineService';

export function useMaiaLoad() {
  const state = useSyncExternalStore(onMaiaLoadState, maiaLoadState);
  return { state, ensure: loadMaia };
}

interface Request {
  elo: number;
  enabled: boolean;
  priorFens?: string[];
}

export function useMaiaPrediction(fen: string | undefined, { elo, enabled, priorFens }: Request) {
  const { state, ensure } = useMaiaLoad();
  const [result, setResult] = useState<{ key: string; prediction?: MaiaPrediction; error?: string }>();
  // Maia solo consulta las siete posiciones anteriores. El historial puede recrearse en cada render.
  const history = priorFens?.slice(-7).join('\n') ?? '';
  const key = JSON.stringify([fen, elo, history]);
  const status = state.status;
  useEffect(() => {
    if (!enabled || !fen) return;
    if (status === 'idle') void ensure().catch(() => {}); // El servicio publica el error.
    if (status !== 'ready') return;
    let active = true;
    setResult(undefined);
    getMaia().predict(fen, { elo, priorFens: history ? history.split('\n') : [] })
      .then(prediction => { if (active) setResult({ key, prediction }); })
      .catch(() => { if (active) setResult({ key, error: 'Maia no pudo predecir esta posición.' }); });
    return () => { active = false; };
  }, [enabled, fen, elo, history, key, status, ensure]);

  const current = enabled && fen && result?.key === key ? result : undefined;
  const error = enabled && status === 'error' ? state.message : current?.error;
  return { prediction: current?.prediction, loading: enabled && !!fen && !current && !error, error };
}
