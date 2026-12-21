import { useEffect, useState } from 'react';
import { ChessGame, type Color } from '../../game';
import { updateExercise } from '../../storage';
import { isSolution, recordAttempt, type Exercise } from '../../teacher/exercises';
import { spanish } from '../../training/book';
import { calendar, dailyTasks, dayKey, streak, type Progress, type Task } from '../../training/progress';
import { puzzleStep, rushStep, secondsLeft, starter, type Puzzle } from '../../training/puzzles';
import { PlayableBoard } from '../PlayableBoard';

export interface Shared {
  progress: Progress;
  save(patch: Partial<Progress>): void;
}
interface Pool extends Shared { puzzles:Puzzle[]; errors:Exercise[] }

export function Position({ game, color=game.turn, locked=false, play }:{
  game: ChessGame; color?:Color; locked?:boolean; play(move:string):void;
}) {
  return <div className="th-board">
    <PlayableBoard key={game.fen} game={game} snapshot={game.snapshot()} orientation={color} locked={locked}
      play={m=>play(m.from+m.to+(m.promotion ?? ''))}/>
  </div>;
}

export function PuzzleBoard({ puzzle, finish, retry=false, error }:{
  puzzle:Puzzle; finish(correct:boolean):void; retry?:boolean; error?:Exercise;
}) {
  const [index,setIndex] = useState(1);
  const [hint,setHint] = useState('');
  const game = ChessGame.fromUciMoves(puzzle.moves.slice(0,index),puzzle.fen);
  function play(move:string) {
    const result = puzzleStep(puzzle,index,move);
    if (!result.correct && !(index===1 && error && isSolution(error,move))) {
      if (!retry) return finish(false);
      setHint('Inténtalo otra vez. Busca '+puzzle.moves[index].slice(0,2)+' → '+puzzle.moves[index].slice(2)+'.');
    } else if (result.done) finish(true);
    else { setHint('¡Bien! Continúa la combinación.'); setIndex(result.next); }
  }
  return <>
    <p>Juegan {game.turn==='w'?'blancas':'negras'} · {index===1?'Encuentra la mejor jugada':'Sigue la línea'}</p>
    <Position game={game} play={play}/>
    <p role="status">{hint}</p>
  </>;
}

function DailyTask({task,errors,finish}:{task:Task;errors:Exercise[];finish(correct:boolean,ex?:Exercise):void}) {
  const [hint,setHint] = useState('');
  if ('visual' in task) return <section>
    <h2>Visualización</h2><p>{task.visual.prompt}</p>
    <div className="th-row">{task.visual.choices.map(c=><button key={c}
      onClick={()=>c===task.visual.answer ? finish(true) : setHint('Piensa en a1, que es oscura. Alterna los colores.')}>{c}</button>)}</div>
    <p role="status">{hint}</p>
  </section>;
  const ex = 'error' in task && errors.find(e=>e.id===task.error);
  if (!ex) return <PuzzleBoard puzzle={'puzzle' in task ? task.puzzle : starter[0]} retry finish={finish}/>;
  return <>
    <p>Tu partida · {ex.color==='w'?'Blancas':'Negras'} · Mejora {spanish(ex.playedSan)}</p>
    <Position game={new ChessGame(ex.fen)} play={move=>{
      if (isSolution(ex,move)) finish(!hint,ex);
      else setHint('Prueba '+spanish(ex.bestSan)+'. '+ex.explanation);
    }}/>
    <p role="status">{hint}</p>
  </>;
}

