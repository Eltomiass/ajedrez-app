import { isSolution, recordAttempt, type Exercise } from '../teacher';

export function attempt(ex: Exercise, uci: string, retry: boolean, now = Date.now()) {
  const solved = isSolution(ex, uci);
  return { solved, updated: solved || retry ? recordAttempt(ex, solved && !retry, now) : null };
}

export function dueLabel(due: number, now: number) {
  const minutes = Math.ceil((due - now) / 60000);
  if (minutes <= 0) return 'Pendiente';
  if (minutes < 60) return minutes === 1 ? 'Vuelve en 1 minuto' : 'Vuelve en ' + minutes + ' minutos';
  if (minutes <= 23 * 60) {
    const hours = Math.ceil(minutes / 60);
    return hours === 1 ? 'Vuelve en 1 hora' : 'Vuelve en ' + hours + ' horas';
  }
  const days = Math.ceil(minutes / 1440);
  return days === 1 ? 'Vuelve en 1 día' : 'Vuelve en ' + days + ' días';
}
