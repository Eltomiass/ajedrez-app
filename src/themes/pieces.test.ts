import { expect, it } from 'vitest';
import { BUILTIN_PIECE_SETS } from './builtinPieceSets';
import { modern } from './pieces/modern';
import { PIECE_KEYS } from './types';
import { preserveAlpha } from './colorUtils';

it('incluye dos o más juegos SVG completos después de los símbolos', () => {
  expect(BUILTIN_PIECE_SETS[0].kind).toBe('glyph');
  expect(BUILTIN_PIECE_SETS.length).toBeGreaterThanOrEqual(3);
  for (const set of BUILTIN_PIECE_SETS.slice(1)) {
    if (set.kind !== 'images') throw new Error(set.name);
    expect(Object.keys(set.images)).toHaveLength(12);
    for (const key of PIECE_KEYS) {
      expect(set.images[key]).toMatch(/^data:image\/svg\+xml;utf8,/);
      expect(decodeURIComponent(set.images[key])).toContain('viewBox="0 0 45 45"');
    }
  }
});

it.each(['00', '99', 'aA', 'ff', ''])('conserva el alfa «%s» al cambiar el color', alpha => {
  expect(preserveAlpha('#123456', '#abcdef' + alpha)).toBe('#123456' + alpha);
});

it('Sombrero de paja solo sustituye los dos reyes de Moderno', () => {
  const set = BUILTIN_PIECE_SETS.find(pieceSet => pieceSet.id === 'straw-hat');
  if (set?.kind !== 'images') throw new Error('Falta Sombrero de paja');
  expect(Object.keys(set.images).sort()).toEqual([...PIECE_KEYS].sort());
  expect(set.images.wK).not.toBe(set.images.bK);
  for (const key of PIECE_KEYS) {
    if (key === 'wK' || key === 'bK') {
      expect(set.images[key]).toMatch(/^data:image\/svg\+xml/);
      expect(set.images[key]).not.toBe(modern.images[key]);
    } else {
      expect(set.images[key]).toBe(modern.images[key]);
    }
  }
});
