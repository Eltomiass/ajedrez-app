import { describe, expect, it } from 'vitest';
import { buildPrompt, BlindfoldSession, isGrounded, parseCommand, safeSay, type BlindfoldDeps, type Coach } from './index';

/** Motor falso: todo vale 50 % salvo lo que se indique; el rival juega siempre lo primero de la lista. */
function fakeDeps(rivalMoves: string[], evals: Record<string, number> = {}, coach?: Coach): BlindfoldDeps {
  const queue = [...rivalMoves];
  return {
    coach,
    evaluate: async (fen) => ({ whiteWin: evals[fen.split(' ').slice(0, 2).join(' ')] ?? 50, bestUci: 'g1f3' }),
    rivalMove: async () => queue.shift() ?? null,
  };
}

describe('BlindfoldSession', () => {
  it('juega una jugada dictada y responde el rival', async () => {
    const s = new BlindfoldSession({ userColor: 'w', feedback: 'exam' }, fakeDeps(['e7e5']));
    await s.start();
    const out = await s.say('peón e cuatro');
    expect(out[0]).toMatchObject({ from: 'you', text: 'peón e cuatro' });
    expect(out.at(-1)).toMatchObject({ from: 'rival', text: 'Peón a e cinco.' });
    expect(s.stats.moves).toBe(1);
    expect(s.stats.streak).toBe(1);
  });

  it('cuenta los errores de visualización y reinicia la racha', async () => {
    const s = new BlindfoldSession({ userColor: 'w', feedback: 'exam' }, fakeDeps(['e7e5']));
    await s.say('e4');
    const out = await s.say('alfil c4 toma f7');
    expect(out.at(-1)?.tone).toBe('warn');
    expect(s.stats.visualizationMistakes).toBe(1);
    expect(s.stats.streak).toBe(0);
  });

  it('si juega con negras, el rival empieza', async () => {
    const s = new BlindfoldSession({ userColor: 'b', feedback: 'exam' }, fakeDeps(['d2d4']));
    const out = await s.start();
    expect(out.at(-1)?.text).toBe('Peón a de cuatro.');
    expect(s.yourTurn).toBe(true);
  });

  it('en modo profesor marca un error grave y deja deshacer', async () => {
    // Tras 1.e4 e5 2.Ac4?? (supuesto) la evaluación cae a 10 %.
    const s = new BlindfoldSession({ userColor: 'w', feedback: 'teacher' }, fakeDeps(['e7e5', 'b8c6'], {
      'rnbqkbnr/pppp1ppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR b': 10,
    }));
    await s.say('e4');
    const out = await s.say('alfil ce cuatro');
    expect(out.find((m) => m.tone === 'bad')?.text).toMatch(/error grave/);
    expect(s.stats.chessMistakes).toBe(1);
    const undo = await s.say('deshacer');
    expect(undo.at(-1)?.text).toMatch(/deshice/);
    expect(s.yourTurn).toBe(true);
  });

  it('pregunta cuando la jugada es ambigua y acepta "dos"', async () => {
    const s = new BlindfoldSession({ userColor: 'w', feedback: 'exam', startFen: '4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1' }, fakeDeps(['e8d8']));
    const ask = await s.say('caballo d2');
    expect(ask.at(-1)?.text).toMatch(/¿Cuál/);
    const out = await s.say('dos');
    expect(out.some((m) => m.from === 'rival')).toBe(true);
  });

  it('responde órdenes: piezas, espiar y rendirse', async () => {
    const s = new BlindfoldSession({ userColor: 'w', feedback: 'exam' }, fakeDeps([]));
    expect((await s.say('¿dónde están mis piezas?')).at(-1)?.text).toMatch(/^Tus piezas: rey en e1/);
    expect((await s.say('espiar')).at(-1)?.action).toBe('peek');
    expect(s.stats.peeks).toBe(1);
    await s.say('me rindo');
    expect(s.isOver).toBe(true);
  });
});

describe('comandos', () => {
  it('reconoce preguntas típicas', () => {
    expect(parseCommand('¿Qué ataca e5?')).toEqual({ kind: 'attackers', square: 'e5' });
    expect(parseCommand('quién defiende de cuatro')).toBeNull(); // "de cuatro" no es "d 4" en esta forma
    expect(parseCommand('dame una pista')).toEqual({ kind: 'hint' });
    expect(parseCommand('caballo f3')).toBeNull();
  });
});

