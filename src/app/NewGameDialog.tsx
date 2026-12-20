import { useEffect, useRef, useState } from 'react';
import { BOT_LEVELS } from '../engine/bot';
import { TIME_CONTROLS } from '../game/clock';
import type { Options } from './newGameOptions';

export function NewGameDialog({ initial, close, begin }: {
  initial: Options;
  close(): void;
  begin(value: Options): void;
}) {
  const [value, setValue] = useState(initial);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} aria-labelledby="new-title" onClose={close}>
    <h2 id="new-title">Nueva partida</h2>
    <form className="setup" onSubmit={event => { event.preventDefault(); begin(value); }}>
      <label>Modo
        <select value={value.mode} onChange={e => setValue({ ...value, mode: e.target.value as Options['mode'] })}>
          <option value="local">Dos jugadores (mismo dispositivo)</option>
          <option value="bot">Contra la máquina</option>
        </select>
      </label>
      {value.mode === 'bot' && <>
        <label>Nivel
          <select value={value.level} onChange={e => setValue({ ...value, level: Number(e.target.value) })}>
            {BOT_LEVELS.map(l => <option key={l.level} value={l.level}>{l.level} · {l.name} · Elo {l.elo}</option>)}
          </select>
        </label>
        <label>Tu color
          <select value={value.userColor} onChange={e => setValue({ ...value, userColor: e.target.value as Options['userColor'] })}>
            <option value="w">Blancas</option><option value="b">Negras</option><option value="random">Al azar</option>
          </select>
        </label>
      </>}
      <label>Reloj
        <select value={value.timeControl} onChange={e => setValue({ ...value, timeControl: e.target.value })}>
          <option value="">Sin reloj</option>
          {TIME_CONTROLS.map(tc => <option key={tc.label}>{tc.label}</option>)}
        </select>
      </label>
      <button type="button" onClick={close}>Cancelar</button>
      <button>Empezar</button>
    </form>
  </dialog>;
}
