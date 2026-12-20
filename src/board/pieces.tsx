import { pieceKey, type PieceSet } from '../themes';
import type { Piece } from '../game';

export const pieceNames = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };
const glyphs = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };

export function pieceLabel(piece: Piece) {
  const feminine = piece.type === 'q' || piece.type === 'r';
  const color = piece.color === 'w' ? 'blanc' : 'negr';
  return pieceNames[piece.type] + ' ' + color + (feminine ? 'a' : 'o');
}

export function renderPiece(piece: Piece, set: PieceSet) {
  if (set.kind === 'images') {
    return <img className="piece-image" src={set.images[pieceKey(piece.color, piece.type)]} alt="" draggable={false} />;
  }
  return <span aria-hidden="true" className={'piece ' + piece.color}>{glyphs[piece.type]}︎</span>;
}
