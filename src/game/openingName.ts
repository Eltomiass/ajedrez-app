/**
 * Nombre de la apertura según la posición (base de Lichess chess-openings, CC0).
 * Se busca la posición más avanzada de la partida que tenga nombre, así funciona aunque se
 * llegue por otro orden de jugadas. La clave es el FEN sin los contadores (como un EPD).
 */
export type OpeningBook = Record<string, string>;

export const epd = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/** `fens`: posiciones después de cada jugada, en orden. */
export function openingName(book: OpeningBook, fens: string[]): string | undefined {
  for (let i = fens.length - 1; i >= 0; i--) {
    const name = book[epd(fens[i])];
    if (name) return name;
  }
  return undefined;
}
