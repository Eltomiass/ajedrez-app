/** El selector entrega #rrggbb sin el alfa del color original. */
export function preserveAlpha(rgb: string, original: string) {
  return rgb + original.slice(7);
}
