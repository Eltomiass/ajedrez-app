// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ChessGame } from '../game';
import { listExercises, saveExercises } from '../storage';
import { ThemeProvider } from '../themes';
import { ExercisesPage } from './ExercisesPage';

it('permite reintentar, muestra la flecha al segundo fallo y abre la partida en esa jugada', async () => {
  await saveExercises([{
    id: 'p:1', gameId: 'p', ply: 1, fen: new ChessGame().fen, color: 'w', solutions: ['e2e4'],
    bestSan: 'e4', bestLineSan: ['e4', 'e5'], playedSan: 'f3', classification: 'error',
    explanation: 'Ocupa el centro.', createdAt: 0, box: 2, due: 0, attempts: 2, correct: 2,
  }]);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const review = vi.fn();
  const button = (text: string) => Array.from(host.querySelectorAll('button')).find(b => b.textContent === text);
  const click = (square: string) => flushSync(() => host.querySelector<HTMLButtonElement>(`[data-square="${square}"]`)!.click());
  try {
    root.render(<ThemeProvider><ExercisesPage onBack={vi.fn()} onReview={review} /></ThemeProvider>);
    await vi.waitFor(() => expect(button('Empezar')).toBeTruthy());
    flushSync(() => button('Empezar')!.click());
    click('f2');
    click('f3');
    expect(host.textContent).toContain('Inténtalo');
    expect(host.querySelector('.board-arrows')).toBeNull();
    click('g2');
    click('g4');
    expect(host.querySelector('.board-arrows')).toBeTruthy();
    expect(host.textContent).toContain('Ocupa el centro.');
    await vi.waitFor(() => expect(button('Siguiente')?.disabled).toBe(false));
    expect((await listExercises())[0]).toMatchObject({ attempts: 3, correct: 2, box: 0 });
    button('Ver partida')!.click();
    expect(review).toHaveBeenCalledWith('p', 1);
  } finally {
    root.unmount();
    host.remove();
  }
});
