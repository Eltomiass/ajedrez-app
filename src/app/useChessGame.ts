import { useCallback, useRef, useState } from 'react';
import { ChessGame, type GameSnapshot, type MoveInput, type PlayedMove } from '../game';

/**
 * Hook que conecta la lógica (ChessGame) con React.
 * React redibuja cuando cambia `snapshot`; la instancia de ChessGame vive en un ref.
 */
export function useChessGame(initial?: () => ChessGame) {
  const gameRef = useRef<ChessGame | null>(null);
  if (gameRef.current === null) gameRef.current = initial ? initial() : new ChessGame();
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => gameRef.current!.snapshot());

  const refresh = useCallback(() => setSnapshot(gameRef.current!.snapshot()), []);

  const play = useCallback(
    (move: MoveInput): PlayedMove | null => {
      const played = gameRef.current!.play(move);
      if (played) refresh();
      return played;
    },
    [refresh],
  );

  const undo = useCallback(() => {
    if (gameRef.current!.undo()) refresh();
  }, [refresh]);

  /** Reemplaza la partida (nueva partida o cargar una guardada). */
  const load = useCallback(
    (game: ChessGame) => {
      gameRef.current = game;
      refresh();
    },
    [refresh],
  );

  const reset = useCallback(() => load(new ChessGame()), [load]);

  return {
    snapshot,
    /** Acceso de solo consulta (legalTargets, isPromotion, toPgn…). No mutar desde fuera. */
    game: gameRef.current,
    play,
    undo,
    load,
    reset,
  };
}
