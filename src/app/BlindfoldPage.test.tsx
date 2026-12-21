// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from '../themes';
import { BlindfoldPage } from './BlindfoldPage';
import { setVoiceLang, speak } from './speech';

vi.mock('./blindfoldDeps', () => ({
  createBlindfoldDeps: async () => ({
    coachName: 'Profesor clásico',
    evaluate: async () => ({ whiteWin: 50, bestUci: 'e2e4' }),
    rivalMove: async () => 'e7e5',
  }),
}));
vi.mock('./speech', () => ({
  setVoiceLang: vi.fn(),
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

it('guarda el idioma y muestra la derrota ante Maia al rendirse en inglés', async () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const click = (text: string) => [...host.querySelectorAll('button')].find(b => b.textContent === text)!.click();
  try {
    flushSync(() => root.render(<ThemeProvider><BlindfoldPage onBack={vi.fn()} /></ThemeProvider>));
    expect(setVoiceLang).toHaveBeenLastCalledWith('es-MX');
    const select = host.querySelector('select')!;
    select.value = 'en';
    flushSync(() => select.dispatchEvent(new Event('change', { bubbles: true })));
    expect(localStorage.getItem('blindfold-lang')).toBe('en');
    expect(setVoiceLang).toHaveBeenLastCalledWith('en-US');
    click('Start');
    await vi.waitFor(() => expect(host.querySelector('input[placeholder="Move or command"]')).toBeTruthy());
    click('Resign');
    await vi.waitFor(() => expect(host.querySelector('.result-toast')?.textContent).toContain('Maia'));
    expect(host.querySelector('.result-line')?.textContent).toBe('Result: You lost (by resignation)');
    expect(host.querySelector('[role=log]')?.textContent).not.toContain('You resigned');
  } finally {
    localStorage.removeItem('blindfold-lang');
    root.unmount();
  }
});
