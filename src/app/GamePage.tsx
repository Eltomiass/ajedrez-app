import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { botMove } from '../engine/bot';
import { blunderWarning, parseUci, threats, type Color, type GameSnapshot, type MoveInput } from '../game';
import { useTheme } from '../themes';
import { playSound, unlockAudio, vibrate, type Sound } from './feedback';
import { moveMoment } from '../game/rivalMoment';
import { useRivalChatter } from './useRivalChatter';
import { createClock, formatClock, pause, press, start, tick, TIME_CONTROLS, type ClockState } from '../game/clock';
import { createSavedGame, getSetting, saveGame, setSetting } from '../storage';
import { getEngine, getMaia, loadMaia, releaseEngine } from './engineService';
import { MaiaLoadNotice } from './MaiaLoadNotice';
import { useMaiaLoad } from './useMaia';
import { NewGameDialog } from './NewGameDialog';
import { villainPortrait } from '../themes/villains';
import { gameInfo, options, resolveMode, restoreMode, stockfishLabel, undoCount, type Mode, type Options } from './newGameOptions';
import { PlayableBoard } from './PlayableBoard';
import { useChessGame } from './useChessGame';
import { usePersistentGame } from './usePersistentGame';
import { Logo } from './Logo';
import { ResultBoard, type Ending } from './ResultToast';
import { useOpeningName } from './useOpeningName';
import './game.css';

const sides = { w: 'blancas', b: 'negras' };

/** Reloj guardado al salir del tablero (vive mientras la app esté abierta; al recargar se pierde). */
let parkedClock: { gameId: string; plies: number; clock: ClockState; before: ClockState[] } | null = null;
function statusText({ turn, inCheck }: GameSnapshot) {
  return 'Turno de las ' + sides[turn] + (inCheck ? ' · Jaque' : '');
}

