import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { BOARD_THEMES, DEFAULT_APPEARANCE, isHexColor, resolveBoardColors } from './boardThemes';
import { checkPieceFile, guessPieceKey, missingPieces } from './upload';
import { listPieceSets, savePieceSet, deletePieceSet } from '../storage';

describe('temas', () => {
  it('todos los temas tienen colores válidos e ids únicos', () => {
    const ids = new Set(BOARD_THEMES.map((t) => t.id));
    expect(ids.size).toBe(BOARD_THEMES.length);
    for (const t of BOARD_THEMES) for (const c of Object.values(t.colors)) expect(isHexColor(c)).toBe(true);
  });

  it('resuelve colores propios y cae al tema por defecto', () => {
    const custom = { ...BOARD_THEMES[1].colors, darkSquare: '#000000' };
    expect(resolveBoardColors({ ...DEFAULT_APPEARANCE, boardThemeId: 'custom', customColors: custom })).toEqual(custom);
    expect(resolveBoardColors({ ...DEFAULT_APPEARANCE, boardThemeId: 'no-existe' })).toEqual(BOARD_THEMES[0].colors);
  });
});

describe('subir piezas', () => {
  it('adivina la pieza por el nombre del archivo', () => {
    expect(guessPieceKey('wK.svg')).toBe('wK');
    expect(guessPieceKey('bp.png')).toBe('bP');
    expect(guessPieceKey('white-knight.svg')).toBe('wN');
    expect(guessPieceKey('rey_negro.png')).toBe('bK');
    expect(guessPieceKey('Caballo Blanco.webp')).toBe('wN');
    expect(guessPieceKey('foto.png')).toBeNull();
  });

  it('valida tipo y tamaño', () => {
    expect(checkPieceFile({ name: 'a.svg', type: 'image/svg+xml', size: 1000 }).ok).toBe(true);
    expect(checkPieceFile({ name: 'a.gif', type: 'image/gif', size: 1000 }).ok).toBe(false);
    expect(checkPieceFile({ name: 'a.png', type: 'image/png', size: 10_000_000 }).ok).toBe(false);
  });

  it('lista piezas faltantes', () => {
    expect(missingPieces({ wK: 'x' })).toHaveLength(11);
  });

  it('guarda y borra juegos propios en IndexedDB (v2)', async () => {
    await savePieceSet({ id: 'custom-1', name: 'Mías', createdAt: 1, images: { wK: 'data:x' } });
    expect((await listPieceSets()).map((s) => s.id)).toContain('custom-1');
    await deletePieceSet('custom-1');
    expect((await listPieceSets()).map((s) => s.id)).not.toContain('custom-1');
  });
});
