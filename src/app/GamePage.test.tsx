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
import { NewGameDialog } from './NewGameDialog';
import { options } from './newGameOptions';

it('muestra ocho fichas de Stockfish y envía el nivel elegido al empezar', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const begin = vi.fn();
  const initial = options({ mode: 'bot', level: 2 });
  // jsdom no implementa showModal.
  HTMLDialogElement.prototype.showModal = vi.fn();
  try {
    flushSync(() => root.render(<NewGameDialog initial={initial} close={vi.fn()} begin={begin} />));
    const cards = host.querySelectorAll('[role="radiogroup"] label');
    expect(cards).toHaveLength(8);
    cards.forEach((card, index) => {
      expect(card.querySelector('img[alt=""]')).toBeTruthy();
      expect(card.textContent).toContain(`Nivel ${index + 1}`);
      expect(card.querySelector<HTMLInputElement>('input[type="radio"][name="level"]')?.checked).toBe(index === 1);
    });
    flushSync(() => cards[6].querySelector('img')!.click());
    expect(host.querySelector<HTMLInputElement>('input:checked')?.value).toBe('7');
    host.querySelector<HTMLButtonElement>('form button:last-child')!.click();
    expect(begin).toHaveBeenCalledWith({ ...initial, level: 7 });
  } finally {
    root.unmount();
    host.remove();
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  }
});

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
const maia = vi.hoisted(() => ({ move: vi.fn(), load: vi.fn(), state: { status: 'idle' } }));
vi.mock('./engineService', () => ({
  getEngine: () => engine, releaseEngine: vi.fn(),
  getMaia: () => maia, loadMaia: maia.load,
  maiaLoadState: () => maia.state, onMaiaLoadState: () => () => {},
}));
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
    const flip = Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'Girar tablero')!;
    flushSync(() => flip.click());
    expect(host.querySelector('.player-row')?.textContent).toMatch(/Buggy.*negras/);
    expect(host.querySelectorAll('.player-row')[1].textContent).toContain('blancas');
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
    // Espera el autoguardado antes de que la siguiente prueba borre la partida activa.
    await vi.waitFor(async () => expect((await listGames())[0].moves).toEqual([]));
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
    await vi.waitFor(() => expect(host.querySelector('.result-line')?.textContent).toBe('Resultado: Ganan las blancas (por tiempo)'));
    expect(host.querySelector('header [role=status]')?.textContent).toBe('');
    expect((await listGames()).some(g => g.termination === 'tiempo' && g.result === '1-0')).toBe(true);
    click('e7');
    expect(host.querySelector('.target')).toBeNull();
  } finally {
    vi.restoreAllMocks();
    root.unmount();
    host.remove();
  }
});

it('pasa el historial a Maia y conserva la partida al cambiar a Stockfish', async () => {
  await deleteSetting('currentGameId');
  await setSetting('currentGameMode', { mode: 'bot', engine: 'maia', userColor: 'w', maiaElo: 1400 });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const click = (square: string) => flushSync(() => host.querySelector<HTMLButtonElement>('[data-square="' + square + '"]')!.click());
  maia.move.mockResolvedValue('e7e5');
  maia.load.mockResolvedValueOnce(maia).mockRejectedValueOnce(new Error('Sin conexión'));
  engine.reply.mockResolvedValue('b8c6');
  try {
    root.render(<ThemeProvider><GamePage links={null} onShowGames={vi.fn()} onShowAppearance={vi.fn()} onReview={vi.fn()} /></ThemeProvider>);
    await vi.waitFor(() => expect(host.textContent).toContain('Maia (Elo 1400)'));
    click('e2');
    click('e4');
    await vi.waitFor(() => expect(host.querySelector('.moves')?.textContent).toContain('e5'), { timeout: 2000 });
    const saved = (await listGames())[0];
    expect(maia.move).toHaveBeenCalledWith(expect.any(String), { elo: 1400, oppoElo: 1400, priorFens: [saved.startFen] });
    click('g1');
    click('f3');
    await vi.waitFor(() => expect(host.textContent).toContain('Jugar contra Stockfish'), { timeout: 2000 });
    Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'Jugar contra Stockfish')!.click();
    await vi.waitFor(async () => expect((await listGames())[0]).toMatchObject({
      id: saved.id, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], sourceInfo: { engine: 'stockfish', level: '3' },
    }), { timeout: 2000 });
  } finally {
    root.unmount();
    host.remove();
  }
});
