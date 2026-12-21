// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from '../themes';
import { BlindfoldPage } from './BlindfoldPage';
import { speak } from './speech';

vi.mock('./blindfoldDeps', () => ({
  createBlindfoldDeps: async () => ({
    coachName: 'Profesor clásico',
    evaluate: async () => ({ whiteWin: 50, bestUci: 'e2e4' }),
    rivalMove: async () => 'e7e5',
  }),
}));
vi.mock('./speech', () => ({
  speak: vi.fn(async () => {}),
  stopSpeaking: async () => {},
  listen: async () => 'e cuatro',
}));

it('dicta una jugada, lee las respuestas en orden y oculta el tablero tras cuatro segundos', async () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const click = (text: string) => [...host.querySelectorAll('button')].find(b => b.textContent === text)!.click();
  try {
    flushSync(() => root.render(<ThemeProvider><BlindfoldPage onBack={vi.fn()} /></ThemeProvider>));
    click('Empezar');
    await vi.waitFor(() => expect(host.querySelector('.coach')).toBeTruthy());
    click('🎤');
    await vi.waitFor(() => expect(host.querySelector('.rival')).toBeTruthy());
    expect(host.querySelector('.you')?.textContent).toContain('e cuatro');
    const replies = [...host.querySelectorAll('article:not(.you)')].map(m => m.lastChild?.textContent);
    expect(vi.mocked(speak).mock.calls.map(([text]) => text)).toEqual(replies);
    vi.useFakeTimers();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    await act(async () => click('Espiar 👀'));
    expect(host.querySelectorAll('.square')).toHaveLength(64);
    expect(host.querySelector('.blind-stats')?.textContent).toContain('1Espiadas');
    await act(async () => { await vi.advanceTimersByTimeAsync(3999); });
    expect(host.querySelector('.peek-badge')?.textContent).toContain('1 s');
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(host.querySelector('.peek-badge')).toBeNull();
    expect(host.querySelector('.blind-board')).not.toBeNull();
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    root.unmount();
  }
});
