import { BOT_LEVELS } from '../engine/bot';
import type { SavedGame } from '../storage';

type Match = Pick<SavedGame, 'source' | 'sourceInfo' | 'userColor' | 'createdAt' | 'result'>;

export function bountyHistory(games: readonly Match[]) {
  let rating = 800;
  const history = [rating];
  for (const game of [...games].sort((a, b) => a.createdAt - b.createdAt)) {
    const { sourceInfo: info, userColor, result } = game;
    if (game.source !== 'local' || info?.mode !== 'bot' || !userColor || result === '*') continue;
    const level = BOT_LEVELS.find(l => l.level === Number(info.level));
    const rival = Number(info.engine === 'maia' ? info.maiaElo : level?.elo.match(/\d+/)?.[0]);
    if (!(rival > 0 && Number.isFinite(rival))) continue;
    const score = result === '1/2-1/2' ? .5 : Number(result === (userColor === 'w' ? '1-0' : '0-1'));
    const expected = 1 / (1 + 10 ** ((rival - rating) / 400));
    rating += 32 * (score - expected);
    history.push(Math.round(rating));
  }
  const current = Math.round(rating);
  return { history, rating: current, best: Math.max(...history), berries: current * 1_000_000 };
}
