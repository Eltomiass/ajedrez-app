import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { GameResult } from '../game';

/** Partida tal como se guarda en el dispositivo. */
export interface SavedGame {
  id: string;
  createdAt: number;
  updatedAt: number;
  white: string;
  black: string;
  /** Posición inicial (FEN). Casi siempre la estándar. */
  startFen: string;
  /** Jugadas en notación UCI ("e2e4", "e7e8q"). */
  moves: string[];
  result: GameResult;
  /** De dónde viene: partida local, importada de chess.com o pegada como PGN. */
  source: 'local' | 'chesscom' | 'pgn';
  /** Datos extra de origen (p. ej. URL de chess.com). Fase 3. */
  sourceInfo?: Record<string, string>;
}

interface ChessAppDB extends DBSchema {
  games: {
    key: string;
    value: SavedGame;
    indexes: { 'by-updatedAt': number };
  };
  settings: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'ajedrez-app';
/**
 * Subir este número cuando cambie la estructura, y agregar el paso en `upgrade`.
 * Nunca borrar pasos viejos: el usuario puede venir de cualquier versión.
 */
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<ChessAppDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<ChessAppDB>> {
  dbPromise ??= openDB<ChessAppDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        const games = db.createObjectStore('games', { keyPath: 'id' });
        games.createIndex('by-updatedAt', 'updatedAt');
        db.createObjectStore('settings');
      }
    },
  });
  return dbPromise;
}

/** Solo para pruebas: cierra y olvida la conexión. */
export async function _resetDbForTests(): Promise<void> {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
}
