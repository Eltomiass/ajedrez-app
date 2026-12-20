import { PIECE_KEYS, type PieceKey } from './types';

export const ALLOWED_IMAGE_TYPES = ['image/svg+xml', 'image/png', 'image/webp'] as const;
/** Tamaño máximo por imagen (las piezas son pequeñas; evita llenar el almacenamiento). */
export const MAX_IMAGE_BYTES = 300 * 1024;

export type UploadCheck = { ok: true } | { ok: false; error: string };

/** Revisa tipo y tamaño de un archivo de pieza antes de leerlo. Mensajes en español. */
export function checkPieceFile(file: { name: string; type: string; size: number }): UploadCheck {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, error: `"${file.name}" no es SVG, PNG ni WebP.` };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: `"${file.name}" pesa más de ${MAX_IMAGE_BYTES / 1024} KB.` };
  }
  return { ok: true };
}

/**
 * Intenta adivinar qué pieza es un archivo por su nombre, para poder subir las 12 de una vez.
 * Acepta nombres como "wK.svg", "bp.png", "white-king.svg", "rey_negro.png", "caballo-blanco.svg".
 */
export function guessPieceKey(fileName: string): PieceKey | null {
  const base = fileName.toLowerCase().replace(/\.[a-z0-9]+$/, '');
  const short = /^([wb])([kqrbnp])$/.exec(base);
  if (short) return `${short[1]}${short[2].toUpperCase()}` as PieceKey;

  const color = /(white|blanc[oa]|^w[-_ ])/.test(base) ? 'w' : /(black|negr[oa]|^b[-_ ])/.test(base) ? 'b' : null;
  const types: [RegExp, string][] = [
    [/(king|rey)/, 'K'],
    [/(queen|dama|reina)/, 'Q'],
    [/(rook|torre)/, 'R'],
    [/(bishop|alfil)/, 'B'],
    [/(knight|caballo)/, 'N'],
    [/(pawn|peon|peón)/, 'P'],
  ];
  const type = types.find(([re]) => re.test(base))?.[1];
  return color && type ? (`${color}${type}` as PieceKey) : null;
}

/** Las piezas que faltan para completar un juego. */
export function missingPieces(images: Partial<Record<PieceKey, string>>): PieceKey[] {
  return PIECE_KEYS.filter((k) => !images[k]);
}

/** Lee un archivo como URL de datos (solo navegador). */
export function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}
