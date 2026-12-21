import { Chess, SQUARES } from 'chess.js';
import { expect, it } from 'vitest';
import { knightDistance, question, sameDiagonal, squareColorQuestion, validRoute } from './drills';

it('alterna colores y reconoce las dos diagonales', () => {
  expect(squareColorQuestion('a1').answer).toBe('oscura');
  expect(squareColorQuestion('h1').answer).toBe('clara');
  expect(sameDiagonal('c1','h6')).toBe(true);
  expect(sameDiagonal('a8','h1')).toBe(true);
  expect(sameDiagonal('c1','h5')).toBe(false);
});
it('cuenta saltos mínimos incluso en las esquinas', () => {
  expect(knightDistance('a1','a1')).toBe(0);
  expect(knightDistance('a1','h8')).toBe(6);
  expect(knightDistance('a1','b2')).toBe(4);
  expect(validRoute('a1','d4',['c2','d4'])).toBe(true);
  expect(validRoute('a1','d4',['b3','d4'])).toBe(true);
  expect(validRoute('a1','d4',['b2','d4'])).toBe(false);
  expect(validRoute('a1','d4',['c2','a1'])).toBe(false);
  expect(validRoute('a1','c2',['c2','a1','c2'])).toBe(false);
});
it('genera rutas alcanzables y posiciones pequeñas con respuestas verificables', () => {
  for (let i=0; i<30; i++) {
    const q = question(3,1);
    const { start, end, length } = q.route!;
    expect([1,2,3]).toContain(length);
    expect(validRoute(start,end,q.answer.split(' → '))).toBe(true);
    const memory = question(4,i);
    const game = new Chess(memory.fen);
    expect([3,4,5]).toContain(SQUARES.filter(s => game.get(s)).length);
    const square = SQUARES.find(s => s === memory.answer || memory.prompt.includes(' '+s+'?'));
    expect(game.get(square!)).toBeTruthy();
  }
});
