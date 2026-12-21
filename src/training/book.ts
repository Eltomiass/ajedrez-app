import { ChessGame, STANDARD_START_FEN } from '../game';
import type { SavedGame } from '../storage';
import { BOX_INTERVAL_DAYS } from '../teacher/exercises';

export const slots = ['Con blancas', 'Contra 1.e4', 'Contra 1.d4'];
export const openings = [
  ['Italiana','Apunta a f7 con el alfil y prepara el enroque.','e2e4 e7e5 g1f3 b8c6 f1c4 f8c5'],
  ['Española','Presiona al caballo que defiende e5.','e2e4 e7e5 g1f3 b8c6 f1b5 a7a6'],
  ['Sistema Londres','Saca el alfil antes de cerrar el centro con e3.','d2d4 d7d5 c1f4 g8f6 e2e3 e7e6'],
  ['Gambito de dama','Ofrece el peón de c para dominar el centro.','d2d4 d7d5 c2c4 e7e6 b1c3 g8f6'],
  ['Siciliana','Ataca d4 desde el flanco de dama.','e2e4 c7c5 g1f3 d7d6 d2d4 c5d4'],
  ['Francesa','Rompe la cadena blanca con c5.','e2e4 e7e6 d2d4 d7d5 e4e5 c7c5'],
  ['Caro-Kann','Sostén d5 con el peón de c.','e2e4 c7c6 d2d4 d7d5 b1c3 d5e4'],
  ['Defensa clásica','Ocupa e5 y protege el peón con el caballo.','e2e4 e7e5 g1f3 b8c6 f1c4 f8c5'],
  ['Eslava','Defiende d5 sin encerrar al alfil de c8.','d2d4 d7d5 c2c4 c7c6 g1f3 g8f6'],
  ['India de rey','Coloca el alfil en g7 y prepara e5.','d2d4 g8f6 c2c4 g7g6 b1c3 f8g7'],
  ['Gambito de dama rehusado','Mantén el centro y desarrolla el caballo.','d2d4 d7d5 c2c4 e7e6 b1c3 g8f6'],
  ['Nimzoindia','Clava el caballo que controla e4.','d2d4 g8f6 c2c4 e7e6 b1c3 f8b4'],
].map(([name, plan, line], id) => ({ name, plan, moves: line.split(' '), id, slot: Math.floor(id/4) }));

export type Tree = Record<string,string>;
export interface Card { box: number; due: number }
export interface Book {
  selected: number[];
  trees: Record<number,Tree>;
  cards: Record<string,Card>;
}
export const initialBook: Book = { selected: [0,4,8], trees: {}, cards: {} };
export function treeFor(book: Book, id: number): Tree {
  if (book.trees[id]) return book.trees[id];
  const { moves, slot } = openings[id];
  return Object.fromEntries(moves.flatMap((move,i) =>
    i%2 === Number(slot>0) ? [[moves.slice(0,i).join(' '),move]] : []));
}

// Al sustituir una respuesta, sus continuaciones dejan de ser alcanzables.
export function addReply(tree: Tree, path: string[], reply: string): Tree {
  const key = path.join(' ');
  if (tree[key] === reply) return tree;
  const next = { ...tree };
  for (const k of Object.keys(next)) if (!key || k.startsWith(key+' ')) delete next[k];
  next[key] = reply;
  return next;
}

export function deck(book: Book, now: number) {
  return book.selected.flatMap(id => Object.entries(treeFor(book,id)).map(([key,move]) => {
    const uid = id+':'+key+':'+move;
    return { id, uid, path: key ? key.split(' ') : [], move, due: book.cards[uid]?.due ?? 0 };
  })).filter(c => c.due <= now).sort((a,b) => a.due-b.due);
}
export function grade(card: Card | undefined, correct: boolean, now: number): Card {
  const box = correct ? Math.min(5,(card?.box ?? 0)+1) : 0;
  return { box, due: now + (correct ? BOX_INTERVAL_DAYS[box]*86400000 : 600000) };
}
export function spanish(san: string) {
  const letters: Record<string,string> = { N:'C', B:'A', R:'T', Q:'D', K:'R' };
  return san.replace(/[NBRQK]/g, c => letters[c]);
}
export function notation(path: string[], move: string) {
  const m = ChessGame.fromUciMoves([...path,move]).snapshot().lastMove!;
  return m.moveNumber + (m.color === 'w' ? '.' : '…') + spanish(m.san);
}

export function deviations(book: Book, games: SavedGame[]) {
  const groups = new Map<string,{ text: string; count: number; gameId: string; ply: number }>();
  for (const g of games) {
    if (!g.userColor || g.startFen !== STANDARD_START_FEN) continue;
    const slot = g.userColor === 'w' ? 0 : g.moves[0] === 'e2e4' ? 1 : g.moves[0] === 'd2d4' ? 2 : -1;
    if (slot < 0) continue;
    const tree = treeFor(book,book.selected[slot]);
    for (let i = Number(slot>0); i < g.moves.length; i+=2) {
      const path = g.moves.slice(0,i);
      const expected = tree[path.join(' ')];
      if (!expected) break;
      if (expected === g.moves[i]) continue;
      const key = path.concat(g.moves[i]).join(' ');
      const group = groups.get(key);
      if (group) group.count++;
      else groups.set(key, { text: 'jugaste '+notation(path,g.moves[i])+' en vez de '+notation(path,expected),
        count: 1, gameId: g.id, ply: i+1 });
      break;
    }
  }
  return [...groups.values()].sort((a,b) => b.count-a.count);
}
