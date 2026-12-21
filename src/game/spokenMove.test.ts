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
