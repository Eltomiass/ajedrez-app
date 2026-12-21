// @vitest-environment jsdom
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { chatterLine } from './rivalChatter';
import { useRivalChatter } from './useRivalChatter';

it('oculta a los cuatro segundos, respeta ocho entre frases y avisa al superar cuarenta', () => {
  vi.useFakeTimers();
  const host = document.createElement('div');
  const root = createRoot(host);
  function Bubble() {
    const { line, speak } = useRivalChatter(2, true, 'posición', 1);
    return <button onClick={() => speak('check')}>{line}</button>;
  }
  const wait = (ms: number) => flushSync(() => { vi.advanceTimersByTime(ms); });
  const speak = () => flushSync(() => host.querySelector('button')!.click());
  try {
    flushSync(() => root.render(<Bubble />));
    speak();
    expect(host.textContent).toBe(chatterLine(2, 'check'));
    wait(4000);
    speak();
    expect(host.textContent).toBe('');
    wait(4000);
    speak();
    expect(host.textContent).toBe(chatterLine(2, 'check'));
    wait(32000);
    expect(host.textContent).toBe('');
    wait(1);
    expect(host.textContent).toBe(chatterLine(2, 'slow'));
  } finally {
    root.unmount();
    vi.useRealTimers();
  }
});
