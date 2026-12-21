import { useEffect, useState } from 'react';
import { ChessGame } from '../../game';
import { lessons, outcome } from '../../training/academy';
import { getEngine, releaseEngine } from '../engineService';
import { Position, type Shared } from './Practice';

export function Academy({ progress,save }:Shared) {
  const [choice,choose] = useState<[number,number]|null>(null);
  const [moves,setMoves] = useState<string[]>([]);
  const [error,setError] = useState(false);
  const [i,j] = choice ?? [0,0];
  const lesson = lessons[i];
  const game = ChessGame.fromUciMoves(moves,lesson.positions[j]);
  const result = outcome(lesson,game.snapshot());
  const thinking = !result && game.turn==='b' && !error;
  const fen = game.fen;
  useEffect(()=>()=>releaseEngine('batch'),[]);
  useEffect(()=>{
    if (!thinking) return;
    let active = true;
    async function reply() {
      const {bestMove} = await getEngine('batch').analyze(fen,{movetimeMs:450});
      if (!active) return;
      if (bestMove) setMoves(prev=>[...prev,bestMove]);
      else setError(true);
    }
    void reply().catch(()=>{ if (active) setError(true); });
    return ()=>{ active=false; };
  },[thinking,fen]);

  function reset(next:[number,number]|null) {
    setMoves([]);
    setError(false);
    choose(next);
  }
  if (!choice) return <>
    <b>{progress.endings.length} de 18 posiciones</b>
    {lessons.map((l,n)=><section key={l.name}><h2>{l.name}</h2><p>{l.tip}</p>
      <div className="th-row">{l.positions.map((_,m)=><button key={m} onClick={()=>reset([n,m])}>
        {progress.endings.includes(n+'-'+m)?'✓ ':''}Pos. {m+1}</button>)}</div></section>)}
  </>;
  const goal = {mate:'Da mate sin ahogar',promotion:'Corona tu peón',opposition:'Toma la oposición'}[lesson.goal];
  return <>
    <h2>{lesson.name} · {j+1}</h2><p>{lesson.tip}</p>
    <b>{goal} en {lesson.limit} jugadas o menos</b>
    <Position game={game} color="w" locked={!!result || thinking || error} play={move=>{
      const next = [...moves,move];
      const snapshot = ChessGame.fromUciMoves(next,lesson.positions[j]).snapshot();
      if (outcome(lesson,snapshot)?.won && !progress.endings.includes(i+'-'+j))
        save({endings:[...progress.endings,i+'-'+j]});
      setMoves(next);
    }}/>
    <div role="status">{result?.message || (error?'No se pudo iniciar Stockfish.':thinking?'Stockfish piensa…':'Tu turno · Blancas')} · {Math.ceil(moves.length/2)}/{lesson.limit}</div>
    <div className="th-row"><button onClick={()=>reset(null)}>Lecciones</button>
      <button onClick={()=>reset(choice)}>Reiniciar</button>
      {result && j<2 && <button onClick={()=>reset([i,j+1])}>Siguiente</button>}</div>
  </>;
}
