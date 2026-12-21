import { useEffect, useState } from 'react';
import { levels, passingScore, question, roundSize, validRoute } from '../blindfold/drills';
import { StudyBoard } from './StudyBoard';

const englishLevels = ['Colors', 'Diagonals', 'Knight routes', 'Memory'];
const key = 'blindfold-school';
type RecordScore = { score: number; seconds: number };
type Progress = Record<number, RecordScore>;

function load(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}');
    return data && typeof data === 'object' ? data : {};
  } catch { return {}; }
}

export function SchoolPage({ onBack, en = false }: { en?: boolean; onBack(): void }) {
  const [progress, setProgress] = useState(load);
  const [level, setLevel] = useState(0);
  const [warning, setWarning] = useState(false);
  function finish(result: RecordScore) {
    const old = progress[level];
    if (old && (old.score > result.score || (old.score === result.score && old.seconds <= result.seconds))) return;
    const updated = { ...progress, [level]: result };
    setProgress(updated);
    try { localStorage.setItem(key, JSON.stringify(updated)); }
    catch { setWarning(true); }
  }
  return <main lang={en ? "en" : "es"} className="blind">
    <button onClick={level ? () => setLevel(0) : onBack}>← {level ? (en ? 'Levels' : 'Niveles') : (en ? 'Blindfold' : 'A ciegas')}</button>
    <h1>{en ? 'Visualization school' : 'Escuela de visualización'}</h1>
    {warning && <p role="alert">{en ? 'Progress is only saved on this screen.' : 'El progreso solo se conserva en esta pantalla.'}</p>}
    {level ? <Round en={en} level={level} finish={finish} /> : <>
      <p>{en ? 'Get 8 out of 10 right to unlock the next level.' : 'Consigue 8 de 10 aciertos para abrir el siguiente nivel.'}</p>
      {(en ? englishLevels : levels).map((name,i) => {
        const best = progress[i+1];
        const locked = i > 0 && (progress[i]?.score ?? 0) < passingScore;
        return <button key={name} disabled={locked} onClick={() => setLevel(i+1)}>
          {i+1}. {name} {locked ? '🔒' : best && ' · ' + best.score + (en ? '/10 in ' : '/10 en ') + best.seconds + ' s'}
        </button>;
      })}
    </>}
  </main>;
}

function Round({ level, finish, en }: { en: boolean; level: number; finish(result: RecordScore): void }) {
  const [index, setIndex] = useState(0);
  const [item, setItem] = useState(() => question(level, 0, en));
  const [score, setScore] = useState(0);
  const [file, setFile] = useState('');
  const [steps, setSteps] = useState<string[]>([]);
  const [correct, setCorrect] = useState<boolean>();
  const [start] = useState(Date.now);
  const [now, setNow] = useState(start);
  const [shown, setShown] = useState(start);
  const done = index === roundSize - 1 && correct !== undefined;
  useEffect(() => {
    if (done) return;
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [done]);
  const seconds = Math.floor((now - start) / 1000);
  const remaining = 8 - Math.floor((now - shown) / 1000);
  function answer(value: string) {
    const route = item.route;
    const path = [...steps, value];
    if (route) {
      setSteps(path);
      setFile('');
      if (path.length < route.length) return;
    }
    const ok = route ? validRoute(route.start, route.end, path) : item.answer === value;
    const total = score + Number(ok);
    setScore(total);
    setCorrect(ok);
    const end = Date.now();
    setNow(end);
    if (index + 1 === roundSize) finish({ score: total, seconds: Math.floor((end-start)/1000) });
  }
  function next() {
    setIndex(index+1);
    setItem(question(level, index+1, en));
    setCorrect(undefined);
    setSteps([]);
    setFile('');
    const time = Date.now();
    setShown(time);
    setNow(time);
  }
  return <>
    <strong>{(en ? englishLevels : levels)[level-1]} · {index+1}/10 · {score}{en ? ' correct ·' : ' aciertos ·'} {seconds} s</strong>
    {item.fen && remaining > 0 ? <>
      <h2>{en ? 'Memorize the position' : 'Memoriza la posición'} · {remaining} s</h2>
      <StudyBoard fen={item.fen} />
    </> : <>
      <h2>{item.prompt}</h2>
      {item.route && <p>{[item.route.start,...steps].join(' → ')} · {steps.length}/{item.route.length}{en ? ' jumps' : ' saltos'}</p>}
      {correct !== undefined ? <>
        <strong role="status">{correct ? (en ? 'Correct!' : '¡Correcto!') : (en ? 'One valid answer is ' : 'Una respuesta válida es ') + item.answer}</strong>
        {done ? <h2>{score}/10 {en ? 'in' : 'en'} {seconds} s · {score >= passingScore ? (en ? 'Level passed!' : '¡Nivel superado!') : (en ? 'Keep practicing' : 'Sigue practicando')}</h2>
          : <button className="primary" onClick={next}>{en ? 'Next' : 'Siguiente'}</button>}
      </> : item.choices ? item.choices.map(choice =>
        <button key={choice} onClick={() => answer(choice)}>{choice}</button>
      ) : <>
        <span>{en ? 'File' : 'Columna'} {file}</span>
        <div className="keys">{[...'abcdefgh'].map(c =>
          <button key={c} aria-pressed={file === c} onClick={() => setFile(c)}>{c}</button>)}</div>
        <span>{en ? 'Rank' : 'Fila'}</span>
        <div className="keys">{[...'12345678'].map(n =>
          <button key={n} disabled={!file} onClick={() => answer(file+n)}>{n}</button>)}</div>
        {!!steps.length && <button onClick={() => setSteps(steps.slice(0,-1))}>{en ? 'Undo jump' : 'Deshacer salto'}</button>}
      </>}
    </>}
  </>;
}
