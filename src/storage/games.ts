import { ChessGame } from '../game';
import { newId } from '../util/id';
import { deleteGameData } from './analyses';
import { getDb, type SavedGame } from './db';

/** Guarda (crea o reemplaza) una partida. Actualiza `updatedAt`. */
export async function saveGame(game: SavedGame): Promise<SavedGame> {
  const toSave = { ...game, moves: [...game.moves], updatedAt: Date.now() };
  await (await getDb()).put('games', toSave);
  return toSave;
}

/** El visor abre una copia independiente, incluso antes de la primera jugada. */
export async function saveActiveGame(game: SavedGame, mode: object) {
  const tx = (await getDb()).transaction(['games', 'settings'], 'readwrite');
  const settings = tx.objectStore('settings');
  await Promise.all([
    tx.objectStore('games').add(game),
    settings.put(game.id, 'currentGameId'),
    settings.put(mode, 'currentGameMode'),
    settings.put(mode, 'newGameOptions'),
    tx.done,
  ]);
}

export async function getGame(id: string): Promise<SavedGame | undefined> {
  return (await getDb()).get('games', id);
}

/** Todas las partidas, la más reciente primero. */
export async function listGames(): Promise<SavedGame[]> {
  const all = await (await getDb()).getAllFromIndex('games', 'by-updatedAt');
  return all.reverse();
}

/** Borra la partida y también su análisis y sus ejercicios. */
export async function deleteGame(id: string): Promise<void> {
  await (await getDb()).delete('games', id);
  await deleteGameData(id);
}

/** ¿Ya existe una partida importada desde esta URL? */
export async function hasGameWithSourceUrl(url: string): Promise<boolean> {
  return (await (await getDb()).countFromIndex('games', 'by-sourceUrl', url)) > 0;
}

/**
 * Guarda varias partidas importadas en una sola transacción, saltando las que ya existen
 * (misma sourceUrl). Devuelve cuántas se guardaron y cuántas se saltaron.
 */
export async function saveImportedGames(games: SavedGame[]): Promise<{ saved: number; skipped: number }> {
  const db = await getDb();
  const tx = db.transaction('games', 'readwrite');
  const index = tx.store.index('by-sourceUrl');
  let saved = 0;
  let skipped = 0;
  const seen = new Set<string>();
  for (const g of games) {
    if (g.sourceUrl && (seen.has(g.sourceUrl) || (await index.count(g.sourceUrl)) > 0)) {
      skipped++;
      continue;
    }
    if (g.sourceUrl) seen.add(g.sourceUrl);
    await tx.store.put({ ...g, moves: [...g.moves] });
    saved++;
  }
  await tx.done;
  return { saved, skipped };
}

// ---------- Conversión entre ChessGame y SavedGame ----------

export interface NewGameInfo {
  white?: string;
  black?: string;
  source?: SavedGame['source'];
  sourceInfo?: Record<string, string>;
  /** Tu color (por ejemplo al jugar contra la máquina): así el profesor sabe qué jugadas son tuyas. */
  userColor?: SavedGame['userColor'];
  timeClass?: string;
}

/** Crea el registro para guardar una partida nueva (todavía no la guarda). */
export function createSavedGame(game: ChessGame, info: NewGameInfo = {}): SavedGame {
  const now = Date.now();
  return {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    white: info.white ?? 'Blancas',
    black: info.black ?? 'Negras',
    startFen: game.initialFen,
    moves: game.uciMoves(),
    result: game.result(),
    source: info.source ?? 'local',
    sourceInfo: info.sourceInfo,
    userColor: info.userColor,
    timeClass: info.timeClass,
  };
}

/**
 * Copia el estado actual de `game` en un registro existente (mantiene id y nombres).
 * Si la partida terminó por algo que el tablero no ve (tiempo, abandono), se conserva ese resultado.
 */
export function updateSavedGame(saved: SavedGame, game: ChessGame): SavedGame {
  const boardResult = game.result();
  const result = boardResult === '*' && saved.termination ? saved.result : boardResult;
  return { ...saved, startFen: game.initialFen, moves: game.uciMoves(), result };
}

/** Reconstruye la partida jugable a partir de lo guardado. */
export function toChessGame(saved: SavedGame): ChessGame {
  return ChessGame.fromUciMoves(saved.moves, saved.startFen);
}

/** Exporta una partida guardada a texto PGN. */
export function savedGameToPgn(saved: SavedGame): string {
  return toChessGame(saved).toPgn({
    white: saved.white,
    black: saved.black,
    date: new Date(saved.createdAt),
    event: saved.source === 'local' ? 'Partida local' : undefined,
    result: saved.result,
  });
}
