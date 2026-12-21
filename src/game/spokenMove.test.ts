import { describe, expect, it } from 'vitest';
import { STANDARD_START_FEN, describePieces, moveToSpeech, parseSpokenMove } from './index';

const san = (fen: string, text: string) => {
  const r = parseSpokenMove(fen, text);
  return r.kind === 'move' ? r.move.san : r.kind;
};

describe('parseSpokenMove', () => {
  it('entiende peones y piezas dichos de varias formas', () => {
    expect(san(STANDARD_START_FEN, 'e4')).toBe('e4');
    expect(san(STANDARD_START_FEN, 'peón e cuatro')).toBe('e4');
    expect(san(STANDARD_START_FEN, 'Caballo efe tres')).toBe('Nf3');
    expect(san(STANDARD_START_FEN, 'Cf3')).toBe('Nf3');
    expect(san(STANDARD_START_FEN, 'caballo a ce 3')).toBe('Nc3');
    expect(san(STANDARD_START_FEN, 'de cuatro')).toBe('d4');
  });

  it('explica por qué una jugada es ilegal', () => {
    const r = parseSpokenMove(STANDARD_START_FEN, 'alfil c4');
    expect(r.kind).toBe('illegal');
    if (r.kind === 'illegal') expect(r.reason).toMatch(/alfil/);
    const own = parseSpokenMove(STANDARD_START_FEN, 'caballo d2');
    expect(own.kind === 'illegal' && own.reason).toMatch(/ya está tu peón/);
  });

  it('detecta jaque y piezas clavadas', () => {
    // Blancas en jaque por el alfil de b4.
    const check = parseSpokenMove('rnbqk1nr/pppp1ppp/8/4p3/1b1P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 3', 'caballo f3');
    expect(check.kind === 'illegal' && check.reason).toMatch(/jaque/);
    // El caballo de c3 está clavado por el alfil de b4.
    const pinned = parseSpokenMove('rnbqk1nr/pppp1ppp/8/4p3/1b2P3/2N5/PPP2PPP/R1BQKBNR w KQkq - 2 3', 'caballo d5');
    expect(pinned.kind === 'illegal' && pinned.reason).toMatch(/clavado/);
  });

  it('enroques, capturas y ambigüedad', () => {
    const castleFen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
    expect(san(castleFen, 'enroque corto')).toBe('O-O');
    expect(san(castleFen, 'enroque largo')).toBe('O-O-O');
    expect(parseSpokenMove(castleFen, 'enroque').kind).toBe('ambiguous');
    expect(san('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2', 'e toma d cinco')).toBe('exd5');
    // Dos caballos pueden ir a d2: hay que preguntar.
    expect(parseSpokenMove('4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1', 'caballo d2').kind).toBe('ambiguous');
    expect(san('4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1', 'caballo be d2')).toBe('Nbd2');
  });

  it('coronación (por defecto a dama)', () => {
    expect(san('8/4P3/8/8/8/8/8/k6K w - - 0 1', 'e ocho')).toBe('e8=Q');
    expect(san('8/4P3/8/8/8/8/8/k6K w - - 0 1', 'e ocho corona caballo')).toBe('e8=N');
  });
});

describe('voz', () => {
  it('lee jugadas y piezas', () => {
    expect(moveToSpeech(STANDARD_START_FEN, { from: 'g1', to: 'f3' })).toBe('caballo a efe tres');
    expect(describePieces(STANDARD_START_FEN, 'w')).toMatch(/^rey en e1; dama en d1; torres en a1 y h1/);
  });
});

it('c f3 indica caballo y no peón', () => {
  expect(san(STANDARD_START_FEN, 'c f3')).toBe('Nf3');
});

const open = '7k/8/8/8/8/8/8/R2QKB2 w - - 0 1';
const promotion = '8/4P3/8/8/8/8/8/k6K w - - 0 1';
const capture = '7k/8/8/3pp3/4P3/5N2/8/4K3 w - - 0 1';

it.each([
  [open, 'alfil be cinco', 'Bb5'],
  [capture, 'caballo toma e cinco', 'Nxe5'],
  [capture, 'peon por de cinco', 'exd5'],
  ['7k/8/8/8/8/8/8/R3K3 w - - 0 1', 'torre a de uno', 'Rd1'],
  [open, 'dama hache cinco', 'Qh5+'],
  [open, 'rey e dos', 'Ke2'],
  ['4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'enroque', 'O-O'],
  [promotion, 'e ocho corona torre', 'e8=R'],
  [promotion, 'e8 corona alfil', 'e8=B'],
  [promotion, 'e ocho corona dama', 'e8=Q'],
  ...[
    ['Cf3', 'Nf3'], ['efe tres', 'f3'], ['ge 3', 'g3'],
    ['a cuatro', 'a4'], ['be tres', 'b3'], ['ce cuatro', 'c4'], ['de 3', 'd3'],
    ['e tres', 'e3'], ['efe cuatro', 'f4'], ['ge cuatro', 'g4'], ['hache tres', 'h3'],
    ['caballo a tres', 'Na3'], ['caballo hache tres', 'Nh3'], ['Cc3', 'Nc3'],
    ['peon a e cuatro', 'e4'], ['peón de cuatro', 'd4'], ['CABALLO F3', 'Nf3'],
    ['peón be cuatro', 'b4'], ['hache 4', 'h4'], ['g 3', 'g3'], ['caballo ce tres', 'Nc3'],
  ].map(([phrase, expected]) => [STANDARD_START_FEN, phrase, expected]),
])('dictado %s · %s', (fen, phrase, expected) => {
  expect(san(fen, phrase)).toBe(expected);
});

describe('correcciones de la revisión de Codex', () => {
  const afterD4E5 = 'rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq e6 0 2';
  it('dxe5 es captura de peón; cxd5 puede ser caballo', () => {
    expect(san(afterD4E5, 'dxe5')).toBe('dxe5');
    expect(san('rnbqkbnr/ppp1pppp/8/3p4/8/2N5/PPPPPPPP/R1BQKBNR w KQkq - 0 2', 'cxd5')).toBe('Nxd5');
  });
  it('las preposiciones no se vuelven piezas', () => {
    expect(san(STANDARD_START_FEN, 'a e4')).toBe('e4');
    expect(san(STANDARD_START_FEN, 'de e2 a e4')).toBe('e4');
  });
  it('"toma" exige una captura', () => {
    const r = parseSpokenMove(STANDARD_START_FEN, 'caballo toma f3');
    expect(r.kind === 'illegal' && r.reason).toMatch(/no hay ninguna pieza/);
  });
  it('anuncia el origen cuando dos piezas iguales podían ir a la misma casilla', () => {
    expect(moveToSpeech('4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1', { from: 'b1', to: 'd2' })).toBe('caballo de be uno a de dos');
  });
});
