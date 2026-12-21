import { ChessGame } from '../game';
import type { SavedGame } from '../storage';
import type { Exercise } from '../teacher';

export interface Puzzle {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  themes: string[];
}
export interface PuzzleSource { loadPuzzles(): Promise<Puzzle[]> }

const rank = (file: number, piece: string) => (file || '') + piece + (7 - file || '');
export const starter: Puzzle[] = Array.from({ length: 15 }, (_, i) => {
  const file = 'abcdefghabcdefg'[i];
  const capture = i < 8;
  const left = i >= 13;
  const pawn = left ? 'a' : 'h';
  return {
    id: 'starter-' + i, rating: 400 + i * 25,
    themes: [capture ? 'hangingPiece' : 'mateIn1'],
    fen: capture
      ? '6k1/8/' + rank(i, 'q') + '/8/8/8/' + rank(i, 'R') + '/' + rank(i === 7 ? 6 : i+1, 'K') + ' b - - 0 1'
      : (left ? '1k6/ppp5/p7' : '6k1/5ppp/7p') + '/8/8/8/' +
        rank(i - 8, 'R') + '/4K3 b - - 0 1',
    moves: capture ? [file+'6'+file+'4', file+'2'+file+'4']
      : [pawn+'6'+pawn+'5', file+'2'+file+'8'],
  };
});

export function personalPuzzles(errors: Exercise[], games: SavedGame[]): Puzzle[] {
  const byId = new Map(games.map(g => [g.id, g]));
  return errors.flatMap(e => {
    const g = byId.get(e.gameId);
    if (!g || e.ply < 2) return [];
    try {
      const fen = ChessGame.fromUciMoves(g.moves.slice(0, e.ply - 2), g.startFen).fen;
      const first = g.moves[e.ply - 2];
      if (ChessGame.fromUciMoves([first], fen).fen !== e.fen) return [];
      return [{ id: 'own-'+e.id, fen, moves: [first, e.solutions[0]],
        rating: 800 + e.box * 50, themes: [e.motif ?? 'personal'] }];
    } catch { return []; }
  });
}

// Vite convierte esta coincidencia en import('../data/puzzles.json') solo si existe.
const files = import.meta.glob<Puzzle[]>('../data/puzzles.json', { import: 'default' });
export async function loadPuzzles(errors: Exercise[] = [], games: SavedGame[] = []): Promise<Puzzle[]> {
  try {
    const data = await files['../data/puzzles.json']?.();
    if (Array.isArray(data) && data.length) return data;
  } catch { /* El paquete puede no estar disponible sin conexión. */ }
  return [...starter, ...personalPuzzles(errors, games)];
}

export function puzzleStep(p: Puzzle, index: number, move: string) {
  const correct = p.moves[index] === move;
  return { correct, done: !correct || index + 2 >= p.moves.length, next: index + 2 };
}

export function rushStep(score: number, lives: number, correct: boolean) {
  return { score: score + Number(correct), lives: lives - Number(!correct) };
}

export function secondsLeft(end: number, now: number) {
  return Math.max(0, Math.ceil((end - now) / 1000));
}
