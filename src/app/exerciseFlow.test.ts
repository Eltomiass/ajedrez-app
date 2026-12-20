import { expect, it } from 'vitest';
import type { Exercise } from '../teacher';
import { attempt, dueLabel } from './exerciseFlow';

const ex: Exercise = {
  id: 'x', gameId: '1', ply: 1, fen: '', color: 'w', solutions: ['e2e4', 'd2d4'],
  bestSan: 'e4', bestLineSan: ['e4'], playedSan: 'f3', classification: 'error',
  explanation: '', createdAt: 0, box: 1, due: 0, attempts: 1, correct: 1,
};

it('acepta alternativas al primer intento y avanza de caja', () => {
  const { updated } = attempt(ex, 'd2d4', false, 0);
  expect(updated).toMatchObject({ box: 2, attempts: 2, correct: 2 });
  expect(dueLabel(updated!.due, 0)).toBe('Vuelve en 3 días');
});

it('solo registra un intento al finalizar y exige acertar a la primera', () => {
  expect(attempt(ex, 'f2f3', false).updated).toBeNull();
  for (const move of ['e2e4', 'f2f3']) {
    const { solved, updated } = attempt(ex, move, true, 0);
    expect(solved).toBe(move === 'e2e4');
    expect(updated).toMatchObject({ box: 0, attempts: 2, correct: 1 });
    expect(dueLabel(updated!.due, 0)).toBe('Vuelve en 10 minutos');
    expect(dueLabel(updated!.due, 600000)).toBe('Pendiente');
  }
});


it('indica las horas restantes durante el último día', () => {
  expect(dueLabel(3600000, 0)).toBe('Vuelve en 1 hora');
  expect(dueLabel(7200000, 0)).toBe('Vuelve en 2 horas');
});
