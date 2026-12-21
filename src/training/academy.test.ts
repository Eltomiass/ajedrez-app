import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { ChessGame } from '../game';
import { lessons, outcome } from './academy';

// Líneas de ejemplo verificadas sin depender del tiempo de búsqueda del motor.
const lines = [
  'd2h6 h8g8 h6g7',
  'b2d4 c7c6 d4d5 c6c7 e4d4 c7c8 d5f7 c8d8 d4c5 d8c8 c5c6 c8d8 f7d7',
  'a1d1 g6f6 c3c4 f6e5 d1g4 e5f6 g4e4 f6g7 c4d5 g7f6 d5d6 f6f7 e4e7 f7g6 d6e5 g6h5 e7g7 h5h4 e5f4 h4h5 g7h7',
  'a1a8',
  'd3c4 c6d7 h1e1 d7d6 e1e2 d6c7 c4c5 c7d7 e2e1 d7c7 e1d1 c7b7 d1d7 b7c8 c5c6 c8b8 d7d8 b8a7 d8c8 a7a6 c8a8',
  'b2c3 f5e6 c3b3 e6f6 b3c4 f6e5 c4d3 e5f4 d1b1 f4f5 d3d4 f5f4 b1b5 f4f3 d4d3 f3f4 b5c5 f4f3 c5f5 f3g3 d3e3 g3g4 e3e4 g4g3 e4e3 g3g4 f5b5 g4g3 b5g5 g3h4 e3f4 h4h3 f4f3 h3h2 g5h5 h2g1 h5h3 g1f1 h3h1',
  'b6b8',
  'g1g2 e6d6 b4b5 d6c6 b5a5 c6d6 g2g3 d6c6 g3f4 c6b6 f4e4 b6b7 a5a7 b7c6 e4d4 c6b5 a3a6 b5b4 a7b7',
  'h2e2 d5d4 g3a3 d4d5 a1b2 d5c4 e2e1 c4c5 b2b3 c5b5 b3c3 b5c6 c3c4 c6d7 a3a7 d7d8 a7h7 d8c8 e1e8',
  'd4e5',
  'e5d6',
  'd4e5',
  'c7c8q',
  'e4e5 e8f8 e6d7 f8f7 e5e6 f7g6 e6e7 g6f6 e7e8q',
  'c5d6 b7b8 c3c4 b8c8 c4c5 c8b7 c5c6 b7b6 d6d7 b6c5 c6c7 c5d5 d7e7 d5e5 e7f7 e5d5 f7f6 d5c6 c7c8q',
  'b5b6 g4f5 b6b7 f5e6 b7b8q',
  'g4g5 a6b5 g5g6 b5c5 g6g7 c5d5 e1e2 d5d4 e2d2 d4c5 g7g8q',
  'b2b4 h2g3 b4b5 g3f4 b5b6 f4e5 b6b7 e5d6 b7b8q',
];

it('las 18 posiciones son legales y admiten una solución dentro del límite',()=>{
  let index=0;
  for (const lesson of lessons) for (const fen of lesson.positions) {
    const board = new Chess(fen);
    expect(board.isCheck()).toBe(false);
    expect(new Chess(fen.replace(' w ',' b ')).isCheck()).toBe(false);
    const moves = lines[index++].split(' ');
    for (const move of moves) board.move(move);
    const snapshot = ChessGame.fromUciMoves(moves,fen).snapshot();
    expect(snapshot.fen).toBe(board.fen());
    expect(moves.length).toBeLessThan(lesson.limit*2);
    expect(outcome(lesson,snapshot)?.won).toBe(true);
  }
  expect(index).toBe(18);
});

it('detecta el ahogado, la pérdida del peón y el límite',()=>{
  const draw = new ChessGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  expect(outcome(lessons[0],draw.snapshot())?.message).toMatch(/Ahogado/);
  const lost = ChessGame.fromUciMoves(['c5d4'],'8/8/8/2k5/3P4/8/8/K7 b - - 0 1');
  expect(outcome(lessons[4],lost.snapshot())?.message).toMatch(/Perdiste/);
  const game = ChessGame.fromUciMoves(['a1a2'],lessons[1].positions[0]);
  expect(outcome({...lessons[1],limit:1},game.snapshot())?.message).toMatch(/acabaron/);
});