function MoveList({ history }: Pick<GameSnapshot, 'history'>) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [history]);
  const pairs = new Map<number, Partial<Record<Color, string>>>();
  for (const move of history) {
    const pair = pairs.get(move.moveNumber) ?? {};
    pair[move.color] = move.san;
    pairs.set(move.moveNumber, pair);
  }
  return (
    <section className="moves">
      <h2>Jugadas</h2>
      {!history.length && <p>Aún no hay jugadas.</p>}
      <ol ref={list} aria-label="Historial de jugadas" tabIndex={0}>
        {Array.from(pairs, ([number, pair]) => (
          <li key={number}>
            <span>{number}.</span><strong>{pair.w ?? '…'}</strong><strong>{pair.b}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}


function Clock({ clock, color }: { clock: ClockState; color: Color }) {
  const ms = clock.remaining[color];
  return <div className={clock.running === color ? 'clock active' : 'clock'}>
    Reloj de las {sides[color]}
    <strong className={ms <= 10000 ? 'urgent' : ''}>{formatClock(ms)}</strong>
  </div>;
}

export function GamePage({ onShowGames, onShowAppearance, onReview, links }: {
  onShowGames(): void;
  onShowAppearance(): void;
  onReview(id: string): void;
  links: React.ReactNode;
}) {
  const { snapshot, game, play, undo, reset, load } = useChessGame();
  const persist = usePersistentGame(game, snapshot, load);
  const { history, turn, status, fen } = snapshot;
  const opening = useOpeningName(useMemo(() => history.map(m => m.fenAfter), [history]));
  const [orientation, setOrientation] = useState<Color>('w');
  const [mode, setMode] = useState<Mode>();
  const [preferences, setPreferences] = useState(options());
  const [setup, setSetup] = useState(false);
  const [warning, setWarning] = useState('');
  const [failed, setFailed] = useState(false);
  const [ending, setEnding] = useState<Ending>();
  const [revision, setRevision] = useState(0);
  const [clock, setClock] = useState<ClockState>();
  const beforeMoves = useRef<ClockState[]>([]);
  const finished = !!ending || status.kind !== 'playing';
  const bot = mode?.mode === 'bot';
  const maia = bot && mode.engine === 'maia';
  const { state: maiaState } = useMaiaLoad();
  const thinking = bot && !finished && turn !== mode.userColor;

  const { appearance } = useTheme();
  const [pending, setPending] = useState<{ input: MoveInput; message: string }>();
  const [radar, setRadar] = useState(false);
  const radarColor = bot ? mode.userColor : turn;
  const attacks = useMemo(() => radar ? threats(fen, radarColor) : [], [radar, fen, radarColor]);
  const rival = bot && !finished && appearance.chatter ? maia ? 'maia' : mode.level : undefined;
  const chatter = useRivalChatter(rival, !thinking && !setup, fen, revision);

  function feedback(kind: Sound) {
    if (appearance.sounds) playSound(kind);
    if (appearance.vibration) vibrate(kind);
  }

  function clearHints() {
    setPending(undefined);
    setRadar(false);
  }

  function configure(value: Mode) {
    clearHints();
    setMode(value);
    setOrientation(value.userColor);
    const tc = TIME_CONTROLS.find(t => t.label === value.timeControl);
    setClock(tc && createClock(tc));
    beforeMoves.current = [];
    setFailed(false);
    setRevision(n => n + 1);
  }

  useEffect(() => {
    if (!persist.ready) return;
    let active = true;
    async function restore() {
      const saved = persist.current();
      const [last, current] = await Promise.all([getSetting('newGameOptions'), getSetting('currentGameMode')])
        .catch(() => {
          if (active) setWarning('No se pudieron leer las preferencias.');
          return [undefined, undefined];
        });
      if (!active) return;
      const value = restoreMode(saved, current);
      setPreferences(options(last));
      configure(value);
      const parked = parkedClock;
      parkedClock = null;
      if (parked && saved && parked.gameId === saved.id && parked.plies === saved.moves.length) {
        setClock(parked.clock);
        beforeMoves.current = parked.before;
      }
      if (saved) {
        void setSetting('currentGameMode', value).catch(() => setWarning('No se pudo guardar el modo de partida.'));
      }
      if (!saved && current) persist.startNew(gameInfo(value));
      if (saved?.termination === 'tiempo' || saved?.termination === 'abandono') {
        setEnding({ kind: saved.termination, winner: saved.result === '1-0' ? 'w' : 'b' });
      }
    }
    void restore();
    return () => { active = false; };
  }, [persist.ready]);

  function finish(loser: Color, reason: 'tiempo' | 'abandono') {
    const winner = loser === 'w' ? 'b' : 'w';
    clearHints();
    feedback('end');
    setEnding({ kind: reason, winner });
    if (!persist.current() && mode) persist.open(createSavedGame(game, gameInfo(mode)));
    void persist.finish(winner === 'w' ? '1-0' : '0-1', reason);
  }

  function advance(now: number) {
    if (!clock) return;
    const next = tick(clock, now);
    if (next.flagged) {
      finish(next.flagged, 'tiempo');
      setClock(pause(next, now));
    } else setClock(next);
    return next;
  }

  const onTick = useEffectEvent(() => {
    if (!finished) advance(performance.now());
  });
  useEffect(() => {
    if (!clock?.running || finished) return;
    const timer = window.setInterval(onTick, 100);
    return () => window.clearInterval(timer);
  }, [clock?.running, finished]);

  function requestMove(input: MoveInput) {
    const message = bot && appearance.blunderAlerts && blunderWarning(fen, input);
    if (message) {
      setPending({ input, message });
      feedback('error');
    } else move(input);
  }

  function move(input: MoveInput) {
    if (finished || game.fen !== fen) return false;
    const now = performance.now();
    const current = advance(now);
    if (current?.flagged) return false;
    const played = play(input);
    if (!played) return false;
    clearHints();
    feedback(game.isOver() ? 'end' : played.san.endsWith('+') ? 'check' :
      played.captured ? 'capture' : played.san.startsWith('O-O') ? 'castle' : 'move');
    if (rival && mode && !game.isOver()) {
      const moment = moveMoment(fen, played, mode.userColor);
      if (moment) chatter.speak(moment);
    }
    if (current) {
      beforeMoves.current.push(current);
      const next = press(current.running ? current : start(current, turn, now), now);
      setClock(game.isOver() ? pause(next, now) : next);
    }
    return true;
  }

  const respond = useEffectEvent((uci: string | null, position: string) => {
    if (!thinking || position !== fen) return;
    const input = uci && parseUci(uci);
    if (!input || !move(input)) setFailed(true);
  });
  useEffect(() => {
    if (!thinking || failed) return;
    let active = true;
    let engine: ReturnType<typeof getEngine> | undefined;
    const timer = window.setTimeout(async () => {
      try {
        let uci: string | null;
        if (mode.engine === 'maia') {
          await loadMaia();
          if (!active) return;
          const priorFens = [game.initialFen, ...history.map(m => m.fenAfter)].slice(0, -1);
          uci = await getMaia().move(fen, { elo: mode.maiaElo, oppoElo: mode.maiaElo, priorFens });
        } else {
          engine = getEngine('bot');
          uci = await botMove(engine, fen, mode.level);
        }
        if (active) respond(uci, fen);
      } catch {
        if (active) setFailed(true);
      }
    }, 400);
    return () => {
      active = false;
      window.clearTimeout(timer);
      engine?.stop();
    };
  }, [thinking, failed, fen, mode, game, history]);
  useEffect(() => () => releaseEngine('bot'), []);

  // Al salir del tablero (Mis partidas, Apariencia…) se guarda el tiempo que queda,
  // para que al volver no se reinicie el reloj.
  const latest = useRef({ clock, plies: history.length, before: beforeMoves.current });
  latest.current = { clock, plies: history.length, before: beforeMoves.current };
  useEffect(() => () => {
    const { clock: c, plies, before } = latest.current;
    const id = persist.current()?.id;
    // Solo guardar (nunca borrar aquí): en desarrollo React monta y desmonta dos veces al empezar.
    if (c && id) parkedClock = { gameId: id, plies, clock: pause(c, performance.now()), before };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function begin(input: Options) {
    if (appearance.sounds) unlockAudio();
    const value = resolveMode(input);
    reset();
    persist.startNew(gameInfo(value));
    configure(value);
    setPreferences(input);
    setSetup(false);
    setEnding(undefined);
    setWarning('');
    Promise.all([setSetting('newGameOptions', input), setSetting('currentGameMode', value)])
      .catch(() => setWarning('No se pudieron guardar las preferencias.'));
  }

  function switchToStockfish() {
    if (!mode) return;
    const next: Mode = { ...mode, engine: 'stockfish', level: 3 };
    const info = gameInfo(next);
    const saved = persist.current();
    const record = saved && { ...saved, ...info };
    if (record) persist.open(record);
    else persist.startNew(info);
    setMode(next);
    setFailed(false);
    setPreferences(next);
    Promise.all([setSetting('newGameOptions', next), setSetting('currentGameMode', next), record && saveGame(record)])
      .catch(() => setWarning('No se pudo guardar el cambio de rival.'));
  }

  if (!persist.ready || !mode) return <main className="app">Cargando…</main>;
  const count = undoCount(mode, turn, history.length);
  function takeBack() {
    if (!count || ending) return;
    clearHints();
    setFailed(false);
    setRevision(n => n + 1);
    let previous;
    for (let i = 0; i < count; i++) {
      undo();
      previous = beforeMoves.current.pop();
    }
    if (clock) {
      const restored = previous ?? pause(clock, performance.now());
      setClock(restored.running ? start(restored, game.turn, performance.now()) : restored);
    }
  }

  const id = persist.current()?.id;
  const bottom = bot ? mode.userColor : orientation;
  return <main className={clock ? 'game timed' : 'game'}>
    <header className="play-header">
      <Logo />
      <h1 className="visually-hidden">Ajedrez</h1>
      <div role="status" className={finished ? '' : 'turn ' + turn}>
        {!finished && (thinking && !failed ? 'La máquina está pensando…' : statusText(snapshot))}
      </div>
      <nav className="play-actions">
        <button onClick={onShowGames}>Mis partidas</button>
        <button onClick={onShowAppearance}>Apariencia</button>
        {links}
      </nav>
    </header>
    {(warning || persist.error) && <p role="alert">{persist.error || warning}</p>}
    <div>
      <div className="player-row">
        {maia ? <strong>Maia (Elo {mode.maiaElo})</strong> : bot && (
          <strong className="opponent">
            <img src={villainPortrait(mode.level)} alt="" width="36" height="36" />
            {stockfishLabel(mode.level)}
          </strong>
        )}
        {chatter.line && <span role="status" className="rival-bubble">{chatter.line}</span>}
        {clock && <Clock clock={clock} color={bottom === 'w' ? 'b' : 'w'} />}
      </div>
      {pending && <div role="alert" className="move-warning">
        <strong>{pending.message}</strong>
        <button onClick={() => move(pending.input)}>Jugar igual</button>
        <button autoFocus onClick={() => setPending(undefined)}>Pensarlo</button>
      </div>}
      <ResultBoard status={ending ?? status} userColor={mode.userColor} rival={bot ? maia ? 'maia' : mode.level : undefined}>
        <PlayableBoard key={revision} game={game} snapshot={snapshot} orientation={orientation}
          locked={thinking || finished || !!pending} play={requestMove} arrows={attacks} />
      </ResultBoard>
      {clock && <div className="player-row">{bot && <strong>Tú</strong>}<Clock clock={clock} color={bottom} /></div>}
    </div>
    <aside>
      {thinking && maia && <MaiaLoadNotice retry={() => setFailed(false)} />}
      {thinking && failed && maia && <button onClick={switchToStockfish}>Jugar contra Stockfish</button>}
      {thinking && failed && (!maia || maiaState.status !== 'error') && <button onClick={() => setFailed(false)}>Falló el motor. Reintentar</button>}
      {clock && !clock.running && !finished && !!history.length &&
        <button onClick={() => setClock(start(clock, turn, performance.now()))}>Reanudar reloj</button>}
      <div className="controls">
        <button onClick={() => setSetup(true)}>Nueva partida</button>
        <button disabled={!count || !!ending} onClick={takeBack}>Deshacer</button>
        <button onClick={() => setOrientation(orientation === 'w' ? 'b' : 'w')}>Girar tablero</button>
      </div>
      {!finished && <button className="radar" aria-pressed={radar} onClick={() => setRadar(!radar)}>
        Amenazas 🎯{radar && !attacks.length && ' · Ninguna'}
      </button>}
      {radar && <span role="status" className="visually-hidden">
        {attacks.map(a => a.from + ' ataca ' + a.to).join(', ')}
      </span>}
      {bot && !finished && <button onClick={() => {
        if (!window.confirm('¿Abandonar esta partida?')) return;
        const now = performance.now();
        const current = advance(now);
        if (current?.flagged) return;
        if (current) setClock(pause(current, now));
        finish(mode.userColor, 'abandono');
      }}>Abandonar</button>}
      {bot && finished && id && <button onClick={() => onReview(id)}>Analizar esta partida</button>}
      {opening && <p className="opening-name" aria-live="polite">📖 {opening}</p>}
      <MoveList history={history} />
    </aside>
    {setup && <NewGameDialog initial={preferences} close={() => setSetup(false)} begin={begin} />}
  </main>;
}
