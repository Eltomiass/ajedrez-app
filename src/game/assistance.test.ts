import { expect, it } from 'vitest';
import { ChessGame } from './ChessGame';
import { blunderWarning, threats } from './tactics';

const bishop = { from: 'f1', to: 'c4' };
it('avisa antes de regalar el alfil, salvo captura equivalente o mate', () => {
  const fen = '7k/8/8/3p4/8/8/8/4KB2 w - - 0 1';
  expect(blunderWarning(fen, bishop)).toBe('¿Seguro? Tu alfil de c4 quedaría sin defensa.');
  expect(blunderWarning(fen.replace('/8/8/8/4K', '/2n5/8/8/4K'), bishop)).toBeNull();
  expect(blunderWarning(fen.replace('/8/8/8/4K', '/2p5/8/8/4K'), bishop)).toContain('alfil');
  const game = ChessGame.fromUciMoves(['f2f3', 'e7e5', 'g2g4']);
  expect(blunderWarning(game.fen, { from: 'd8', to: 'h4' })).toBeNull();
});

it('distingue una pieza ya colgada de una que pierde su defensor', () => {
  const fen = '7k/8/8/3p4/p7/1B6/8/4K3 w - - 0 1';
  expect(blunderWarning(fen, { from: 'b3', to: 'c4' })).toBeNull();
  expect(blunderWarning('7k/8/8/3p4/2B5/1P6/8/4K3 w - - 0 1',
    { from: 'b3', to: 'b4' })).toBeNull(); // Ya estaba atacado por un peón de menor valor.
  expect(blunderWarning('2r4k/8/8/8/2B5/1P6/8/4K3 w - - 0 1',
    { from: 'b3', to: 'b4' })).toContain('alfil');
});

it('el radar incluye todos los ataques sin defensa y solo cambios favorables con defensa', () => {
  const fen = '2r4k/8/8/3p4/2B5/8/8/4K3 w - - 0 1';
  const pawn = { from: 'd5', to: 'c4', color: 'threat' };
  expect(threats(fen, 'w')).toEqual(expect.arrayContaining([pawn, { ...pawn, from: 'c8' }]));
  expect(threats(fen.replace('2B5/8', '2B5/1P6'), 'w')).toEqual([pawn]);
  expect(threats(fen, 'b')).toContainEqual({ ...pawn, from: 'c4', to: 'd5' });
  expect(threats(new ChessGame().fen, 'w')).toEqual([]);
});
