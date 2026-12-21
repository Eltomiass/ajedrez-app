import { useEffect, useRef, useState } from 'react';
import { AdvantageGraph } from '../analysis/AdvantageGraph';
import { EnginePanel, useReviewEngine } from '../analysis/EnginePanel';
import { EvalBar } from '../analysis/EvalBar';
import { AccuracyPanel, TeacherPanel } from '../analysis/TeacherPanel';
import { Board, type BoardProps } from '../board/Board';
import { MAIA_ELOS } from '../engine/maia';
import { ChessGame, fenAfterLine, parseUci, threats, type Color, type GameSnapshot } from '../game';
import { createSavedGame, getGame, getSetting, saveActiveGame, toChessGame, type SavedGame } from '../storage';
import { NewGameDialog } from './NewGameDialog';
import { gameInfo, options, type Options } from './newGameOptions';
import { MOVE_CLASS_LABEL, MOVE_CLASS_SYMBOL } from '../teacher';
import { useMaiaPrediction } from './useMaia';
import { useGameAnalysis } from './useAnalysis';
import { ReviewCoachChat } from './ReviewCoachChat';
import { gameDate, playersLabel, resultLabel } from './gamesFormat';
import { Logo } from './Logo';
import './game.css';
import './review.css';

interface ReviewPageProps {
  gameId: string;
  initialPly?: number;
  onBack(): void;
  onPlay(): void;
}

