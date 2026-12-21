import { Chess, SQUARES, type Square } from 'chess.js';

export const levels = ['Colores', 'Diagonales', 'Rutas de caballo', 'Memoria'];
export const roundSize = 10;
export const passingScore = 8;
const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];
const delta = (a: string, b: string, i: number) => Math.abs(a.charCodeAt(i) - b.charCodeAt(i));
const jumps = new Map(SQUARES.map(a => [a, SQUARES.filter(b => delta(a,b,0) * delta(a,b,1) === 2)]));

export function squareColorQuestion(square = pick(SQUARES), en = false) {
  const choices = en ? ['light', 'dark'] : ['clara', 'oscura'];
  const answer = (square.charCodeAt(0) + Number(square[1])) % 2 ? choices[0] : choices[1];
  return { prompt: en ? `What color is ${square}?` : '¿De qué color es ' + square + '?', answer, choices };
}

export function sameDiagonal(a: Square, b: Square) {
  return a !== b && delta(a,b,0) === delta(a,b,1);
}

function distances(start: Square) {
  const queue = [start];
  const result = new Map([[start, 0]]);
  for (const square of queue) {
    for (const next of jumps.get(square)!) {
      if (result.has(next)) continue;
      result.set(next, result.get(square)! + 1);
      queue.push(next);
    }
  }
  return result;
}

export function knightDistance(a: Square, b: Square) {
  return distances(a).get(b)!;
}

// La ruta contiene las casillas de llegada, sin repetir el origen.
export function validRoute(a: Square, b: Square, route: string[]) {
  return route.length === knightDistance(a,b) && (route.at(-1) ?? a) === b &&
    route.every((to,i) => jumps.get((route[i-1] ?? a) as Square)?.includes(to as Square));
}

function memoryQuestion(en: boolean) {
  const game = new Chess();
  game.clear();
  game.put({ type: 'k', color: 'w' }, 'g1');
  game.put({ type: 'k', color: 'b' }, 'b8');
  const pieces = en ? { b: 'white bishop', n: 'black knight', r: 'white rook', q: 'black queen' } : { b: 'alfil blanco', n: 'caballo negro', r: 'torre blanca', q: 'dama negra' };
  const types = Object.keys(pieces) as (keyof typeof pieces)[];
  const count = pick([1,2,3]);
  let square: Square = 'a1';
  let piece = '';
  for (let i = 0; i < count; i++) {
    const type = pick(types);
    types.splice(types.indexOf(type), 1);
    piece = pieces[type];
    const color = type === 'b' || type === 'r' ? 'w' : 'b';
    square = pick(SQUARES.filter(s => {
      if (game.get(s)) return false;
      game.put({ type, color }, s);
      const safe = !game.isAttacked('b8','w') && !game.isAttacked('g1','b');
      game.remove(s);
      return safe;
    }));
    game.put({ type, color }, square);
  }
  const fen = game.fen();
  const article = /blanca|negra/.test(piece) ? 'la' : 'el';
  return Math.random() < .5
    ? { fen, prompt: en ? `Where is the ${piece}?` : '¿Dónde está ' + article + ' ' + piece + '?', answer: square }
    : { fen, prompt: en ? `Which piece is on ${square}?` : '¿Qué pieza está en ' + square + '?', answer: piece, choices: Object.values(pieces) };
}

export interface Question {
  prompt: string;
  answer: string;
  choices?: string[];
  fen?: string;
  route?: { start: Square; end: Square; length: number };
}

export function question(level: number, index: number, en = false): Question {
  const start = pick(SQUARES);
  if (level === 1) return squareColorQuestion(start, en);
  if (level === 2) {
    const yes = Math.random() < .5;
    const end = pick(SQUARES.filter(s => s !== start && sameDiagonal(start,s) === yes));
    if (en) return { prompt: `Are ${start} and ${end} on the same diagonal?`, answer: yes ? 'Yes' : 'No', choices: ['Yes', 'No'] };
    return { prompt: '¿Están ' + start + ' y ' + end + ' en la misma diagonal?',
      answer: yes ? 'Sí' : 'No', choices: ['Sí','No'] };
  }
  if (level === 3) {
    const length = pick([1,2,3]);
    const map = distances(start);
    const end = pick(SQUARES.filter(s => map.get(s) === length));
    const path = ' de ' + start + ' a ' + end;
    if (index % 2 === 0) return { prompt: en ? `How many knight moves from ${start} to ${end}?` : '¿Cuántos saltos necesita un caballo' + path + '?',
      answer: String(length), choices: ['1','2','3'] };
    const steps: Square[] = [];
    let current = end;
    while (current !== start) {
      steps.unshift(current);
      current = jumps.get(current)!.find(s => map.get(s) === map.get(current)! - 1)!;
    }
    return { prompt: en ? `Find a shortest knight route from ${start} to ${end}. Include the destination.` : 'Traza una ruta mínima de caballo' + path + '. Incluye el destino.',
      answer: steps.join(' → '), route: { start, end, length } };
  }
  return memoryQuestion(en);
}
