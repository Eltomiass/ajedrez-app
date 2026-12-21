// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../themes';
import type { Progress } from '../../training/progress';
import { TrainingHub } from './TrainingHub';

vi.mock('../../training/puzzles', async importOriginal => {
  const real = await importOriginal<typeof import('../../training/puzzles')>();
  return {...real,loadPuzzles:async()=>real.starter};
});
vi.mock('../engineService',()=>({
  getEngine:()=>({analyze:async()=>({bestMove:'h8g8'})}),
  releaseEngine:vi.fn(),
}));

it('navega por las seis secciones, completa el diario y guarda un mate y un repaso', async()=>{
  const host = document.createElement('div');
  const root = createRoot(host);
  const back = vi.fn();
  const read = () => JSON.parse(localStorage.getItem('daily-training')!) as Progress;
  const click = (label:string) => flushSync(()=>{
    const b = [...host.querySelectorAll('button')].find(el=>el.textContent.includes(label));
    expect(b,label).toBeTruthy();
    b!.click();
  });
  const play = (uci:string) => {
    for (const square of [uci.slice(0,2),uci.slice(2,4)])
      flushSync(()=>host.querySelector<HTMLButtonElement>('[data-square="'+square+'"]')!.click());
  };
  try {
    flushSync(()=>root.render(<ThemeProvider><TrainingHub onBack={back} onReviewGame={vi.fn()}/></ThemeProvider>));
    await vi.waitFor(()=>expect(host.querySelectorAll('.th-menu button')).toHaveLength(6));
    click('Diario de');
    click('Empezar sesión');
    for (const task of read().session!.tasks) {
      if ('visual' in task) click(task.visual.answer);
      if ('puzzle' in task) for (const move of task.puzzle.moves.filter((_,i)=>i%2)) play(move);
    }
    expect(host.textContent).toContain('Misión cumplida');
    expect(read().days).toHaveLength(1);
    click('←');
    click('Grand Line');
    click('Resolver reto');
    play('d5c7');
    expect(read().badges).toContain('fork');
    click('←');
    click('Academia');
    click('Pos. 1');
    play('d2h6');
    await vi.waitFor(()=>expect(host.textContent).toContain('Tu turno'));
    play('h6g7');
    expect(read().endings).toContain('0-0');
    click('Reiniciar');
    click('Lecciones');
    flushSync(()=>host.querySelectorAll<HTMLButtonElement>('section button')[3].click());
    play('a1a8');
    expect(read().endings).toContain('1-0');
    click('←');
    click('Informe');
    expect(host.textContent).toContain('Precisión media');
    click('←');
    click('Supervivencia');
    click('3 minutos');
    expect(host.querySelectorAll('.square')).toHaveLength(64);
    click('←');
    click('Mi repertorio');
    click('Practicar');
    play('e2e4');
    expect(read().studied).toBe(1);
    click('←');
    click('←');
    expect(back).toHaveBeenCalledOnce();
  } finally {
    root.unmount();
    localStorage.removeItem('daily-training');
  }
});