export function ReviewPage({ gameId, initialPly = 0, onBack, onPlay }: ReviewPageProps) {
  const [radar, setRadar] = useState(false);
  const [setup, setSetup] = useState<{ fen: string; initial: Options }>();
  const [busy, setBusy] = useState(false);
  const [setupError, setSetupError] = useState('');

  async function prepare(position: GameSnapshot) {
    setSetupError('');
    const last = await getSetting('newGameOptions').catch(() => undefined);
    setSetup({ fen: position.fen, initial: { ...options(last), mode: 'bot', userColor: position.turn } });
  }

  async function begin(input: Options) {
    if (!setup || busy) return;
    setBusy(true);
    try {
      const game = new ChessGame(setup.fen);
      const mode = { ...input, mode: 'bot' as const, userColor: game.turn };
      await saveActiveGame(createSavedGame(game, gameInfo(mode)), mode);
      onPlay();
    } catch {
      setSetupError('No se pudo guardar la partida. Inténtalo de nuevo.');
      setBusy(false);
    }
  }
  const [data, setData] = useState<{ game: SavedGame; history: GameSnapshot['history'] }>();
  const [error, setError] = useState(false);
  const [orientation, setOrientation] = useState<Color>('w');
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState('Profesor');
  const [step, setStep] = useState<number | null>(null);
  const [preview, setPreview] = useState<string>();
  const [selectedElo, setSelectedElo] = useState<number>();
  const [depth, setDepth] = useState(12);
  const { state, start, cancel } = useGameAnalysis(data?.game ?? null);
  const review = state.status === 'done' ? state.review : undefined;
  const positions = state.status === 'done' ? state.analysis.positions :
    state.status === 'running' ? state.partial : [];
  const reviewed = review?.moves[index - 1];
  const variant = step !== null && reviewed;
  const line = variant ? positions[index - 1].lines[0]?.pv ?? (variant.bestMove ? [variant.bestMove] : []) : [];
  const cursor = variant ? step : index;
  const list = useRef<HTMLOListElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const total = data?.history.length ?? 0;

  const limit = variant ? variant.bestLineSan.length : total;

  useEffect(() => {
    let active = true;
    setData(undefined);
    setError(false);
    getGame(gameId).then(game => {
      if (!active) return;
      if (!game) throw new Error('Partida no encontrada');
      const { history } = toChessGame(game).snapshot();
      setSelectedElo(undefined);
      setOrientation(game.userColor ?? 'w');
      setStep(null);
      setIndex(Math.max(0, Math.min(history.length, initialPly)));
      setData({ game, history });
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [gameId, initialPly]);

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target instanceof HTMLSelectElement || target?.closest?.('dialog, input, textarea, [contenteditable]')) return;
      const seek = variant ? setStep : setIndex;
      switch (event.key) {
        case 'Home': seek(0); break;
        case 'End': seek(limit); break;
        case 'ArrowLeft': seek(Math.max(0, cursor - 1)); break;
        case 'ArrowRight': seek(Math.min(limit, cursor + 1)); break;
        default: return;
      }
      event.preventDefault();
    }
    window.addEventListener('keydown', navigate);
    return () => window.removeEventListener('keydown', navigate);
  }, [cursor, limit, variant]);

  useEffect(() => {
    const container = list.current;
    if (!container) return;
    const item = container.children[index - 1] as HTMLElement | undefined;
    if (!item) container.scrollTop = 0;
    else if (item.offsetTop < container.scrollTop ||
      item.offsetTop + item.offsetHeight > container.scrollTop + container.clientHeight) {
      container.scrollTop = item.offsetTop - (container.clientHeight - item.offsetHeight) / 2;
    }
  }, [index, tab, review]);

  const move = data?.history[index - 1];
  const fen = variant ? fenAfterLine(variant.fenBefore, line, cursor) : move?.fenAfter ?? data?.game.startFen;
  const position = fen && new ChessGame(fen).snapshot();
  useEffect(() => setRadar(false), [fen]);
  const attacks = radar && position ? threats(position.fen, position.turn) : [];
  const engine = useReviewEngine(fen ?? null);
  const game = data?.game;
  const rating = (game?.userColor === 'w' ? game.whiteElo : game?.userColor === 'b' ? game.blackElo : undefined) || 1200;
  const elo = selectedElo ?? MAIA_ELOS.reduce((a, b) => Math.abs(b - rating) < Math.abs(a - rating) ? b : a);
  const showMaia = tab === 'Motor' && engine.choice === 'maia';
  const past = data ? [data.game.startFen, ...data.history.map(m => m.fenAfter)] : [];
  const priorFens = past.slice(0, variant ? index - 1 : index);
  if (showMaia && variant) {
    for (let i = 0; i < cursor; i++) priorFens.push(fenAfterLine(variant.fenBefore, line, i));
  }
  const human = useMaiaPrediction(fen, { elo, enabled: showMaia, priorFens });
  const saved = variant ? cursor === 0 ? positions[index - 1] : undefined : positions[index];
  const score = engine.result?.lines[0]?.score ?? saved?.score;
  const arrows: NonNullable<BoardProps['arrows']> = [];
  function addArrow(uci: string | null | undefined, color: 'best' | 'played' | 'alt') {
    const input = uci && parseUci(uci);
    if (input) arrows.push({ ...input, color });
  }
  if (showMaia) {
    addArrow(human.prediction?.moves[0]?.uci, 'alt');
  } else if (variant && !cursor) {
    addArrow(variant.uci, 'played');
    addArrow(variant.bestMove, 'best');
  } else {
    if (tab === 'Motor' && engine.result?.lines.some(l => l.pv[0] === preview)) addArrow(preview, 'alt');
    addArrow(engine.result?.bestMove, 'best');
  }

  function jump(ply: number) {
    setStep(null);
    setIndex(ply);
    setPreview(undefined);
  }
  function openVariant(firstStep: number) {
    setStep(firstStep);
    board.current?.scrollIntoView({ block: 'nearest' });
  }
  const seek = variant ? setStep : jump;
  const current = variant ? 'Variante · ' + (variant.bestLineSan[cursor - 1] ?? 'Antes de ' + variant.san) :
    move ? `${move.moveNumber}${move.color === 'w' ? '.' : '…'} ${move.san}` : 'Posición inicial';

  return (
    <main className="game review">
      {setup && <NewGameDialog initial={setup.initial} fromPosition busy={busy} error={setupError}
        close={() => setSetup(undefined)} begin={begin} />}
      <header>
        <Logo />
        <div>
          <h1>{data ? playersLabel(data.game) : 'Revisar partida'}</h1>
          {data && <p>{gameDate(data.game)} · {resultLabel(data.game.result)}</p>}
        </div>
        <button onClick={onBack}>Mis partidas</button>
      </header>
      {error ? <p role="alert">No se pudo cargar la partida.</p> : !data || !position ?
        <p role="status">Cargando…</p> : <>
          <div className="review-board" ref={board}>
            <EvalBar score={score} orientation={orientation} />
            <div role="img" aria-label={`Tablero desde las ${orientation === 'w' ? 'blancas' : 'negras'} · ${current}`}>
              <div inert>
                <Board board={position.board} orientation={orientation} selected={null} legalTargets={[]}
                  arrows={radar ? attacks : arrows}
                  lastMove={variant ? parseUci(line[cursor - 1] ?? '') : move ?? null}
                  checkSquare={position.checkSquare} canDrag={() => false} onMove={() => {}} onSquareClick={() => {}} />
              </div>
            </div>
          </div>
          <aside aria-label="Reproducción">
            <div className="review-controls">
              <button disabled={!cursor} aria-label="Ir al inicio" onClick={() => seek(0)}>⏮</button>
              <button disabled={!cursor} aria-label="Jugada anterior" onClick={() => seek(cursor - 1)}>◀</button>
              <button disabled={cursor === limit} aria-label="Jugada siguiente" onClick={() => seek(cursor + 1)}>▶</button>
              <button disabled={cursor === limit} aria-label="Ir al final" onClick={() => seek(limit)}>⏭</button>
              <button onClick={() => setOrientation(orientation === 'w' ? 'b' : 'w')}>Girar</button>
            </div>
            <div className="review-tools">
              <button disabled={position.status.kind !== 'playing'} onClick={() => prepare(position)}>Jugar desde aquí ▶</button>
              <button aria-pressed={radar} onClick={() => setRadar(!radar)}>
                Amenazas 🎯{radar && !attacks.length && ' · Ninguna'}
              </button>
              {radar && <span role="status" className="visually-hidden">
                {attacks.map(a => a.from + ' ataca ' + a.to).join(', ')}
              </span>}
            </div>
            <div className="review-tabs" role="group" aria-label="Panel del visor">
              {['Profesor', 'Motor', 'Jugadas'].map(name =>
                <button key={name} aria-pressed={tab === name}
                  onClick={() => { setTab(name); setPreview(undefined); }}>{name}</button>)}
            </div>
            {tab === 'Profesor' && state.status === 'done' &&
              <TeacherPanel elo={rating} maiaSelected={engine.choice === 'maia'} review={state.review} index={index} color={data.game.userColor}
                onJump={jump} onVariant={openVariant} />}
            <strong aria-live="polite">{current} · {cursor} de {limit}</strong>
            {variant && <section className="review-card">
              {!showMaia && !cursor && <p>Jugada en naranja · {variant.san} / Mejor en verde · {variant.bestSan}</p>}
              <div>{variant.bestLineSan.map((san, i) =>
                <button key={i} aria-current={cursor === i + 1 ? 'step' : undefined}
                  onClick={() => setStep(i + 1)}>{san}</button>)}</div>
              <button onClick={() => setStep(null)}>Volver a la partida</button>
            </section>}
            {state.status === 'running' && <div className="review-card">
              <span role="status">Analizando… {state.done} de {state.total} posiciones</span>
              <progress aria-label="Análisis" value={state.done} max={state.total} />
              <button disabled={state.done === state.total} onClick={cancel}>
                {state.done === state.total ? 'Guardando…' : 'Cancelar'}
              </button>
            </div>}
            {tab === 'Profesor' && <>
              {state.status === 'loading' && <p role="status">Cargando análisis…</p>}
              {(state.status === 'idle' || state.status === 'error') && <section className="review-card">
                <h2>Revisión del profesor</h2>
                {state.status === 'error' && <p role="alert">{state.message}</p>}
                <p>El motor revisará cada jugada (puede tardar 1–3 minutos).</p>
                <label>Profundidad <select value={depth} onChange={e => setDepth(Number(e.target.value))}>
                  <option value={10}>Rápido (10)</option>
                  <option value={12}>Normal (12)</option>
                  <option value={16}>Profundo (16)</option>
                </select></label>
                <button className="analyze" onClick={() => start(depth)}>
                  {state.status === 'error' ? 'Reintentar' : 'Analizar partida'}
                </button>
              </section>}
            </>}
            <AdvantageGraph positions={positions} total={total} index={index} moves={review?.moves} onJump={jump} />
            {tab === 'Profesor' && state.status === 'done' && <>
              <AccuracyPanel review={state.review} color={data.game.userColor} />
              <ReviewCoachChat review={state.review} me={data.game.userColor}
                result={data.game.result as '1-0' | '0-1' | '1/2-1/2' | '*'} onJump={jump} />
              {state.newExercises > 0 && <p role="status">{state.newExercises === 1 ?
                'Se creó 1 ejercicio' : `Se crearon ${state.newExercises} ejercicios`} con tus errores.</p>}
            </>}
            {tab === 'Motor' && <EnginePanel engine={engine} onPreview={setPreview}
              elo={elo} change={setSelectedElo} human={human}
              played={variant ? cursor === 0 ? variant.uci : undefined : data.history[index]?.uci} />}
            {tab === 'Jugadas' && <section className="moves">
              <ol ref={list} aria-label="Jugadas">
                {data.history.map((entry, i) => {
                  const category = review?.moves[i]?.classification;
                  return <li key={i}>
                    <button aria-current={index === i + 1 ? 'step' : undefined} onClick={() => jump(i + 1)}>
                      {entry.moveNumber}{entry.color === 'w' ? '.' : '…'} {entry.san}{' '}
                      {category && <span className="badge" data-class={category} role="img"
                        aria-label={MOVE_CLASS_LABEL[category]} title={MOVE_CLASS_LABEL[category]}>
                        {MOVE_CLASS_SYMBOL[category] || '✓'}
                      </span>}
                    </button>
                  </li>;
                })}
              </ol>
            </section>}
          </aside>
        </>}
    </main>
  );
}
