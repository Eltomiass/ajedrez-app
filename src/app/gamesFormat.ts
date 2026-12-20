import type { SavedGame } from '../storage';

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
