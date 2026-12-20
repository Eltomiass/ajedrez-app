import { useEffect, useState } from 'react';
import { ChessGame, parseUci, type MoveInput } from '../game';
import { deleteExercise, listExercises, updateExercise } from '../storage';
import { dueExercises, MOVE_CLASS_LABEL, type Exercise } from '../teacher';
import { attempt, dueLabel } from './exerciseFlow';
import { PlayableBoard } from './PlayableBoard';
import { useChessGame } from './useChessGame';
import { Logo } from './Logo';

function Progress({ ex, now }: { ex: Exercise; now: number }) {
  return <div className="progress">
    <span role="img" aria-label={`Caja ${ex.box} de 5`}>{'★'.repeat(ex.box)}{'☆'.repeat(5 - ex.box)}</span>
    {' · '}{dueLabel(ex.due, now)}
  </div>;
}

interface Props {
  onBack(): void;
  onReview(id: string, ply: number): void;
}

export function ExercisesPage({ onBack, onReview }: Props) {
  const [all, setAll] = useState<Exercise[]>();
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    listExercises().then(setAll).catch(() => setError('No se pudieron cargar los ejercicios.'));
    const timer = window.setInterval(() => setNow(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);
  const due = dueExercises(all ?? [], now);
  const current = queue[0];
  function next() {
    setNow(Date.now());
    setQueue(q => q.slice(1));
  }
  return <main className={current ? 'game practice' : 'game games'}>
    <header>
      <Logo />
      <h1>Entrena con tus errores</h1>
      {current && <button onClick={() => setQueue([])}>Volver a la lista</button>}
      <button onClick={onBack}>Mis partidas</button>
    </header>
    {error && <p role="alert">{error}</p>}
    {current ? <Puzzle key={current.id} ex={current} onReview={onReview} next={next}
      onChange={updated => setAll(items => items?.flatMap(item =>
        item.id !== current.id ? [item] : updated ? [updated] : []))} /> :
      !all ? !error && <p>Cargando…</p> : <>
        <header>
          <strong>Pendientes hoy: {due.length} · Total: {all.length}</strong>
          {!!all.length && <button onClick={() => setQueue(due.length ? due : [...all].sort((a,b) => a.box - b.box))}>
            {due.length ? 'Empezar' : 'Practicar igualmente'}
          </button>}
        </header>
        {!all.length && <p>Analiza una partida en el visor de Mis partidas para crear ejercicios con tus errores.</p>}
        <ul>{all.map(ex => <li key={ex.id}>
          <div>Jugada {Math.ceil(ex.ply / 2)} · {ex.color === 'w' ? 'Blancas' : 'Negras'} · {ex.playedSan}</div>
          <Progress ex={ex} now={now} />
        </li>)}</ul>
      </>}
  </main>;
}

function Puzzle({ ex, onReview, next, onChange }: Pick<Props, 'onReview'> & {
  ex: Exercise;
  next(): void;
  onChange(updated?: Exercise): void;
}) {
  const { game, snapshot, play, undo } = useChessGame(() => new ChessGame(ex.fen));
  const [result, setResult] = useState<ReturnType<typeof attempt>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const done = result?.updated;
  const arrow = done && !result.solved && parseUci(ex.solutions[0]);

  async function save(updated?: Exercise) {
    setBusy(true);
    setError('');
    try {
      if (updated) await updateExercise(updated);
      else await deleteExercise(ex.id);
      onChange(updated);
      if (!updated) next();
    } catch {
      setError(updated ? 'No se pudo guardar el progreso.' : 'No se pudo borrar el ejercicio.');
    } finally {
      setBusy(false);
    }
  }

  function answer(input: MoveInput) {
    const move = play(input);
    if (!move) return;
    const outcome = attempt(ex, move.uci, !!result);
    if (!outcome.solved) undo();
    setResult(outcome);
    if (outcome.updated) void save(outcome.updated);
  }

  return <>
    <header>Juegan las {ex.color === 'w' ? 'blancas' : 'negras'}. En tu partida jugaste {ex.playedSan} y fue un {MOVE_CLASS_LABEL[ex.classification].toLowerCase()}. Encuentra una jugada mejor.</header>
    <PlayableBoard game={game} snapshot={snapshot} orientation={ex.color} locked={!!done || busy}
      arrows={arrow ? [{ ...arrow, color: 'best' }] : []} play={answer} />
    <aside>
      <Progress ex={done ?? ex} now={Date.now()} />
      <div role="status">
        {result && <strong>{result.solved ? '¡Correcto!' : done ? 'No es esa' : 'No es esa. Inténtalo una vez más.'}</strong>}
        {done && <><p>Mejor línea · {ex.bestLineSan.join(' ') || ex.bestSan}</p><p>{ex.explanation}</p></>}
      </div>
      {error && <p role="alert">{error}</p>}
      {done && <button disabled={busy} onClick={next}>Siguiente</button>}
      <button disabled={busy} onClick={() => onReview(ex.gameId, ex.ply)}>Ver partida</button>
      <button disabled={busy} onClick={() => { if (window.confirm('¿Borrar este ejercicio?')) void save(); }}>Borrar ejercicio</button>
    </aside>
  </>;
}
