// @vitest-environment jsdom
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { App } from './App';
import { SchoolPage } from './SchoolPage';

vi.mock('./GamePage', () => ({
  GamePage: ({ links }: { links: React.ReactNode }) => <main>
    <div role="group" aria-label="Tablero de ajedrez"><span /></div>
    <input /><textarea /><select />{links}
  </main>,
}));

it('cambia de página solo con deslizamientos horizontales fuera del tablero y los campos', () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const swipe = (selector: string, dx: number, dy: number) => {
    const target = host.querySelector(selector)!;
    const send = (type: string, x: number, y: number) => {
      const touches = [{ clientX: x, clientY: y }];
      target.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches, changedTouches: touches }));
    };
    flushSync(() => {
      send('touchstart', 200, 200);
      send('touchend', 200+dx, 200+dy);
    });
  };
  try {
    flushSync(() => root.render(<App />));
    for (const selector of ['[role=group] span','input','textarea','select']) swipe(selector,-150,0);
    swipe('main',-80,0);
    swipe('main',-120,80);
    expect(host.querySelector('.blind-link')).toBeTruthy();
    swipe('main',-121,80);
    expect(host.querySelector('.blind-link')).toBeNull();
    swipe('.blind h1',110,10);
    expect(host.querySelector('.blind-link')).toBeTruthy();
  } finally { root.unmount(); }
});

it('guarda ocho aciertos y desbloquea diagonales al volver a entrar', () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const button = (label: string) => [...host.querySelectorAll('button')].find(b => b.textContent?.includes(label))!;
  const click = (label: string) => flushSync(() => button(label).click());
  const render = (id: number) => flushSync(() => root.render(<SchoolPage key={id} onBack={vi.fn()} />));
  try {
    localStorage.clear();
    render(1);
    expect(button('Diagonales').disabled).toBe(true);
    click('Colores');
    for (let i=0; i<10; i++) {
      const square = host.querySelector('h2')!.textContent!.match(/[a-h][1-8]/)![0];
      const dark = ('abcdefgh'.indexOf(square[0]) + Number(square[1])) % 2 === 1;
      click(dark === (i<8) ? 'oscura' : 'clara');
      if (i<9) click('Siguiente');
    }
    render(2);
    expect(button('Colores').textContent).toContain('8/10');
    expect(button('Diagonales').disabled).toBe(false);
    expect(button('Rutas').disabled).toBe(true);
  } finally {
    root.unmount();
    localStorage.clear();
  }
});
