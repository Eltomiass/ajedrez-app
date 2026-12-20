import type { Color } from './types';

/**
 * Reloj de ajedrez (lógica pura, sin temporizadores): la UI llama a `tick(now)` seguido
 * y a `press(now)` al terminar cada jugada. Todo en milisegundos.
 */
export interface TimeControl {
  /** Tiempo inicial por jugador (ms). */
  initialMs: number;
  /** Incremento por jugada (ms). */
  incrementMs: number;
  label: string;
}

export const TIME_CONTROLS: readonly TimeControl[] = [
  { label: '1 + 0 (bala)', initialMs: 60_000, incrementMs: 0 },
  { label: '3 + 2 (relámpago)', initialMs: 180_000, incrementMs: 2_000 },
  { label: '5 + 0 (relámpago)', initialMs: 300_000, incrementMs: 0 },
  { label: '10 + 0 (rápida)', initialMs: 600_000, incrementMs: 0 },
  { label: '15 + 10 (rápida)', initialMs: 900_000, incrementMs: 10_000 },
  { label: '30 + 0 (clásica)', initialMs: 1_800_000, incrementMs: 0 },
];

export interface ClockState {
  remaining: Record<Color, number>;
  /** De quién corre el reloj, o null si está parado. */
  running: Color | null;
  /** Momento del último cálculo (ms) para descontar el tiempo transcurrido. */
  lastTick: number | null;
  /** Quién se quedó sin tiempo. */
  flagged: Color | null;
  incrementMs: number;
}

export function createClock(tc: TimeControl): ClockState {
  return { remaining: { w: tc.initialMs, b: tc.initialMs }, running: null, lastTick: null, flagged: null, incrementMs: tc.incrementMs };
}

/** Descuenta el tiempo transcurrido al que está jugando. */
export function tick(s: ClockState, now: number): ClockState {
  if (!s.running || s.lastTick === null || s.flagged) return s;
  const left = Math.max(0, s.remaining[s.running] - (now - s.lastTick));
  return {
    ...s,
    remaining: { ...s.remaining, [s.running]: left },
    lastTick: now,
    flagged: left === 0 ? s.running : null,
  };
}

/** Arranca el reloj para `color` (normalmente blancas al empezar). */
export function start(s: ClockState, color: Color, now: number): ClockState {
  return s.flagged ? s : { ...s, running: color, lastTick: now };
}

/** El jugador que movió "aprieta" el reloj: suma incremento y pasa el turno. */
export function press(s: ClockState, now: number): ClockState {
  const t = tick(s, now);
  if (!t.running || t.flagged) return t;
  const mover = t.running;
  const next: Color = mover === 'w' ? 'b' : 'w';
  return {
    ...t,
    remaining: { ...t.remaining, [mover]: t.remaining[mover] + t.incrementMs },
    running: next,
    lastTick: now,
  };
}

export function pause(s: ClockState, now: number): ClockState {
  const t = tick(s, now);
  return { ...t, running: null, lastTick: null };
}

/** "4:59", "0:09.3" (décimas en los últimos 10 segundos), "1:02:00". */
export function formatClock(ms: number): string {
  const total = Math.max(0, ms);
  if (total < 10_000) return `0:0${Math.floor(total / 1000)}.${Math.floor((total % 1000) / 100)}`;
  const s = Math.ceil(total / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
