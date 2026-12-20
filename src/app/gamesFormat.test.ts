import { expect, it } from 'vitest';
import { fullMoveCount, pgnFileName, resultLabel } from './gamesFormat';

it('traduce todos los resultados', () => {
  expect(resultLabel('1-0')).toBe('Ganan las blancas');
  expect(resultLabel('0-1')).toBe('Ganan las negras');
  expect(resultLabel('1/2-1/2')).toBe('Tablas');
  expect(resultLabel('*')).toBe('En curso');
});

it('cuenta la última jugada aunque falte la respuesta de las negras', () => {
  expect(fullMoveCount([])).toBe(0);
  expect(fullMoveCount(['e2e4'])).toBe(1);
  expect(fullMoveCount(['e2e4', 'e7e5'])).toBe(1);
  expect(fullMoveCount(['e2e4', 'e7e5', 'g1f3'])).toBe(2);
});

it('usa la fecha local con ceros y los seis primeros caracteres del identificador', () => {
  const createdAt = new Date(2026, 0, 3, 23, 59).getTime();
  expect(pgnFileName({ createdAt, id: 'abcdef12-3456' })).toBe('partida-2026-01-03-abcdef.pgn');
});
