// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ChessGame } from '../game';
import { createSavedGame, getGame, getSetting, saveActiveGame, saveGame, setSetting, toChessGame } from '../storage';
import { ThemeProvider } from '../themes';
import { GamePage } from './GamePage';
import { ReviewPage } from './ReviewPage';
import { gameInfo, options, resolveMode } from './newGameOptions';

it('crea una copia desde el visor con el último rival y el turno mostrado', async () => {
  const original = createSavedGame(ChessGame.fromUciMoves(['e2e4', 'e7e5']), { source: 'pgn' });
  await saveGame(original);
  await setSetting('newGameOptions', options({ mode: 'local', level: 6 }));
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  HTMLDialogElement.prototype.showModal = vi.fn();
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onPlay = vi.fn();
  try {
    root.render(<ThemeProvider><ReviewPage gameId={original.id} initialPly={1} onPlay={onPlay} onBack={vi.fn()} /></ThemeProvider>);
    await vi.waitFor(() => expect(host.querySelector('.review-tools')).toBeTruthy());
    host.querySelector<HTMLButtonElement>('.review-tools button')!.click();
    await vi.waitFor(() => expect(host.querySelector('dialog')?.textContent).toContain('Juegas con negras'));
    expect(host.querySelector<HTMLInputElement>('dialog input:checked')?.value).toBe('6');
    host.querySelector<HTMLButtonElement>('dialog button:last-child')!.click();
    await vi.waitFor(() => expect(onPlay).toHaveBeenCalledOnce());
    const id = await getSetting<string>('currentGameId');
    expect(id).not.toBe(original.id);
    expect(await getGame(id!)).toMatchObject({
      startFen: ChessGame.fromUciMoves(['e2e4']).fen, moves: [], userColor: 'b',
      sourceInfo: { mode: 'bot', level: '6' },
    });
    expect((await getGame(original.id))?.moves).toEqual(original.moves);
  } finally {
    root.unmount();
    host.remove();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  }
});

it('restaura un FEN de negras, permite reconsiderar y solo guarda la jugada confirmada', async () => {
  const fen = 'r3kb2/8/8/8/3P4/8/8/R6K b - - 0 17';
  const mode = resolveMode(options({ mode: 'bot', userColor: 'b', level: 4 }));
  const saved = createSavedGame(new ChessGame(fen), gameInfo(mode));
  await saveActiveGame(saved, mode);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const click = (selector: string) => flushSync(() => host.querySelector<HTMLButtonElement>(selector)!.click());
  const propose = () => {
    click('[data-square="f8"]');
    click('[data-square="c5"]');
    expect(host.textContent).toContain('Tu alfil de c5');
  };
  try {
    root.render(<ThemeProvider><GamePage links={null} onShowGames={vi.fn()} onShowAppearance={vi.fn()} onReview={vi.fn()} /></ThemeProvider>);
    await vi.waitFor(() => expect(host.textContent).toContain('Rob Lucci'));
    expect(host.querySelector('.square')?.getAttribute('data-square')).toBe('h1');
    click('.radar');
    expect(host.querySelector('.square.hanging')?.getAttribute('data-square')).toBe('a8');
    propose();
    click('.move-warning button:last-child');
    expect(host.querySelector('.moves li')).toBeNull();
    expect((await getGame(saved.id))?.moves).toEqual([]);
    propose();
    click('.move-warning button:first-of-type');
    expect(host.querySelector('.square.hanging')).toBeNull();
    expect(host.querySelector('.radar')?.getAttribute('aria-pressed')).toBe('false');
    await vi.waitFor(async () => expect((await getGame(saved.id))?.moves).toEqual(['f8c5']));
    const restored = toChessGame((await getGame(saved.id))!);
    expect(restored.initialFen).toBe(fen);
    expect(restored.turn).toBe('w');
  } finally {
    root.unmount();
    host.remove();
  }
});
