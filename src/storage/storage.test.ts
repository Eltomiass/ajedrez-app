import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ChessGame } from '../game';
import { _resetDbForTests } from './db';
import {
  createSavedGame,
  deleteGame,
  getGame,
  getSetting,
  listGames,
  saveGame,
  savedGameToPgn,
  setSetting,
  toChessGame,
  updateSavedGame,
} from './index';

beforeEach(async () => {
  await _resetDbForTests();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('ajedrez-app');
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
});

describe('storage', () => {
  it('guarda, lee y reconstruye una partida', async () => {
    const game = ChessGame.fromUciMoves(['e2e4', 'e7e5', 'g1f3']);
    const saved = await saveGame(createSavedGame(game, { white: 'Tomás' }));
    const loaded = await getGame(saved.id);
    expect(loaded?.white).toBe('Tomás');
    expect(toChessGame(loaded!).uciMoves()).toEqual(['e2e4', 'e7e5', 'g1f3']);
  });

  it('actualiza una partida existente sin duplicarla', async () => {
    const game = new ChessGame();
    const saved = await saveGame(createSavedGame(game));
    game.play({ from: 'd2', to: 'd4' });
    await saveGame(updateSavedGame(saved, game));
    const all = await listGames();
    expect(all).toHaveLength(1);
    expect(all[0].moves).toEqual(['d2d4']);
  });

  it('lista la más reciente primero y borra', async () => {
    const a = await saveGame(createSavedGame(new ChessGame()));
    await new Promise((r) => setTimeout(r, 5));
    const b = await saveGame(createSavedGame(new ChessGame()));
    expect((await listGames()).map((g) => g.id)).toEqual([b.id, a.id]);
    await deleteGame(b.id);
    expect((await listGames()).map((g) => g.id)).toEqual([a.id]);
  });

  it('guarda ajustes', async () => {
    expect(await getSetting('currentGameId')).toBeUndefined();
    await setSetting('currentGameId', 'abc');
    expect(await getSetting<string>('currentGameId')).toBe('abc');
  });

  it('exporta PGN con nombres y resultado', async () => {
    const game = ChessGame.fromUciMoves(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    const pgn = savedGameToPgn(createSavedGame(game, { white: 'Ana', black: 'Luis' }));
    expect(pgn).toContain('[White "Ana"]');
    expect(pgn).toContain('[Result "0-1"]');
    expect(pgn).toContain('Qh4#');
  });
});