describe('profesor con IA', () => {
  const req = { topic: 'feedback' as const, facts: ['Dejaste tu alfil de c4 sin buena defensa.'], fallback: 'Eso fue un error.' };

  it('acepta respuestas que se ciñen a los hechos', () => {
    expect(isGrounded('Uy, tu alfil de c4 quedó sin defensa. ¡Ojo!', req)).toBe(true);
  });

  it('rechaza casillas inventadas o notación inglesa', async () => {
    expect(isGrounded('Mejor era mover a h5.', req)).toBe(false);
    expect(isGrounded('Juega Nf3.', req)).toBe(false);
    const liar: Coach = { name: 'x', available: async () => true, say: async () => 'Tu dama en h5 está perdida.' };
    expect(await safeSay(liar, req)).toBe('Eso fue un error.');
    const broken: Coach = { name: 'y', available: async () => true, say: async () => { throw new Error('sin IA'); } };
    expect(await safeSay(broken, req)).toBe('Eso fue un error.');
  });
});

describe('deshacer', () => {
  it('después de deshacer, "repite" ya no anuncia la jugada borrada', async () => {
    const s = new BlindfoldSession({ userColor: 'w', feedback: 'exam' }, fakeDeps(['e7e5']));
    await s.say('e4');
    await s.say('deshacer');
    expect((await s.say('repite')).at(-1)?.text).toBe('Tu rival todavía no ha jugado.');
  });
});

describe('respuestas de la IA en bucle', () => {
  it('descarta textos repetidos y recorta a dos frases', async () => {
    const req = { topic: 'greeting' as const, facts: ['El alumno juega con blancas.'], fallback: '¡Vamos!' };
    const loop: Coach = { name: 'l', available: async () => true, say: async () => '¡Hola! Bienvenido. ¡Hola! Bienvenido.' };
    expect(await safeSay(loop, req)).toBe('¡Vamos!');
    const long: Coach = { name: 'm', available: async () => true, say: async () => 'Uno. Dos. Tres.' };
    expect(await safeSay(long, req)).toBe('Uno. Dos.');
  });
});

it.each([
  ['where are my pieces', 'my-pieces'], ['opponent pieces', 'rival-pieces'], ['repeat', 'repeat'],
  ['hint', 'hint'], ['undo', 'undo'], ['resign', 'resign'], ['peek', 'peek'], ['show board', 'peek'], ['help', 'help'],
])('reconoce la orden %s', (text, kind) => {
  expect(parseCommand(text, false, 'en')).toEqual({ kind });
});

it('distingue opciones de casillas en inglés', () => {
  for (const text of ['what attacks e5', 'what attacks e five?']) {
    expect(parseCommand(text, false, 'en')).toEqual({ kind: 'attackers', square: 'e5' });
  }
  for (const [i, word] of ['one','two','first','second'].entries()) {
    expect(parseCommand(word, true, 'en')).toEqual({ kind: 'choose', index: i % 2 });
  }
  expect(parseCommand('rook e two', true, 'en')).toBeNull();
});

it('juega y corrige en inglés con motor simulado', async () => {
  const s = new BlindfoldSession({ userColor: 'w', feedback: 'teacher', lang: 'en' }, fakeDeps(['e7e5']));
  expect((await s.start())[0].text).toContain('White');
  expect((await s.say('hint')).at(-1)?.text).toContain('knight');
  expect((await s.say('king e two')).at(-1)?.text).toContain('Try another move');
  const out = await s.say('night to f three');
  expect(out[1].text).toContain('best move');
  expect(out[2].text).toBe('Pawn to e five.');
  expect((await s.say('undo')).at(-1)?.text).toContain('undid');
  expect((await s.say('resign')).at(-1)?.text).toContain('resigned');
  expect(s.isOver).toBe(true);
});

it('mantiene el filtro del profesor en inglés', async () => {
  const req = { topic: 'feedback', lang: 'en', facts: ['A knight on f3.'], fallback: 'Good move.' } as const;
  const request = { ...req, facts: [...req.facts] };
  expect(buildPrompt(request)).toContain('ONLY the verified facts');
  expect(isGrounded('Your knight is on f3.', request)).toBe(true);
  for (const move of ['Nf3', 'Bxe5', 'exd5', 'e8=Q', 'O-O']) {
    expect(isGrounded('Play ' + move + '.', request)).toBe(false);
  }
  expect(await safeSay({ name: 'x', available: async () => true, say: async () => 'Try h5.' }, request)).toBe(req.fallback);
});
