import type { SavedGame } from '../storage';
import { pgnToSavedGame } from './pgn';

/**
 * Importación desde la API pública de chess.com (no requiere contraseña).
 * Documentación: https://www.chess.com/news/view/published-data-api
 * - Lista de meses: GET https://api.chess.com/pub/player/{usuario}/games/archives
 * - Partidas de un mes: GET {url del mes} → { games: [...] }
 * chess.com pide hacer las peticiones de una en una (no en paralelo): aquí van en serie.
 */

const API = 'https://api.chess.com/pub/player';

export type FetchFn = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** Lo que devuelve chess.com por partida (solo los campos que usamos). */
export interface ChessComGame {
  url: string;
  pgn?: string;
  end_time?: number;
  time_class?: string;
  time_control?: string;
  rules?: string;
  rated?: boolean;
  white: { username: string; rating?: number; result?: string };
  black: { username: string; rating?: number; result?: string };
}

/** Un mes disponible: "2024/03" con su URL. */
export interface ChessComArchive {
  url: string;
  year: number;
  month: number;
  /** Texto para mostrar, p. ej. "marzo de 2024". */
  label: string;
}

export class ChessComError extends Error {}

/** Nombre de usuario válido en chess.com: letras, números, guion y guion bajo (3–25). */
export function isValidChessComUsername(name: string): boolean {
  return /^[A-Za-z0-9_-]{3,25}$/.test(name.trim());
}

async function getJson(url: string, fetchFn: FetchFn): Promise<unknown> {
  let res;
  try {
    res = await fetchFn(url);
  } catch {
    throw new ChessComError('No hay conexión con chess.com. Revisa tu internet e inténtalo de nuevo.');
  }
  if (res.status === 404) throw new ChessComError('No existe ese usuario en chess.com.');
  if (res.status === 429) throw new ChessComError('chess.com pidió esperar un momento (demasiadas peticiones). Prueba en un minuto.');
  if (!res.ok) throw new ChessComError(`chess.com respondió con un error (${res.status}).`);
  return res.json();
}

/** Meses con partidas de un usuario, del más reciente al más antiguo. */
export async function fetchArchives(username: string, fetchFn: FetchFn = fetch): Promise<ChessComArchive[]> {
  const name = username.trim().toLowerCase();
  if (!isValidChessComUsername(name)) throw new ChessComError('Ese nombre de usuario no es válido.');
  const data = (await getJson(`${API}/${encodeURIComponent(name)}/games/archives`, fetchFn)) as { archives?: string[] };
  const fmt = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (data.archives ?? [])
    .map((url) => {
      const m = /\/(\d{4})\/(\d{2})$/.exec(url);
      if (!m) return null;
      const year = Number(m[1]);
      const month = Number(m[2]);
      return { url, year, month, label: fmt.format(new Date(Date.UTC(year, month - 1, 1))) };
    })
    .filter((a): a is ChessComArchive => a !== null)
    .reverse();
}

/** Partidas de un mes (solo ajedrez estándar; se descartan variantes como Chess960). */
export async function fetchArchiveGames(archiveUrl: string, fetchFn: FetchFn = fetch): Promise<ChessComGame[]> {
  if (!archiveUrl.startsWith(`${API}/`)) throw new ChessComError('Dirección de archivo no válida.');
  const data = (await getJson(archiveUrl, fetchFn)) as { games?: ChessComGame[] };
  return (data.games ?? []).filter((g) => (g.rules ?? 'chess') === 'chess' && !!g.pgn);
}

/** Traduce cómo terminó la partida para el usuario principiante. */
export function describeChessComResult(code?: string): string | undefined {
  const map: Record<string, string> = {
    win: 'victoria',
    checkmated: 'jaque mate',
    resigned: 'abandono',
    timeout: 'tiempo agotado',
    abandoned: 'partida abandonada',
    agreed: 'tablas de mutuo acuerdo',
    repetition: 'tablas por repetición',
    stalemate: 'tablas por ahogado',
    insufficient: 'tablas por material insuficiente',
    '50move': 'tablas por la regla de 50 movimientos',
    timevsinsufficient: 'tablas: tiempo agotado sin material para ganar',
    kingofthehill: 'rey al centro',
    threecheck: 'tres jaques',
    bughousepartnerlose: 'pierde el compañero',
  };
  return code ? map[code] ?? code : undefined;
}

/** Convierte una partida de chess.com en un registro guardable. */
export function chessComGameToSaved(g: ChessComGame, username: string): SavedGame {
  const loser = g.white.result === 'win' ? g.black.result : g.white.result;
  const user = username.toLowerCase();
  const userColor = g.white.username.toLowerCase() === user ? 'w' : g.black.username.toLowerCase() === user ? 'b' : undefined;
  return pgnToSavedGame(g.pgn!, {
    source: 'chesscom',
    username,
    sourceUrl: g.url,
    extra: {
      white: g.white.username,
      black: g.black.username,
      whiteElo: g.white.rating,
      blackElo: g.black.rating,
      timeClass: g.time_class,
      userColor,
      playedAt: g.end_time ? g.end_time * 1000 : undefined,
      termination: describeChessComResult(loser),
      sourceInfo: { timeControl: g.time_control ?? '', rated: String(!!g.rated) },
    },
  });
}

export interface ImportProgress {
  /** Mes que se está descargando (1..total). */
  current: number;
  total: number;
  label: string;
}

export interface ChessComImportResult {
  games: SavedGame[];
  /** Partidas que no se pudieron leer (PGN raro). */
  failed: number;
}

/**
 * Descarga y convierte las partidas de los meses elegidos (en serie).
 * No guarda: el llamador usa saveImportedGames (que además evita duplicados).
 * `signal` permite cancelar.
 */
export async function downloadChessComGames(
  username: string,
  archives: ChessComArchive[],
  opts: { fetchFn?: FetchFn; onProgress?: (p: ImportProgress) => void; signal?: AbortSignal } = {},
): Promise<ChessComImportResult> {
  const fetchFn = opts.fetchFn ?? ((url: string) => fetch(url, { signal: opts.signal }));
  const out: ChessComImportResult = { games: [], failed: 0 };
  for (let i = 0; i < archives.length; i++) {
    if (opts.signal?.aborted) throw new ChessComError('Importación cancelada.');
    opts.onProgress?.({ current: i + 1, total: archives.length, label: archives[i].label });
    for (const g of await fetchArchiveGames(archives[i].url, fetchFn)) {
      try {
        out.games.push(chessComGameToSaved(g, username));
      } catch {
        out.failed++;
      }
    }
  }
  return out;
}
