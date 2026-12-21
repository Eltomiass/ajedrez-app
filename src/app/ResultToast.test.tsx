// @vitest-environment jsdom
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ResultBoard } from './ResultToast';
import { rivalLine } from './rivalLines';

it('ofrece dos frases distintas por rival, resultado e idioma', () => {
  const random = vi.spyOn(Math, 'random');
  try {
    for (const rival of [1,2,3,4,5,6,7,8,'maia'] as const) {
      for (const outcome of ['win','loss','draw'] as const) {
        for (const lang of ['en','es'] as const) {
          random.mockReturnValueOnce(0).mockReturnValueOnce(.99);
          const first = rivalLine(rival, outcome, lang);
          const second = rivalLine(rival, outcome, lang);
          expect(first.trim()).toBeTruthy();
          expect(second.trim()).toBeTruthy();
          expect(first).not.toBe(second);
        }
      }
    }
  } finally { random.mockRestore(); }
});

it('muestra el aviso seis segundos o hasta tocarlo y mantiene el resultado', () => {
  vi.useFakeTimers();
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = (finished: boolean) => flushSync(() => root.render(
    <ResultBoard userColor="b" rival={3} status={finished ? { kind: 'checkmate', winner: 'b' } : { kind: 'playing' }}>
      <div />
    </ResultBoard>,
  ));
  const toast = () => host.querySelector<HTMLButtonElement>('.result-toast');
  try {
    render(false);
    expect(toast()).toBeNull();
    render(true);
    expect(toast()?.textContent).toContain('Arlong');
    flushSync(() => vi.advanceTimersByTime(5999));
    expect(toast()).toBeTruthy();
    flushSync(() => vi.advanceTimersByTime(1));
    expect(toast()).toBeNull();
    expect(host.textContent).toBe('Resultado: ¡Ganaste! (jaque mate)');
    render(false);
    render(true);
    flushSync(() => toast()!.click());
    expect(toast()).toBeNull();
    expect(host.textContent).toBe('Resultado: ¡Ganaste! (jaque mate)');
  } finally {
    root.unmount();
    vi.useRealTimers();
  }
});
