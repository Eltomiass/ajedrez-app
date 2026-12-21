import { expect, it } from 'vitest';
import { BOT_LEVELS } from '../engine/bot';
import { ChessGame } from '../game';
import { moments, moveMoment } from '../game/rivalMoment';
import { chatterLine } from './rivalChatter';

it('cada rival tiene seis frases propias', () => {
  const rivals = [...BOT_LEVELS.map(level => level.level), 'maia' as const];
  const lines = rivals.flatMap(rival => moments.map(moment => chatterLine(rival, moment)));
  expect(lines.every(line => line.trim().length && line.length <= 60)).toBe(true);
  expect(new Set(lines).size).toBe(54);
});

it('comenta desde el punto de vista del rival', () => {
  const game = ChessGame.fromUciMoves(['e2e4', 'd7d5']);
  const before = game.fen;
  const move = game.play({ from: 'e4', to: 'd5' })!;
  expect(moveMoment(before, move, 'b')).toBe('capture');
  expect(moveMoment(before, move, 'w')).toBe('loss');
  expect(moveMoment(before, { ...move, san: 'exd5+' }, 'b')).toBe('check');
  const equal = 'r7/7k/8/8/8/8/8/R6K w - - 0 1';
  const capture = new ChessGame(equal).play({ from: 'a1', to: 'a8' })!;
  expect(moveMoment(equal, capture, 'w')).toBe('behind');
  expect(moveMoment(equal, capture, 'b')).toBe('ahead');
});
