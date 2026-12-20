import { ChessGame, type GameResult } from '../game';
import type { SavedGame } from '../storage';
import { newId } from '../util/id';

/**
 * Separa un texto con varias partidas PGN en partidas individuales.
 * Una partida nueva empieza en una línea "[Event …]" (o cualquier cabecera) que sigue
 * a las jugadas de la anterior.
 */
export function splitPgnText(text: string): string[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const games: string[] = [];
  let current: string[] = [];
  let inMoves = false;
  for (const line of lines) {
    const isHeader = /^\s*\[[A-Za-z0-9_]+\s+".*"\]\s*$/.test(line);
    if (isHeader && inMoves) {
      games.push(current.join('\n').trim());
      current = [];
      inMoves = false;
    }
    if (!isHeader && line.trim() !== '') inMoves = true;
    current.push(line);
  }
  const last = current.join('\n').trim();
  if (last) games.push(last);
  return games.filter((g) => g.length > 0);
}

const RESULTS: readonly GameResult[] = ['1-0', '0-1', '1/2-1/2', '*'];

/** Convierte "2024.03.15" (+ "18:22:05" opcional, UTC) a milisegundos, o undefined. */
export function parsePgnDate(date?: string, time?: string): number | undefined {
  const m = date && /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(date);
  if (!m) return undefined;
  const t = time && /^(\d{2}):(\d{2}):(\d{2})$/.exec(time);
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], t ? +t[1] : 0, t ? +t[2] : 0, t ? +t[3] : 0);
  return Number.isNaN(ms) ? undefined : ms;
}

export interface PgnImportOptions {
  source: SavedGame['source'];
  /** Si se conoce, el nombre del usuario: se usa para saber con qué color jugó. */
  username?: string;
  sourceUrl?: string;
  extra?: Partial<SavedGame>;
}

/** Convierte una partida PGN en un registro listo para guardar. Lanza Error (en español) si no es válido. */
export function pgnToSavedGame(pgn: string, options: PgnImportOptions): SavedGame {
  const { game, headers } = ChessGame.readPgn(pgn);
  const now = Date.now();
  const white = headers.White && headers.White !== '?' ? headers.White : 'Blancas';
  const black = headers.Black && headers.Black !== '?' ? headers.Black : 'Negras';
  const headerResult = RESULTS.find((r) => r === headers.Result);
  const user = options.username?.toLowerCase();
  const userColor = user ? (white.toLowerCase() === user ? 'w' : black.toLowerCase() === user ? 'b' : undefined) : undefined;
  const elo = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

  return {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    white,
    black,
    startFen: game.initialFen,
    moves: game.uciMoves(),
    // Las partidas reales terminan también por abandono o tiempo: manda la cabecera Result.
    result: headerResult && headerResult !== '*' ? headerResult : game.result(),
    source: options.source,
    sourceUrl: options.sourceUrl ?? (headers.Link?.startsWith('http') ? headers.Link : undefined),
    playedAt: parsePgnDate(headers.UTCDate ?? headers.Date, headers.UTCTime ?? headers.StartTime),
    userColor,
    whiteElo: elo(headers.WhiteElo),
    blackElo: elo(headers.BlackElo),
    termination: headers.Termination,
    sourceInfo: headers.Event ? { event: headers.Event } : undefined,
    ...options.extra,
  };
}

export interface PgnTextImport {
  games: SavedGame[];
  /** Partidas que no se pudieron leer, con su número (desde 1) y el motivo. */
  errors: { index: number; message: string }[];
}

/** Lee un texto con una o varias partidas PGN (pegado o de un archivo). */
export function importPgnText(text: string, options: Omit<PgnImportOptions, 'sourceUrl'> = { source: 'pgn' }): PgnTextImport {
  const result: PgnTextImport = { games: [], errors: [] };
  splitPgnText(text).forEach((pgn, i) => {
    try {
      result.games.push(pgnToSavedGame(pgn, options));
    } catch (err) {
      result.errors.push({ index: i + 1, message: (err as Error).message });
    }
  });
  return result;
}
