import { useEffect, useState } from 'react';
import { openingName, type OpeningBook } from '../game';

let cache: Promise<OpeningBook> | undefined;
// El libro pesa ~450 KB: se carga aparte solo cuando hace falta.
const loadBook = () => (cache ??= import('../data/openings.json').then((m) => m.default as OpeningBook));

/** Nombre de la apertura en vivo para las posiciones de la partida. */
export function useOpeningName(fens: string[]): string | undefined {
  const [book, setBook] = useState<OpeningBook>();
  useEffect(() => { if (fens.length) loadBook().then(setBook).catch(() => {}); }, [fens.length > 0]);
  return book ? openingName(book, fens) : undefined;
}
