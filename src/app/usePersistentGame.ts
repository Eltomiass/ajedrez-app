import { useEffect, useRef, useState } from 'react';
import type { ChessGame, GameResult, GameSnapshot } from '../game';
import {
  type NewGameInfo,
  createSavedGame,
  deleteSetting,
  getGame,
  getSetting,
  saveGame,
  setSetting,
  toChessGame,
  updateSavedGame,
  type SavedGame,
} from '../storage';

/**
 * Autoguardado de la partida abierta.
 *
 * - Al iniciar, busca la última partida abierta ('currentGameId') y llama `onRestore` con ella.
 * - Cada vez que cambian las jugadas (`snapshot.history`), guarda en IndexedDB.
 * - Una partida sin jugadas no se guarda (para no llenar la lista de partidas vacías).
 *
 * Uso en GamePage:
 *   const { snapshot, game, load } = useChessGame();
 *   const persist = usePersistentGame(game, snapshot, load);
 *   // nueva partida: reset(); persist.startNew();
 *   // abrir guardada:  persist.open(savedGame);
 */
export function usePersistentGame(
  game: ChessGame,
  snapshot: GameSnapshot,
  onRestore: (game: ChessGame) => void,
) {
  const recordRef = useRef<SavedGame | null>(null);
  /** Datos para el registro de la próxima partida nueva (nombres, tu color…). */
  const newInfoRef = useRef<NewGameInfo>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1) Recuperar la partida abierta al cargar la app.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const id = await getSetting<string>('currentGameId');
        const saved = id ? await getGame(id) : undefined;
        if (!cancelled && saved) {
          // Primero reconstruir; solo si funciona se adopta el registro. Si falla, el registro
          // guardado queda intacto (no se sobrescribe con una partida vacía).
          const restored = toChessGame(saved);
          recordRef.current = saved;
          onRestore(restored);
        }
      } catch (err) {
        if (!cancelled) setError(`No se pudo recuperar la partida: ${(err as Error).message}`);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Guardar cuando cambian las jugadas (después de recuperar, para no pisar lo guardado).
  const movesKey = snapshot.history.map((m) => m.uci).join(' ');
  useEffect(() => {
    if (!ready) return;
    if (recordRef.current === null && snapshot.history.length === 0) return;
    // Si las jugadas no cambiaron (p. ej. al abrir una partida), no guardar: así no cambia su fecha.
    if (recordRef.current && recordRef.current.moves.join(' ') === movesKey) return;
    const record = recordRef.current
      ? updateSavedGame(recordRef.current, game)
      : createSavedGame(game, newInfoRef.current);
    recordRef.current = record;
    saveGame(record)
      // Solo marcarla como abierta si sigue siendo la partida activa
      // (el usuario pudo empezar otra mientras se guardaba).
      .then(() => (recordRef.current?.id === record.id ? setSetting('currentGameId', record.id) : undefined))
      .catch((err: Error) => setError(`No se pudo guardar la partida: ${err.message}`));
    // `game` es la misma instancia mientras no se llame a load(); movesKey refleja sus cambios.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movesKey, ready]);

  return {
    /** false mientras se busca la partida guardada (mostrar "Cargando…"). */
    ready,
    error,
    /** Registro guardado de la partida abierta (o null si aún no se guardó). */
    current: () => recordRef.current,
    /**
     * Llamar al empezar una partida nueva: la siguiente jugada crea un registro nuevo.
     * `info` opcional: nombres y tu color (p. ej. { white: 'Tú', black: 'Máquina (nivel 3)', userColor: 'w' }).
     */
    startNew: (info: NewGameInfo = {}) => {
      recordRef.current = null;
      newInfoRef.current = info;
      // Olvidar la partida anterior: si se recarga antes de mover, no debe volver.
      void deleteSetting('currentGameId');
    },
    /**
     * Terminar la partida por algo que el tablero no detecta: tiempo agotado o abandono.
     * Ejemplo: finish('0-1', 'tiempo') si las blancas se quedaron sin tiempo.
     * Si aún no se había guardado (sin jugadas), no hace nada.
     */
    finish: async (result: GameResult, termination: string) => {
      const rec = recordRef.current;
      if (!rec) return;
      const done = { ...updateSavedGame(rec, game), result, termination };
      recordRef.current = done;
      try {
        await saveGame(done);
      } catch (err) {
        setError(`No se pudo guardar la partida: ${(err as Error).message}`);
      }
    },
    /** Abrir una partida guardada (desde "Mis partidas"). */
    open: (saved: SavedGame) => {
      const restored = toChessGame(saved); // si lanza, no se toca la partida actual
      recordRef.current = saved;
      onRestore(restored);
      void setSetting('currentGameId', saved.id);
    },
  };
}
