import { describe, expect, it } from 'vitest';
import { createClock, formatClock, pause, press, start, tick, TIME_CONTROLS } from './clock';

describe('reloj', () => {
  const tc = { label: 't', initialMs: 60_000, incrementMs: 2_000 };

  it('descuenta al que juega, suma incremento y pasa el turno', () => {
    let c = start(createClock(tc), 'w', 0);
    c = press(c, 5_000); // blancas tardan 5 s
    expect(c.remaining.w).toBe(57_000);
    expect(c.running).toBe('b');
    c = tick(c, 8_000);
    expect(c.remaining.b).toBe(57_000);
  });

  it('marca la caída de bandera y no baja de 0', () => {
    let c = start(createClock(tc), 'w', 0);
    c = tick(c, 70_000);
    expect(c.remaining.w).toBe(0);
    expect(c.flagged).toBe('w');
    expect(press(c, 71_000).running).toBe('w');
  });

  it('pausa sin perder tiempo', () => {
    let c = start(createClock(tc), 'w', 0);
    c = pause(c, 1_000);
    c = tick(c, 50_000);
    expect(c.remaining.w).toBe(59_000);
  });

  it('formatea', () => {
    expect(formatClock(299_000)).toBe('4:59');
    expect(formatClock(9_350)).toBe('0:09.3');
    expect(formatClock(3_720_000)).toBe('1:02:00');
    expect(TIME_CONTROLS.length).toBeGreaterThan(3);
  });
});
