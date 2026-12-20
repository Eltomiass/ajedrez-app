// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { TIME_CONTROLS } from '../game/clock';
import { deleteSetting, listGames, setSetting } from '../storage';
import { ThemeProvider } from '../themes';
import { GamePage } from './GamePage';
import { HomeContext } from './Logo';

it('llama al inicio al pulsar el logo del tablero', async () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const onHome = vi.fn();
  try {
    root.render(
      <HomeContext value={onHome}>
        <ThemeProvider>
          <GamePage links={null} onShowGames={vi.fn()} onShowAppearance={vi.fn()} onReview={vi.fn()} />
        </ThemeProvider>
      </HomeContext>,
    );
    const logo = await vi.waitFor(() => {
      const button = host.querySelector<HTMLButtonElement>('header button[aria-label="Ir al inicio"]');
      if (!button) throw new Error('Falta el logo');
      return button;
    });
    logo.click();
    expect(onHome).toHaveBeenCalledOnce();
  } finally {
    root.unmount();
  }
});

const engine = vi.hoisted(() => ({ stop: vi.fn(), reply: vi.fn() }));
vi.mock('./engineService', () => ({ getEngine: () => engine, releaseEngine: vi.fn() }));
vi.mock('../engine/bot', async importOriginal => ({
  ...await importOriginal<typeof import('../engine/bot')>(),
  botMove: engine.reply,
}));

it('bloquea el turno rival, cancela al deshacer e ignora respuestas tardías', async () => {
  await setSetting('currentGameMode', { mode: 'bot', userColor: 'w', level: 2, timeControl: TIME_CONTROLS[0].label });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const click = (square: string) => flushSync(() => host.querySelector<HTMLButtonElement>(`[data-square="${square}"]`)!.click());
  const back = () => flushSync(() => Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'Deshacer')!.click());
  let answer!: (uci: string) => void;
  engine.reply.mockImplementation(() => new Promise<string>(resolve => { answer = resolve; }));
  try {
    root.render(<ThemeProvider><GamePage links={null} onShowGames={vi.fn()} onShowAppearance={vi.fn()} onReview={vi.fn()} /></ThemeProvider>);
    await vi.waitFor(() => expect(host.querySelector('.board')).toBeTruthy());
    click('e2');
    click('e4');
    expect(host.textContent).toContain('La máquina está pensando');
    expect(host.querySelector('.clock.active')?.textContent).toContain('negras');
    click('e7');
    expect(host.querySelector('.target')).toBeNull();
    await vi.waitFor(() => expect(engine.reply).toHaveBeenCalledOnce(), { timeout: 2000 });
    back();
    expect(engine.stop).toHaveBeenCalled();
    answer('e7e5');
    await Promise.resolve();
    expect(host.querySelector('.moves li')).toBeNull();
    expect(host.querySelector('.clock.active')).toBeNull();
    engine.reply.mockResolvedValue('e7e5');
    click('e2');
    click('e4');
    await vi.waitFor(async () => expect((await listGames())[0].moves).toEqual(['e2e4', 'e7e5']), { timeout: 2000 });
    back();
    expect(host.querySelector('.moves li')).toBeNull();
  } finally {
    root.unmount();
    host.remove();
  }
});


it('termina por tiempo, guarda el resultado y bloquea el tablero', async () => {
  await deleteSetting('currentGameId');
  await setSetting('currentGameMode', { mode: 'local', timeControl: TIME_CONTROLS[0].label });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const click = (square: string) => flushSync(() => host.querySelector<HTMLButtonElement>(`[data-square="${square}"]`)!.click());
  try {
    root.render(<ThemeProvider><GamePage links={null} onShowGames={vi.fn()} onShowAppearance={vi.fn()} onReview={vi.fn()} /></ThemeProvider>);
    await vi.waitFor(() => expect(host.querySelector('.board')).toBeTruthy());
    click('e2');
    click('e4');
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 61000);
    await vi.waitFor(() => expect(host.textContent).toContain('Se acabó el tiempo — ganan las blancas'));
    expect((await listGames()).some(g => g.termination === 'tiempo' && g.result === '1-0')).toBe(true);
    click('e7');
    expect(host.querySelector('.target')).toBeNull();
  } finally {
    vi.restoreAllMocks();
    root.unmount();
    host.remove();
  }
});
