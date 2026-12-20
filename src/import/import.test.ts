import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { listGames, saveImportedGames } from '../storage';
import {
  chessComGameToSaved,
  downloadChessComGames,
  fetchArchives,
  importPgnText,
  parsePgnDate,
  splitPgnText,
  type FetchFn,
} from './index';

const PGN_1 = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.03.15"]
[White "tomas"]
[Black "rival"]
[Result "0-1"]
[WhiteElo "800"]
[BlackElo "850"]
[UTCDate "2024.03.15"]
[UTCTime "18:22:05"]
[Termination "rival won by resignation"]
[Link "https://www.chess.com/game/live/111"]

1. e4 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:57]} 2. Qh5 Nc6 3. Bc4 Nf6 0-1`;

const PGN_2 = `[Event "Casual"]
[White "Ana"]
[Black "Luis"]
[Result "1-0"]

1. f3 e5 2. g4 Qh4# 0-1`;

function fakeFetch(routes: Record<string, unknown>, status: Record<string, number> = {}): FetchFn {
  return async (url) => ({
    ok: !status[url],
    status: status[url] ?? 200,
    json: async () => routes[url],
  });
}

describe('PGN', () => {
  it('separa varias partidas', () => {
    expect(splitPgnText(`${PGN_1}\n\n${PGN_2}\n`)).toHaveLength(2);
  });

  it('lee cabeceras, resultado por abandono, fecha y comentarios de reloj', () => {
    const { games, errors } = importPgnText(PGN_1, { source: 'pgn', username: 'Tomas' });
    expect(errors).toEqual([]);
    const g = games[0];
    expect(g.white).toBe('tomas');
    expect(g.result).toBe('0-1'); // abandono: lo dice la cabecera, no el tablero
    expect(g.userColor).toBe('w');
    expect(g.whiteElo).toBe(800);
    expect(g.sourceUrl).toBe('https://www.chess.com/game/live/111');
    expect(g.playedAt).toBe(Date.UTC(2024, 2, 15, 18, 22, 5));
    expect(g.moves.slice(0, 2)).toEqual(['e2e4', 'e7e5']);
  });

  it('informa las partidas inválidas sin perder las buenas', () => {
    const { games, errors } = importPgnText(`${PGN_2}\n\n[Event "x"]\n\n1. e4 e5 2. Ke3 Ke6 3. Qxx9 *`);
    expect(games).toHaveLength(1);
    expect(errors[0].index).toBe(2);
  });

  it('interpreta fechas PGN', () => {
    expect(parsePgnDate('2024.01.02')).toBe(Date.UTC(2024, 0, 2));
    expect(parsePgnDate('????.??.??')).toBeUndefined();
  });
});

describe('chess.com', () => {
  const archivesUrl = 'https://api.chess.com/pub/player/tomas/games/archives';
  const month = 'https://api.chess.com/pub/player/tomas/games/2024/03';
  const ccGame = {
    url: 'https://www.chess.com/game/live/111',
    pgn: PGN_1,
    end_time: 1710526925,
    time_class: 'rapid',
    time_control: '600',
    rules: 'chess',
    rated: true,
    white: { username: 'Tomas', rating: 800, result: 'resigned' },
    black: { username: 'rival', rating: 850, result: 'win' },
  };

  it('lista los meses del más reciente al más antiguo', async () => {
    const fetchFn = fakeFetch({ [archivesUrl]: { archives: [`https://api.chess.com/pub/player/tomas/games/2024/02`, month] } });
    const months = await fetchArchives(' Tomas ', fetchFn);
    expect(months.map((m) => m.month)).toEqual([3, 2]);
    expect(months[0].label).toMatch(/marzo/);
  });

  it('da mensajes claros si el usuario no existe o no es válido', async () => {
    await expect(fetchArchives('tomas', fakeFetch({}, { [archivesUrl]: 404 }))).rejects.toThrow('No existe');
    await expect(fetchArchives('a b', fakeFetch({}))).rejects.toThrow('no es válido');
  });

  it('convierte, descarta variantes, y no duplica al guardar', async () => {
    const variant = { ...ccGame, url: 'https://www.chess.com/game/live/222', rules: 'chess960' };
    const fetchFn = fakeFetch({ [month]: { games: [ccGame, variant] } });
    const progress: number[] = [];
    const { games, failed } = await downloadChessComGames('tomas', [{ url: month, year: 2024, month: 3, label: 'marzo' }], {
      fetchFn,
      onProgress: (p) => progress.push(p.current),
    });
    expect(failed).toBe(0);
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({ source: 'chesscom', userColor: 'w', timeClass: 'rapid', termination: 'abandono', result: '0-1' });
    expect(progress).toEqual([1]);

    expect(await saveImportedGames(games)).toEqual({ saved: 1, skipped: 0 });
    const again = [chessComGameToSaved(ccGame, 'tomas')];
    expect(await saveImportedGames(again)).toEqual({ saved: 0, skipped: 1 });
    expect((await listGames()).filter((g) => g.source === 'chesscom')).toHaveLength(1);
  });
});
