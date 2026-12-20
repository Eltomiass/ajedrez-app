import { useEffect, useRef, useState } from 'react';
import type { ChessGame, GameSnapshot } from '../game';
import {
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
          recordRef.current = saved;
          onRestore(toChessGame(saved));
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
    const record = recordRef.current ? updateSavedGame(recordRef.current, game) : createSavedGame(game);
    recordRef.current = record;
    saveGame(record)
      .then(() => setSetting('currentGameId', record.id))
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
    /** Llamar al empezar una partida nueva: la siguiente jugada crea un registro nuevo. */
    startNew: () => {
      recordRef.current = null;
      // Olvidar la partida anterior: si se recarga antes de mover, no debe volver.
      void deleteSetting('currentGameId');
    },
    /** Abrir una partida guardada (desde "Mis partidas"). */
    open: (saved: SavedGame) => {
      recordRef.current = saved;
      onRestore(toChessGame(saved));
      void setSetting('currentGameId', saved.id);
    },
  };
}