export function Daily({progress:p,save,errors,puzzles,replace}:{replace(ex:Exercise):void} & Pool) {
  // La fecha se actualiza al volver a la app y cada minuto (por si cruza la medianoche).
  const [date, setDate] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setDate(new Date());
    const id = setInterval(tick, 60000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, []);
  const day = dayKey(date);
  const session = p.session?.day===day ? p.session : null;
  const complete = p.days.includes(day);
  const month = calendar(date);
  const [warning,setWarning] = useState('');
  function finish(correct:boolean,ex?:Exercise) {
    if (!session || session.day !== dayKey(new Date())) { setDate(new Date()); return; }
    const step = session.step+1;
    if (ex) {
      const next = recordAttempt(ex,correct);
      replace(next);
      void updateExercise(next).catch(()=>setWarning('No se pudo guardar el repaso en la base de datos.'));
    }
    save({session:{...session,step},days:step===5?[...p.days,day]:p.days,
      corrected:p.corrected+Number(!!ex && correct),
      badges:step===4 && !p.badges.includes('visual')?[...p.badges,'visual']:p.badges});
  }
  return <>
    {warning && <p role="alert">{warning}</p>}
    {complete ? <section className="th-win" role="status"><strong>✦ 5 / 5 ✦</strong>
      <h2>¡Misión cumplida!</h2>Vuelve mañana para mantener tu racha.</section>
      : session ? <><progress max={5} value={session.step} aria-label="Sesión"/>
        <b>Ejercicio {session.step+1} de 5</b>
        <DailyTask key={session.step} task={session.tasks[session.step]} errors={errors} finish={finish}/></>
      : <section><h2>Cinco minutos para ti</h2><p>Repasa hasta tres errores, imagina el tablero y resuelve una táctica. Si faltan errores, practicarás más tácticas.</p>
        <button className="th-primary" onClick={()=>save({session:{day,tasks:dailyTasks(errors,puzzles,+date),step:0}})}>Empezar sesión</button></section>}
    <section><b>Racha de {streak(p.days,date)} días</b>
      <h2>{date.toLocaleDateString('es-MX',{month:'long',year:'numeric'})}</h2>
      <div className="th-calendar">{[...'LMXJVSD'].map(c=><small key={c}>{c}</small>)}
        {month.days.map((d,i)=><span key={d} style={i===0?{gridColumnStart:month.offset+1}:{}}
          aria-current={d===day?'date':undefined} data-done={p.days.includes(d)}>
          {i+1}{p.days.includes(d)&&'✓'}</span>)}</div></section>
  </>;
}

export function Rush({progress:p,save,errors,puzzles}:Pool) {
  const [run,setRun] = useState<{score:number;lives:number;end:number;list:Puzzle[]}|null>(null);
  const [now,setNow] = useState(Date.now);
  const [feedback,setFeedback] = useState('');
  const end = run?.end;
  const time = end ? secondsLeft(end,now) : null;
  const mode = Number(!!end);
  const current = run?.list[run.score+3-run.lives];
  const over = !current || !run?.lives || time===0;
  useEffect(()=>{
    if (!end || over) return;
    const timer = window.setInterval(()=>setNow(Date.now()),250);
    return ()=>clearInterval(timer);
  },[end,over]);
  function start(timed:boolean) {
    const t = Date.now();
    setFeedback('');
    setNow(t);
    setRun({score:0,lives:3,end:timed?t+180000:0,list:[...puzzles].sort((a,b)=>a.rating-b.rating)});
  }
  if (!run || over) return <section>
    {run && <h2 role="status">{time===0?'Tiempo agotado':!run.lives?'Sin vidas':'¡Serie completada!'} · {run.score} puntos</h2>}
    <p>{feedback}</p><p>Tienes tres vidas. Resuelve toda la combinación para sumar un punto.</p>
    <div className="th-row">{['Sin tiempo','3 minutos'].map((label,i)=>
      <button key={label} onClick={()=>start(!!i)}>{label}<small>Récord · {p.records[i]}</small></button>)}</div>
  </section>;
  return <>
    <div className="th-row"><b>{run.score} puntos</b><b aria-label={run.lives+' vidas'}>{'♥'.repeat(run.lives)}</b>
      {time!==null && <b>{Math.floor(time/60)}:{String(time%60).padStart(2,'0')}</b>}</div>
    <small role="status">{feedback} · Nivel {current.rating}</small>
    <PuzzleBoard key={current.id} puzzle={current} error={errors.find(e=>'own-'+e.id===current.id)}
      finish={correct=>{
        if (run.end && Date.now()>=run.end) return setNow(Date.now());
        const next = rushStep(run.score,run.lives,correct);
        setRun({...run,...next});
        setFeedback(correct?'¡Bien!':'Fallaste. La línea era '+current.moves.slice(1).join(' → '));
        if (next.score>p.records[mode]) save({records:p.records.map((n,i)=>i===mode?next.score:n)});
      }}/>
  </>;
}
