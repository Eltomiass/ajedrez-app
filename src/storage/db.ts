import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { GameAnalysis } from '../engine';
import type { GameResult } from '../game';
import type { Exercise, GameReview } from '../teacher';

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
  /** Datos extra de origen (p. ej. ritmo exacto de chess.com). */
  sourceInfo?: Record<string, string>;

  // ----- Campos opcionales de partidas importadas (v3) -----
  /** URL única de la partida en su origen (para no importarla dos veces). */
  sourceUrl?: string;
  /** Cuándo se jugó (ms). Las locales usan createdAt. */
  playedAt?: number;
  /** Con qué color jugó el usuario (si se sabe): sirve para el modo profesor. */
  userColor?: 'w' | 'b';
  whiteElo?: number;
  blackElo?: number;
  /** 'bullet' | 'blitz' | 'rapid' | 'daily' | otro. */
  timeClass?: string;
  /** Cómo terminó, en palabras (p. ej. "abandono", "tiempo"). */
  termination?: string;
}

interface ChessAppDB extends DBSchema {
  games: {
    key: string;
    value: SavedGame;
    indexes: { 'by-updatedAt': number; 'by-sourceUrl': string };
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
  /** Análisis del motor + revisión del profesor, uno por partida (v4). */
  analyses: {
    key: string;
    value: StoredAnalysis;
  };
  /** Ejercicios creados con los errores del usuario (v4). */
  exercises: {
    key: string;
    value: Exercise;
    indexes: { 'by-due': number; 'by-game': string };
  };
}

/** Análisis guardado de una partida. `analysis.key` dice qué jugadas se analizaron. */
export interface StoredAnalysis {
  gameId: string;
  analysis: GameAnalysis;
  review: GameReview;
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
const DB_VERSION = 4;

let dbPromise: Promise<IDBPDatabase<ChessAppDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<ChessAppDB>> {
  dbPromise ??= openDB<ChessAppDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion, _newVersion, tx) {
      if (oldVersion < 1) {
        const games = db.createObjectStore('games', { keyPath: 'id' });
        games.createIndex('by-updatedAt', 'updatedAt');
        db.createObjectStore('settings');
      }
      if (oldVersion < 2) {
        db.createObjectStore('pieceSets', { keyPath: 'id' });
      }
      if (oldVersion < 3) {
        // Índice para evitar importar dos veces la misma partida (solo partidas con sourceUrl).
        tx.objectStore('games').createIndex('by-sourceUrl', 'sourceUrl', { unique: false });
      }
      if (oldVersion < 4) {
        db.createObjectStore('analyses', { keyPath: 'gameId' });
        const ex = db.createObjectStore('exercises', { keyPath: 'id' });
        ex.createIndex('by-due', 'due');
        ex.createIndex('by-game', 'gameId');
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
