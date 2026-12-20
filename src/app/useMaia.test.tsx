// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { MaiaLoadState } from './engineService';
import { MaiaLoadNotice } from './MaiaLoadNotice';
import { useMaiaPrediction } from './useMaia';

const service = vi.hoisted(() => {
  let state: MaiaLoadState = { status: 'idle' };
  const listeners = new Set<() => void>();
  function publish(next: MaiaLoadState) {
    state = next;
    listeners.forEach(listener => listener());
  }
  return {
    predict: vi.fn(), loadMaia: vi.fn(async () => publish({ status: 'ready' })), publish,
    maiaLoadState: () => state,
    onMaiaLoadState: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
});

vi.mock('./engineService', () => ({ ...service, getMaia: () => ({ predict: service.predict }) }));

function View({ fen }: { fen: string }) {
  const { prediction } = useMaiaPrediction(fen, { enabled: true, elo: 1200, priorFens: ['inicio'] });
  return <><MaiaLoadNotice />{prediction?.fen}</>;
}

it('muestra el progreso, permite reintentar e ignora respuestas antiguas', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const node = document.createElement('div');
  const root = createRoot(node);
  const { publish, predict, loadMaia } = service;
  try {
    publish({ status: 'loading', total: 10, loaded: 4 });
    await act(async () => root.render(<View fen="primera" />));
    expect(node.textContent).toContain('40 %');
    await act(async () => publish({ status: 'error', message: 'Sin conexión' }));
    expect(node.textContent).toContain('Sin conexión');
    let finish!: () => void;
    predict.mockImplementationOnce(() => new Promise(resolve => {
      finish = () => resolve({ fen: 'primera' });
    })).mockResolvedValue({ fen: 'segunda' });
    await act(async () => node.querySelector('button')!.click());
    expect(loadMaia).toHaveBeenCalledOnce();
    expect(predict).toHaveBeenCalledWith('primera', { elo: 1200, priorFens: ['inicio'] });
    await act(async () => root.render(<View fen="segunda" />));
    await act(async () => finish());
    expect(node.textContent).toBe('segunda');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
