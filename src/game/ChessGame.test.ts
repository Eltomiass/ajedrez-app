// @vitest-environment node
import { expect, it } from 'vitest';
import { ChessGame, STANDARD_START_FEN } from './index';

const castle = '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1';
const promotionFen = '7k/P7/8/8/8/8/8/4K3 w - - 0 1';
const mate = ['f2f3', 'e7e5', 'g2g4', 'd8h4'];

it('valida destinos, respeta turnos y deshace sin alterar la foto inicial', () => {
  const game = new ChessGame();
  const initial = game.snapshot();
  const legal = { from: 'e2', to: 'e4' };
  const illegal = { from: 'e2', to: 'e5' };
  expect(game.legalTargets('e2').sort()).toEqual(['e3', 'e4']);
  expect(game.legalTargets('e7')).toEqual([]);
  expect(game.legalTargets('e4')).toEqual([]);
  expect(game.isPromotion('e2', 'e4')).toBe(false);
  expect(game.isLegal(illegal)).toBe(false);
  expect(game.play(illegal)).toBeNull();
  expect(game.fen).toBe(STANDARD_START_FEN);
  expect(game.isLegal(legal)).toBe(true);
  const move = game.play(legal);
  expect(move).toMatchObject({ san: 'e4', uci: 'e2e4', fenAfter: game.fen });
  expect(game.turn).toBe('b');
  expect(game.snapshot().lastMove).toEqual(move);
  expect(game.undo()).toEqual(move);
  expect(game.snapshot()).toEqual(initial);
  expect(game.undo()).toBeNull();
});

it.each([['g1', 'f1', 'O-O'], ['c1', 'd1', 'O-O-O']])('enroca hacia %s', (to, rook, san) => {
  const game = new ChessGame(castle);
  expect(game.play({ from: 'e1', to })?.san).toBe(san);
  expect(game.pieceAt(rook)?.type).toBe('r');
  expect(game.pieceAt(to)?.type).toBe('k');
});

it('impide ambos enroques tras mover el rey o estando en jaque', () => {
  const returned = ChessGame.fromUciMoves(['e1e2', 'e8e7', 'e2e1', 'e7e8'], castle);
  const checked = new ChessGame('k3r3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  expect(checked.snapshot().checkSquare).toBe('e1');
  for (const game of [returned, checked]) {
    for (const to of ['g1', 'c1']) expect(game.play({ from: 'e1', to })).toBeNull();
  }
});

it('captura al paso y retira el peón de la fila anterior', () => {
  const game = ChessGame.fromUciMoves(['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  expect(game.play({ from: 'e5', to: 'd6' })).toMatchObject({ san: 'exd6', captured: 'p' });
  expect(game.pieceAt('d5')).toBeNull();
});

it.each(['q', 'r', 'b', 'n', undefined] as const)('corona con opción %s', promotion => {
  const game = new ChessGame(promotionFen);
  const move = { from: 'a7', to: 'a8', promotion };
  expect(game.legalTargets('a7')).toEqual(['a8']);
  expect(game.isPromotion('a7', 'a8')).toBe(true);
  expect(game.isLegal(move)).toBe(true);
  expect(game.play(move)?.promotion).toBe(promotion ?? 'q');
  expect(game.pieceAt('a8')?.type).toBe(promotion ?? 'q');
  expect(game.uciMoves()).toEqual(['a7a8' + (promotion ?? 'q')]);
});

it('reconstruye el mate y bloquea nuevas jugadas', () => {
  const game = ChessGame.fromUciMoves(mate);
  expect(game.uciMoves()).toEqual(mate);
  expect(game.status()).toEqual({ kind: 'checkmate', winner: 'b' });
  expect(game.result()).toBe('0-1');
  expect(game.isOver()).toBe(true);
  expect(game.snapshot()).toMatchObject({ inCheck: true, checkSquare: 'e1' });
  expect(game.play({ from: 'a2', to: 'a3' })).toBeNull();
  game.undo();
  expect(game.result()).toBe('*');
});

it.each(['e2e5', 'xyz'])('rechaza UCI inválida %s', move => {
  expect(() => ChessGame.fromUciMoves([move])).toThrow(/Jugada inválida/);
});

const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
it.each([
  ['stalemate', '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', []],
  ['insufficient-material', '7k/8/6K1/8/8/8/8/8 w - - 0 1', []],
  ['threefold', STANDARD_START_FEN, [...cycle, ...cycle]],
  ['fifty-moves', '7k/8/8/8/8/8/8/R3K3 w - - 99 51', ['a1a2']],
] as const)('detecta tablas por %s', (reason, fen, moves) => {
  const game = ChessGame.fromUciMoves(moves, fen);
  expect(game.status()).toEqual({ kind: 'draw', reason });
  expect(game.result()).toBe('1/2-1/2');
});

it.each([
  [STANDARD_START_FEN, mate, [1, 1, 2, 2]],
  ['4k3/8/8/8/8/8/8/R3K3 b - - 0 23', ['e8e7', 'a1a2', 'e7e6'], [23, 24, 24]],
] as const)('conserva posición y numeración al exportar e importar PGN desde %s', (fen, moves, numbers) => {
  const game = ChessGame.fromUciMoves(moves, fen);
  const copy = ChessGame.fromPgn(game.toPgn());
  expect(copy.initialFen).toBe(fen);
  expect(copy.snapshot()).toEqual(game.snapshot());
  expect(copy.snapshot().history.map(move => move.moveNumber)).toEqual(numbers);
});
