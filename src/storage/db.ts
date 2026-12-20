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
  /** Juegos de piezas subidos por el usuario (v2). */
  pieceSets: {
    key: string;
    value: StoredPieceSet;
  };
}

/** Juego de piezas propio: 12 imágenes como URL de datos (ver src/themes/types.ts). */
export interface StoredPieceSet {
  id: string;
  name: string;
  createdAt: number;
  /** Clave "wK", "bP"… → "data:image/svg+xml;base64,…" o "data:image/png;base64,…". */
  images: Record<string, string>;
}

const DB_NAME = 'ajedrez-app';
/**
 * Subir este número cuando cambie la estructura, y agregar el paso en `upgrade`.
 * Nunca borrar pasos viejos: el usuario puede venir de cualquier versión.
 */
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<ChessAppDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<ChessAppDB>> {
  dbPromise ??= openDB<ChessAppDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        const games = db.createObjectStore('games', { keyPath: 'id' });
        games.createIndex('by-updatedAt', 'updatedAt');
        db.createObjectStore('settings');
      }
      if (oldVersion < 2) {
        db.createObjectStore('pieceSets', { keyPath: 'id' });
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
