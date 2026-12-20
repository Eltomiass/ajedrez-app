import { expect, it } from 'vitest';
import { graphX, graphY, plyAt } from './graph';

it('ubica la ventaja blanca arriba y la igualdad en el centro', () => {
  expect([0, 50, 100].map(graphY)).toEqual([100, 50, 0]);
});

it('mantiene la escala durante el progreso y sin jugadas', () => {
  expect(graphX(0, 0)).toBe(0);
  expect(graphX(2, 8)).toBe(100);
  expect(graphX(8, 8)).toBe(400);
});

it('redondea al punto más cercano dentro de la partida', () => {
  expect([-.1, .37, 1.1].map(f => plyAt(f, 8))).toEqual([0, 3, 8]);
});
