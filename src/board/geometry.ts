import type { Color, Square } from '../game';

export function squareCenter(square: Square, orientation: Color) {
  const x = 'abcdefgh'.indexOf(square[0]) + .5;
  const y = 8.5 - Number(square[1]);
  return orientation === 'w' ? { x, y } : { x: 8 - x, y: 8 - y };
}
