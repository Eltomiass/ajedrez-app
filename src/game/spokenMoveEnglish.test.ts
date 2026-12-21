import { describe, expect, it } from 'vitest';
import { describePieces, moveToSpeech, parseSpokenMove, STANDARD_START_FEN } from './index';

const castle = '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1';
const promotion = 'k7/4P3/8/8/8/8/8/4K3 w - - 0 1';
const capture = '4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1';
const bishop = '4k3/8/8/4p3/8/2B5/8/4K3 w - - 0 1';

it.each([
  ['knight to f three', 'Nf3'], ['night ef three', 'Nf3'], ['horse to c three', 'Nc3'],
  ['Nf3', 'Nf3'], ['pawn a four', 'a4'], ['bee for', 'b4'], ['be three', 'b3'],
  ['see four', 'c4'], ['sea three', 'c3'], ['dee four', 'd4'], ['e four', 'e4'],
  ['ef four', 'f4'], ['gee four', 'g4'], ['aitch four', 'h4'], ['age three', 'h3'],
  ['pawn from e two to e four', 'e4'], ['pawn e too to e for', 'e4'],
  ['castle kingside', 'O-O', castle], ['short castle', 'O-O', castle], ['O-O', 'O-O', castle],
  ['long castle', 'O-O-O', castle], ['castle queenside', 'O-O-O', castle], ['O-O-O', 'O-O-O', castle],
  ['e8=Q', 'e8=Q+', promotion], ['e eight promotes to queen', 'e8=Q+', promotion],
  ['e8 promote rook', 'e8=R+', promotion], ['e eight equals knight', 'e8=N', promotion],
  ['exd5', 'exd5', capture], ['e takes d five', 'exd5', capture], ['pawn captures d5', 'exd5', capture],
  ['e x d5', 'exd5', capture], ['Bxe5', 'Bxe5', bishop], ['bishop takes e five', 'Bxe5', bishop],
])('interpreta %s', (text, san, fen = STANDARD_START_FEN) => {
  expect(parseSpokenMove(fen, text, 'en')).toMatchObject({ kind: 'move', move: { san } });
});

it('lee piezas, capturas, jaque y mate en inglés', () => {
  expect(describePieces(STANDARD_START_FEN, 'w', 'en')).toContain('knights on b1 and g1');
  expect(moveToSpeech(STANDARD_START_FEN, { from: 'g1', to: 'f3' }, 'en')).toBe('knight to f three');
  expect(moveToSpeech(capture, { from: 'e4', to: 'd5' }, 'en')).toBe('pawn on e takes knight on d five');
  expect(moveToSpeech(promotion, { from: 'e7', to: 'e8', promotion: 'q' }, 'en')).toContain('queen, check');
  expect(moveToSpeech('7k/8/5KQ1/8/8/8/8/8 w - - 0 1', { from: 'g6', to: 'g7' }, 'en')).toBe('queen to g seven, checkmate');
});

it('explica jugadas ilegales y distingue la preposición de la fila', () => {
  expect(parseSpokenMove(STANDARD_START_FEN, 'knight e to', 'en')).toEqual({ kind: 'unparsed' });
  expect(parseSpokenMove(STANDARD_START_FEN, 'king e two', 'en')).toMatchObject({ kind: 'illegal', reason: expect.stringContaining('Your pawn') });
  expect(parseSpokenMove(STANDARD_START_FEN, 'castle', 'en')).toMatchObject({ kind: 'illegal', reason: expect.stringContaining('Castling') });
});

describe('enroque en dos palabras', () => {
  it('castle king side / queen side respeta el lado', () => {
    const onlyLong = 'r3k2r/8/8/8/8/8/8/R3KB1R w KQkq - 0 1';
    expect(parseSpokenMove(onlyLong, 'castle king side', 'en').kind).toBe('illegal');
    const r = parseSpokenMove('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'castle queen side', 'en');
    expect(r.kind === 'move' && r.move.san).toBe('O-O-O');
  });
});
