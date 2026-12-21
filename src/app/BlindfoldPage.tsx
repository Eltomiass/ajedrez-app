import { useEffect, useRef, useState } from 'react';
import { BlindfoldSession, type ChatMessage } from '../blindfold';
import { BOT_LEVELS, botLevel } from '../engine/bot';
import { villainPortrait } from '../themes/villains';
import { MaiaElo } from './MaiaElo';
import { SchoolPage } from './SchoolPage';
import { StudyBoard } from './StudyBoard';
import { createBlindfoldDeps, type RivalChoice } from './blindfoldDeps';
import { listen, speak, stopSpeaking } from './speech';
import './blindfold.css';

export function BlindfoldPage({ onBack, active = true }: { onBack(): void; active?: boolean }) {
  const [school, setSchool] = useState(false);
  const [color, setColor] = useState('w');
  const [feedback, setFeedback] = useState<'teacher' | 'exam'>('teacher');
  const [rival, setRival] = useState<RivalChoice>({ engine: 'maia', elo: 1200 });
  const [read, setRead] = useState(true);
  const [session, setSession] = useState<BlindfoldSession>();
  const [coach, setCoach] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [peek, setPeek] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const mic = useRef<AbortController | null>(null);
  const audio = useRef(0);
  const queue = useRef(Promise.resolve());
  const enabled = useRef(false);

  function silence() {
    audio.current++;
    queue.current = stopSpeaking().catch(() => {});
  }
  useEffect(() => {
    enabled.current = active && read;
    return () => {
      if (enabled.current) silence();
      enabled.current = false;
    };
  }, [active, read]);
  useEffect(() => {
    if (!active) {
      setListening(false);
      setPeek(0);
    }
    return () => mic.current?.abort();
  }, [active]);
  useEffect(() => {
    if (active && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, active]);
  const peeking = peek > 0;
  useEffect(() => {
    if (!peeking) return;
    const end = Date.now() + 4000;
    const timer = setInterval(() => setPeek(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [peeking]);

  async function narrate(batch: ChatMessage[], token: number) {
    try {
      for (const message of batch) {
        if (token !== audio.current || !enabled.current) return;
        if (message.from !== 'you') await speak(message.text);
      }
    } catch {
      if (token === audio.current) setError('No pude leer en voz alta. Puedes seguir por escrito.');
    }
  }

  async function play(text?: string) {
    setThinking(true);
    setError('');
    setDraft('');
    try {
      let batch: ChatMessage[];
      if (session && text) {
        batch = await session.say(text);
      } else {
        const deps = await createBlindfoldDeps(rival);
        const userColor = color === 'random' ? Math.random() < .5 ? 'w' : 'b' : color === 'b' ? 'b' : 'w';
        const game = new BlindfoldSession({ userColor, feedback }, deps);
        batch = await game.start();
        setCoach(deps.coachName === 'Profesor clásico' ? deps.coachName : 'Profesor: ' + deps.coachName);
        setSession(game);
      }
      setMessages(previous => [...previous, ...batch]);
      if (batch.some(message => message.action === 'peek')) setPeek(4);
      if (enabled.current) {
        const token = audio.current;
        queue.current = queue.current.then(() => narrate(batch, token));
      }
    } catch {
      setError(session ? 'Falló el motor. Si no responde, inicia otra partida.' :
        'No se pudo iniciar la partida. Vuelve a intentarlo o elige otro rival.');
    } finally { setThinking(false); }
  }

  async function dictate() {
    const controller = new AbortController();
    mic.current = controller;
    setListening(true);
    setError('');
    silence();
    try {
      await queue.current;
      const phrase = await listen({ signal: controller.signal });
      if (!controller.signal.aborted) void play(phrase);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'No pude escucharte.');
    } finally {
      if (mic.current === controller) {
        mic.current = null;
        setListening(false);
      }
    }
  }

  if (school) return <SchoolPage onBack={() => setSchool(false)} />;
  const busy = listening || thinking || !!peek;
  const disabled = busy || session?.isOver;
  const toggle = <label className="read"><input type="checkbox" role="switch" checked={read}
    onChange={e => setRead(e.target.checked)} /> Leer en voz alta</label>;
  const heading = <div className="blind-row"><button onClick={onBack}>← Partida</button>
    <h1>A ciegas</h1><span className="dots" aria-label="Página 2 de 2">○ ●</span></div>;
  const status = <div role="status">{listening ? 'Escuchando…' : thinking ? 'Pensando…' : error}</div>;
  if (!session) return <main className="blind">
    {heading}
    <p>Imagina el tablero y dicta o escribe tus jugadas. Prueba con «caballo efe tres».</p>
    <button disabled={thinking} onClick={() => setSchool(true)}>Escuela de visualización</button>
    <fieldset className="setup" disabled={thinking}>
      <label>Tu color<select value={color} onChange={e => setColor(e.target.value)}>
        <option value="w">Blancas</option><option value="b">Negras</option><option value="random">Al azar</option>
      </select></label>
      <label>Rival<select value={rival.engine} onChange={e => setRival(e.target.value === 'maia'
        ? { engine: 'maia', elo: 1200 } : { engine: 'stockfish', level: 1 })}>
        <option value="maia">Maia</option><option value="stockfish">Stockfish</option>
      </select></label>
      {rival.engine === 'maia' ? <MaiaElo value={rival.elo} change={elo => setRival({ engine: 'maia', elo })} />
        : <div className="bot-levels" role="radiogroup" aria-label="Nivel de Stockfish">
          {BOT_LEVELS.map(({ level, name, rank, elo }) => <label className="bot-card" key={level}>
            <input className="visually-hidden" type="radio" name="blind-level" checked={rival.level === level}
              onChange={() => setRival({ engine: 'stockfish', level })} />
            <img src={villainPortrait(level)} alt="" width="52" height="52" />
            <span><strong>{name}</strong><small>{rank} · Elo {elo}</small><small>Nivel {level}</small></span>
          </label>)}
        </div>}
      <strong>Modo</strong>
      {(['teacher','exam'] as const).map(mode => <label className="read" key={mode}>
        <input type="radio" name="feedback" checked={feedback === mode} onChange={() => setFeedback(mode)} />
        {mode === 'teacher' ? 'Profesor: comenta cada jugada' : 'Examen: solo avisa si la jugada es imposible'}
      </label>)}
      {toggle}
    </fieldset>
    <button className="primary" disabled={thinking} onClick={() => play()}>Empezar</button>
    {status}
  </main>;

  const stats = session.stats;
  return <main className="blind chat">
    {heading}
    <div className="blind-row"><small>{coach}</small>{toggle}</div>
    <div className="blind-row">
      <button disabled={busy} onClick={() => {
        silence();
        setMessages([]);
        setSession(undefined);
        setDraft('');
        setError('');
      }}>Nueva partida</button>
      <button disabled={disabled} onClick={() => play('me rindo')}>Rendirse</button>
    </div>
    <div className="blind-stats">{['Jugadas','Racha','Mejor','Espiadas','Errores'].map((label,i) =>
      <span key={label} title={i === 4 ? 'Errores de visualización' : label}>
        <b>{[stats.moves,stats.streak,stats.bestStreak,stats.peeks,stats.visualizationMistakes][i]}</b>{label}
      </span>)}</div>
    <div className="peek">
      {peek > 0 && <span className="peek-badge">Se oculta en {peek} s</span>}
      <StudyBoard fen={session.fen} color={session.options.userColor} blind={peek === 0} />
    </div>
    <div role="log" ref={log}>
      {messages.map(m => <article key={m.id} className={m.from + ' ' + (m.tone ?? '')}>
        <strong>{m.from === 'you' ? 'Tú' : m.from === 'coach' ? 'Profesor' : rival.engine === 'maia' ? 'Maia'
          : <><img width="32" height="32" alt="" src={villainPortrait(rival.level)} /> {botLevel(rival.level).name}</>}</strong>
        {m.text}
      </article>)}
    </div>
    {status}
    {!session.isOver && <>
      <div className="blind-row">
        <button disabled={disabled} onClick={() => play('espiar')}>Espiar 👀</button>
        <button className="primary mic" disabled={disabled} aria-label="Dictar jugada" onClick={dictate}>🎤</button>
        <button disabled={disabled} onClick={() => play('pista')}>Pista</button>
      </div>
      <form className="blind-row" onSubmit={e => {
        e.preventDefault();
        if (!disabled && draft.trim()) void play(draft.trim());
      }}>
        <input aria-label="Jugada u orden" placeholder="Jugada u orden" disabled={disabled}
          value={draft} onChange={e => setDraft(e.target.value)} />
        <button disabled={disabled || !draft.trim()}>Enviar</button>
      </form>
    </>}
  </main>;
}
