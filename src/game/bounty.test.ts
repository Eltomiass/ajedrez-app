import { expect, it } from 'vitest';
import { bountyHistory } from './bounty';

const win = {
  source: 'local', createdAt: 1, userColor: 'b', result: '0-1',
  sourceInfo: { mode: 'bot', engine: 'stockfish', level: '3' },
} as const;

it('empieza en 800 e ignora partidas locales, importadas y sin terminar', () => {
  expect(bountyHistory([
    { ...win, source: 'pgn' }, { ...win, source: 'chesscom' }, { ...win, result: '*' },
    { ...win, sourceInfo: { mode: 'local' } },
  ])).toEqual({ rating: 800, history: [800], best: 800, berries: 800000000 });
});

it('aplica K=32 por fecha, conserva la mejor marca y distingue Maia y niveles', () => {
  const loss = { ...win, createdAt: 2, userColor: 'w' as const };
  expect(bountyHistory([loss, win])).toEqual({ history: [800, 816, 799], best: 816, rating: 799, berries: 799000000 });
  const draw = { ...win, result: '1/2-1/2' as const };
  expect(bountyHistory([{ ...draw, sourceInfo: { ...win.sourceInfo, level: '4' } }]).rating).toBe(808);
  expect(bountyHistory([{ ...draw, sourceInfo: { ...win.sourceInfo, engine: 'maia', maiaElo: '1200' } }]).rating).toBe(813);
});
