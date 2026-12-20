import { expect, it } from 'vitest';
import { squareCenter } from './geometry';

it('centra las flechas desde ambos lados', () => {
  expect(squareCenter('a1', 'w')).toEqual({ x: .5, y: 7.5 });
  expect(squareCenter('a1', 'b')).toEqual({ x: 7.5, y: .5 });
  expect(squareCenter('e4', 'w')).toEqual({ x: 4.5, y: 4.5 });
  expect(squareCenter('e4', 'b')).toEqual({ x: 3.5, y: 3.5 });
});
