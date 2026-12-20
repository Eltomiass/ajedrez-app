export const graphX = (ply: number, total: number) => 400 * ply / Math.max(1, total);
export const graphY = (chance: number) => 100 - chance;

export function plyAt(fraction: number, total: number) {
  return Math.round(Math.min(1, Math.max(0, fraction)) * total);
}
