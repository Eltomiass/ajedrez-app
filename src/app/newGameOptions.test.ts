import { expect, it } from 'vitest';
import { ChessGame } from '../game';
import { TIME_CONTROLS } from '../game/clock';
import { createSavedGame } from '../storage';
import { gameInfo, options, resolveMode, restoreMode, undoCount } from './newGameOptions';

const input = options({ mode: 'bot', userColor: 'random', level: 3, timeControl: TIME_CONTROLS[1].label });
const black = resolveMode(input, () => .8);

it('valida preferencias desconocidas y conserva los nombres locales', () => {
  expect(options({ mode: 'otro', level: 9, userColor: 'x', timeControl: 5 })).toEqual(options());
  expect(gameInfo(resolveMode(options()))).toMatchObject({ white: 'Blancas', black: 'Negras' });
});

it('sortea el color y guarda los datos de cada partida independientemente', () => {
  expect(gameInfo(resolveMode(input, () => .2)).white).toBe('Tú');
  const saved = createSavedGame(new ChessGame(), gameInfo(black));
  expect(saved).toMatchObject({ white: 'Máquina (nivel 3 · Aficionado)', black: 'Tú', userColor: 'b' });
  expect(restoreMode(saved, options())).toEqual(black);
  expect(restoreMode(null, black)).toEqual(black);
  expect(restoreMode(createSavedGame(new ChessGame()), black).mode).toBe('local');
});

it('deshace la respuesta y la jugada propia, respetando la apertura de la máquina', () => {
  expect(undoCount(black, 'b', 1)).toBe(0);
  expect(undoCount(black, 'w', 2)).toBe(1);
  expect(undoCount(black, 'b', 3)).toBe(2);
  expect(undoCount(resolveMode(options()), 'w', 2)).toBe(1);
});
