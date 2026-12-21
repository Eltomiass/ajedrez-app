import { useEffect, useRef, useState } from 'react';
import { BOT_LEVELS } from '../engine/bot';
import { TIME_CONTROLS } from '../game/clock';
import { villainPortrait } from '../themes/villains';
import { MaiaElo } from './MaiaElo';
import type { Options } from './newGameOptions';

export function NewGameDialog({ initial, close, begin, fromPosition, busy, error }: {
  fromPosition?: boolean;
  busy?: boolean;
  error?: string;
  initial: Options;
  close(): void;
  begin(value: Options): void;
}) {
  const [value, setValue] = useState(initial);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog className="new-game" ref={dialog} aria-labelledby="new-title" onClose={close}
    onCancel={event => { if (busy) event.preventDefault(); }}>
    <h2 id="new-title">Nueva partida</h2>
    <form className="setup" onSubmit={event => { event.preventDefault(); begin(value); }}>
      {fromPosition && <strong>Desde esta posición · Juegas con {value.userColor === 'w' ? 'blancas' : 'negras'}</strong>}
      {!fromPosition && <label>Modo
        <select value={value.mode} onChange={e => setValue({ ...value, mode: e.target.value as Options['mode'] })}>
          <option value="local">Dos jugadores (mismo dispositivo)</option>
          <option value="bot">Contra la máquina</option>
        </select>
      </label>}
      {value.mode === 'bot' && <>
        <label>Tipo de rival
          <select value={value.engine} onChange={e => setValue({ ...value, engine: e.target.value as Options['engine'] })}>
            <option value="stockfish">Stockfish (niveles 1–8)</option>
            <option value="maia">Maia (juega como una persona)</option>
          </select>
        </label>
        {value.engine === 'maia' ? <>
          <MaiaElo value={value.maiaElo} change={maiaElo => setValue({ ...value, maiaElo })} />
          <small>Maia aprendió de millones de partidas de personas: comete errores humanos típicos de ese nivel.</small>
        </> : <div className="bot-levels" role="radiogroup" aria-label="Nivel de Stockfish">
          {BOT_LEVELS.map(({ level, name, rank, elo }) => (
            <label className="bot-card" key={level}>
              <input className="visually-hidden" type="radio" name="level" value={level}
                checked={value.level === level} onChange={() => setValue({ ...value, level })} />
              <img src={villainPortrait(level)} alt="" width="52" height="52" />
              <span>
                <strong>{name}</strong>
                <small>{rank} · Elo {elo}</small>
                <small>Nivel {level}</small>
              </span>
            </label>
          ))}
        </div>}
        {!fromPosition && <label>Tu color
          <select value={value.userColor} onChange={e => setValue({ ...value, userColor: e.target.value as Options['userColor'] })}>
            <option value="w">Blancas</option><option value="b">Negras</option><option value="random">Al azar</option>
          </select>
        </label>}
      </>}
      <label>Reloj
        <select value={value.timeControl} onChange={e => setValue({ ...value, timeControl: e.target.value })}>
          <option value="">Sin reloj</option>
          {TIME_CONTROLS.map(tc => <option key={tc.label}>{tc.label}</option>)}
        </select>
      </label>
      {error && <span role="alert">{error}</span>}
      <button type="button" disabled={busy} onClick={close}>Cancelar</button>
      <button disabled={busy}>Empezar</button>
    </form>
  </dialog>;
}
