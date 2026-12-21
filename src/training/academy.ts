import type { GameSnapshot } from '../game';

export interface Lesson {
  name: string;
  tip: string;
  goal: 'mate' | 'opposition' | 'promotion';
  limit: number;
  positions: string[];
}
const definitions: Lesson[] = [
  { name: 'Dama y rey', tip: 'Recorta el espacio con la dama. Deja una salida hasta que tu rey llegue a protegerla.',
    goal: 'mate', limit: 16, positions: [
      '7k/8/5K2/8/8/8/3Q4/8', '8/2k5/8/8/4K3/8/1Q6/8', '8/8/6k1/8/8/2K5/8/Q7'] },
  { name: 'Torre y rey', tip: 'Corta una fila con la torre. Cuando los reyes se miren de frente, da jaque por el costado.',
    goal: 'mate', limit: 24, positions: [
      '4k3/8/4K3/8/8/8/8/R7', '8/8/2k5/8/8/3K4/8/7R', '8/8/8/5k2/8/8/1K6/3R4'] },
  { name: 'Dos torres', tip: 'Sube en escalera. Una torre corta el paso y la otra da jaque. Aléjalas si el rey las amenaza.',
    goal: 'mate', limit: 12, positions: [
      '5k2/R7/1R6/8/8/8/8/3K4', '8/8/4k3/8/1R6/R7/8/6K1', '8/8/8/3k4/8/6R1/7R/K7'] },
  { name: 'Oposición de reyes', tip: 'Deja una casilla entre los reyes en la misma fila o columna. Le tocará al rival apartarse.',
    goal: 'opposition', limit: 4, positions: [
      '8/4k3/8/8/3K4/4P3/8/8', '8/8/1k6/4K3/8/3P4/8/8', '8/8/8/6k1/3K4/5P2/8/8'] },
  { name: 'Rey y peón', tip: 'Pon tu rey delante del peón para despejar el camino. No encierres al rey rival sin darle jaque.',
    goal: 'promotion', limit: 15, positions: [
      '7k/2P5/2K5/8/8/8/8/8', '4k3/8/4K3/8/4P3/8/8/8', '8/1k6/8/2K5/8/2P5/8/8'] },
  { name: 'Regla del cuadrado', tip: 'Desde el peón hasta la última fila dibuja un cuadrado hacia el rey rival. Si no puede entrar, corre con el peón.',
    goal: 'promotion', limit: 6, positions: [
      '8/8/8/1P6/6k1/8/8/K7', '8/8/k7/8/6P1/8/8/4K3', '8/8/8/8/8/8/1P5k/K7'] },
];
export const lessons = definitions.map(l => ({
  ...l, positions: l.positions.map(f => f+' w - - 0 1'),
}));

const won = (message: string) => ({ won:true, message });
const lost = (message: string) => ({ won:false, message });

export function outcome(lesson: Lesson, s: GameSnapshot) {
  const { status, lastMove, board } = s;
  if (status.kind === 'draw' && status.reason === 'stalemate') return lost('Ahogado. Deja una salida.');
  if (lesson.goal === 'promotion' && lastMove?.color === 'w' && lastMove.promotion) return won('¡Coronaste!');
  if (lesson.goal !== 'mate' && lastMove?.captured === 'p') return lost('Perdiste el peón.');
  if (status.kind === 'draw') return lost('Tablas. Inténtalo de nuevo.');
  if (status.kind === 'checkmate') return status.winner === 'w' && lesson.goal === 'mate' ? won('¡Jaque mate!') : lost('Fin de partida.');
  if (lesson.goal === 'opposition' && s.turn === 'b') {
    const pieces = board.flat();
    const king = (color: string) => pieces.findIndex(p => p?.type === 'k' && p.color === color);
    const a = king('w'), b = king('b');
    if (Math.hypot(a%8-b%8, Math.floor(a/8)-Math.floor(b/8)) === 2) return won('¡Ganaste la oposición!');
  }
  return s.history.length >= lesson.limit * 2 - 1 ? lost('Se acabaron las jugadas.') : null;
}
