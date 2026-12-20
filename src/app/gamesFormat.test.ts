import { expect, it } from 'vitest';
import { fullMoveCount, pgnFileName, playersLabel, resultLabel, timeClassLabel, userOutcome } from './gamesFormat';

it('interpreta el resultado desde ambos lados y distingue los datos ausentes', () => {
  expect(userOutcome('1-0', 'w')).toBe('win');
  expect(userOutcome('0-1', 'b')).toBe('win');
  expect(userOutcome('1-0', 'b')).toBe('loss');
  expect(userOutcome('0-1', 'w')).toBe('loss');
  expect(userOutcome('1/2-1/2', 'b')).toBe('draw');
  expect(userOutcome('1/2-1/2')).toBeUndefined();
  expect(userOutcome('*', 'w')).toBeUndefined();
});

it('traduce ritmos y muestra solo las puntuaciones disponibles', () => {
  expect(['bullet', 'blitz', 'rapid', 'daily', undefined].map(timeClassLabel))
    .toEqual(['bullet', 'blitz', 'rápida', 'diaria', undefined]);
  expect(playersLabel({ white: 'Ana', black: 'Luis', blackElo: 850 })).toBe('Ana vs Luis (850)');
});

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
