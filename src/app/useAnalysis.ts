import { useCallback, useEffect, useRef, useState } from 'react';
import { analysisKey, analyzeGame, type AnalysisResult, type GameAnalysis } from '../engine';
import { getAnalysis, listExercises, saveAnalysis, saveExercises, type SavedGame } from '../storage';
import { exercisesFromReview, reviewGame, type GameReview } from '../teacher';
import { getEngine } from './engineService';

/**
 * Análisis EN VIVO de una posición (barra de evaluación y mejores jugadas).
 * Se reinicia cada vez que cambia `fen`. `enabled: false` lo apaga.
 */
export function useLiveAnalysis(fen: string | null, opts: { enabled?: boolean; multiPv?: number; depth?: number } = {}) {
  const { enabled = true, multiPv = 3, depth = 18 } = opts;
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !fen) {
      setThinking(false);
      return;
    }
    let active = true;
    const engine = getEngine('live');
    setResult(null);
    setThinking(true);
    setError(null);
    engine
      .analyze(fen, { depth, multiPv, onUpdate: (r) => active && setResult(r) })
      .then((r) => {
        if (!active) return;
        setResult(r);
        setThinking(false);
      })
      .catch((err: Error) => {
        if (!active || /cancelado/.test(err.message)) return;
        setError(`El motor falló: ${err.message}`);
        setThinking(false);
      });
    return () => {
      active = false;
      engine.stop();
    };
  }, [fen, enabled, multiPv, depth]);

  return { result, thinking, error };
}

export type GameAnalysisState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'running'; done: number; total: number; partial: GameAnalysis['positions'] }
  | { status: 'done'; analysis: GameAnalysis; review: GameReview; newExercises: number }
  | { status: 'error'; message: string };

/** Profundidad por defecto del análisis completo (equilibrio velocidad/calidad en celular). */
export const GAME_ANALYSIS_DEPTH = 12;

/**
 * Análisis COMPLETO de una partida guardada + revisión del profesor.
 * Si ya estaba analizada (mismas jugadas), lo carga del dispositivo al instante.
 * `start()` lanza el análisis; `cancel()` lo detiene.
 */
export function useGameAnalysis(game: SavedGame | null) {
  const [state, setState] = useState<GameAnalysisState>({ status: 'idle' });
  const abortRef = useRef<AbortController | null>(null);

  // Cargar análisis guardado si coincide con las jugadas actuales.
  useEffect(() => {
    if (!game) return;
    let active = true;
    setState({ status: 'loading' });
    getAnalysis(game.id)
      .then((stored) => {
        if (!active) return;
        if (stored && stored.analysis.key === analysisKey(game.startFen, game.moves)) {
          setState({ status: 'done', analysis: stored.analysis, review: stored.review, newExercises: 0 });
        } else {
          setState({ status: 'idle' });
        }
      })
      .catch((err: Error) => active && setState({ status: 'error', message: err.message }));
    return () => {
      active = false;
      abortRef.current?.abort();
      abortRef.current = null; // el análisis de la partida anterior ya no debe mostrarse
    };
  }, [game]);

  const start = useCallback(
    async (depth = GAME_ANALYSIS_DEPTH) => {
      if (!game) return;
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const partial: GameAnalysis['positions'] = [];
      setState({ status: 'running', done: 0, total: game.moves.length + 1, partial });
      try {
        const analysis = await analyzeGame(getEngine('batch'), game.startFen, game.moves, {
          depth,
          multiPv: 3,
          signal: ctrl.signal,
          onProgress: (done, total, latest) => {
            partial.push(latest);
            setState({ status: 'running', done, total, partial: [...partial] });
          },
        });
        const review = reviewGame(game.moves, analysis);
        await saveAnalysis({ gameId: game.id, analysis, review });
        const before = (await listExercises()).length;
        await saveExercises(exercisesFromReview(game.id, review, analysis, game.userColor));
        const newExercises = (await listExercises()).length - before;
        // Si el análisis llegó al final ya está guardado: se muestra aunque se haya pulsado
        // "Cancelar" en el último instante. Solo se ignora si otro análisis lo reemplazó.
        if (abortRef.current === ctrl) setState({ status: 'done', analysis, review, newExercises });
      } catch (err) {
        if (abortRef.current !== ctrl) return;
        setState(ctrl.signal.aborted ? { status: 'idle' } : { status: 'error', message: (err as Error).message });
      }
    },
    [game],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    getEngine('batch').stop();
  }, []);

  return { state, start, cancel };
}
