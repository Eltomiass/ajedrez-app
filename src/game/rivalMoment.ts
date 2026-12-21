import { materialBalance } from './tactics';
import type { Color, PlayedMove } from './types';

export const moments = ['capture', 'loss', 'check', 'ahead', 'behind', 'slow'] as const;
export type Moment = typeof moments[number];

export function moveMoment(before: string, move: PlayedMove, user: Color): Moment | undefined {
  const mine = move.color !== user;
  if (mine && move.san.endsWith('+')) return 'check';
  if (!move.captured && !move.promotion) return;
  const previous = materialBalance(before, user);
  const next = materialBalance(move.fenAfter, user);
  if (next >= 4 && previous < 4) return 'behind';
  if (next <= -4 && previous > -4) return 'ahead';
  if (move.captured) return mine ? 'capture' : 'loss';
}
