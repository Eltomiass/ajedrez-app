import type { SavedGame } from '../storage';

export function userOutcome(result: SavedGame['result'], color?: SavedGame['userColor']) {
  if (!color || result === '*') return undefined;
  if (result === '1/2-1/2') return 'draw';
  return (result === '1-0') === (color === 'w') ? 'win' : 'loss';
}

export function timeClassLabel(value?: string) {
  switch (value) {
    case 'rapid': return 'rápida';
    case 'daily': return 'diaria';
    default: return value;
  }
}

export function playersLabel({ white, black, whiteElo, blackElo }: Pick<SavedGame,
  'white' | 'black' | 'whiteElo' | 'blackElo'>) {
  const player = (name: string, elo?: number) => elo == null ? name : `${name} (${elo})`;
  return `${player(white, whiteElo)} vs ${player(black, blackElo)}`;
}

const dateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
export function gameDate(game: SavedGame) {
  return dateFormat.format(game.playedAt ?? game.createdAt);
}

export function resultLabel(result: SavedGame['result']) {
  return {
    '1-0': 'Ganan las blancas',
    '0-1': 'Ganan las negras',
    '1/2-1/2': 'Tablas',
    '*': 'En curso',
  }[result];
}

export function fullMoveCount(moves: readonly string[]) {
  return Math.ceil(moves.length / 2);
}

export function pgnFileName(saved: Pick<SavedGame, 'createdAt' | 'id'>) {
  const date = new Date(saved.createdAt);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `partida-${date.getFullYear()}-${month}-${day}-${saved.id.slice(0, 6)}.pgn`;
}
