import { SQUARES } from 'chess.js';
import { squareColorQuestion } from '../blindfold/drills';
import { dueExercises, type Exercise } from '../teacher/exercises';
import { initialBook } from './book';
import { starter, type Puzzle } from './puzzles';

export function dayKey(date: Date) {
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
}
export function streak(days: string[], today: Date) {
  const completed = new Set(days);
  const d = new Date(today);
  if (!completed.has(dayKey(d))) d.setDate(d.getDate()-1);
  let count = 0;
  while (completed.has(dayKey(d))) {
    count++;
    d.setDate(d.getDate()-1);
  }
  return count;
}
export function calendar(today: Date) {
  const y = today.getFullYear(), m = today.getMonth();
  return { offset:(new Date(y,m,1).getDay()+6)%7,
    days:Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>dayKey(new Date(y,m,i+1))) };
}

export type Task = { error: string } | { puzzle: Puzzle } | { visual: ReturnType<typeof squareColorQuestion> };
export function dailyTasks(errors: Exercise[], puzzles: Puzzle[], now: number): Task[] {
  const due = dueExercises(errors,now).slice(0,3);
  const pool = puzzles.filter(p=>!p.id.startsWith('own-'));
  const available = pool.length >= 4 ? pool : [...pool,...starter];
  const day = Math.floor(now/86400000);
  const offset = day%available.length;
  const tasks: Task[] = due.map(e=>({error:e.id}));
  for (let i=0; tasks.length<3; i++) tasks.push({puzzle:available[(offset+i)%available.length]});
  const visual = squareColorQuestion(SQUARES[(day*37)%64]);
  return [...tasks,{visual},{puzzle:available[(offset+3)%available.length]}];
}

export interface Session { day:string; tasks:Task[]; step:number }
export const initial = {
  days:[] as string[], session:null as Session|null, endings:[] as string[],
  badges:[] as string[], book:initialBook, records:[0,0], studied:0, corrected:0,
};
export type Progress = typeof initial;

export const islands = [
  ['Isla del Inicio','Resuelve la visualización del diario.','daily'],
  ['Shells Town','Da jaque y ataca la torre con el caballo.','fork'],
  ['Arlong Park','Clava el caballo contra el rey con el alfil.','pin'],
  ['Alabasta','Supera una posición de finales.','academy'],
  ['Skypiea','Da mate en dos posiciones de la academia.','academy'],
  ['Water 7','Acierta tres tarjetas del repertorio.','book'],
  ['Enies Lobby','Consigue cinco puntos en supervivencia.','rush'],
  ['Dressrosa','Corrige tres errores o completa tres diarios.','daily'],
  ['Wano','Termina los 18 finales y alcanza diez puntos en supervivencia.','academy'],
] as const;
export const challenges: Record<'fork'|'pin',Puzzle> = {
  fork:{id:'fork',fen:'r3k3/7p/8/3N4/8/8/8/4K3 b - - 0 1', moves:['h7h6','d5c7'],rating:600,themes:['fork']},
  pin:{id:'pin',fen:'4k3/7p/2n5/8/8/8/8/4KB2 b - - 0 1', moves:['h7h6','f1b5'],rating:600,themes:['pin']},
};
export function conquered(p: Progress) {
  const best = Math.max(...p.records);
  const tests = [p.badges.includes('visual'),p.badges.includes('fork'),p.badges.includes('pin'),
    p.endings.length>0,p.endings.filter(k=>Number(k.split('-')[0])<3).length>=2,
    p.studied>=3,best>=5,p.corrected>=3 || p.days.length>=3,p.endings.length>=18 && best>=10];
  const next = tests.indexOf(false);
  return next<0 ? islands.length : next;
}
