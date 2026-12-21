import { useEffect, useState } from 'react';
import { listAnalyses, listExercises, listGames, type SavedGame, type StoredAnalysis } from '../../storage';
import type { Exercise } from '../../teacher';
import { challenges, conquered, initial, islands, streak, type Progress } from '../../training/progress';
import { loadPuzzles, type Puzzle } from '../../training/puzzles';
import { weeklyReport } from '../../training/weeklyReport';
import { Logo } from '../Logo';
import { Academy } from './Academy';
import { Daily, PuzzleBoard, Rush, type Shared } from './Practice';
import { Repertoire } from './Repertoire';
import './training-hub.css';

const titles = {
  daily:'Diario de 5 minutos',academy:'Academia de finales',map:'Grand Line',
  weekly:'Informe semanal',rush:'Supervivencia táctica',book:'Mi repertorio',
};
type Page = keyof typeof titles;
type Navigate = (page:Page)=>void;
interface Data { games:SavedGame[]; analyses:StoredAnalysis[]; errors:Exercise[]; puzzles:Puzzle[] }

function Report({games,analyses,go}:{games:SavedGame[];analyses:StoredAnalysis[];go:Navigate}) {
  const {weeks,insights,target} = weeklyReport(games,analyses,Date.now());
  const metrics = {played:'Partidas',accuracy:'Precisión media',severe:'Graves por partida'};
  return <>
    <p>Últimos siete días frente a las tres semanas previas. Hay {weeks[0].stats.games} partidas analizadas esta semana.</p>
    {(Object.keys(metrics) as (keyof typeof metrics)[]).map(key=>{
      const values = weeks.map(w=>w[key]).reverse();
      const max = Math.max(1,...values.map(v=>v??0));
      return <section key={key}><h2>{metrics[key]}</h2>
        <div className="th-row">{values.map((v,i)=><div key={i}>
          <small>{i===3?'Ahora':'−'+(3-i)+' sem.'}</small>
          <strong>{v===null?'—':Number(v.toFixed(2))+(key==='accuracy'?' %':'')}</strong>
          <div className="th-bar"><i style={{width:(v??0)/max*100+'%'}}/></div>
        </div>)}</div></section>;
    })}
    {insights.map(s=><p key={s}>{s}</p>)}
    <button className="th-primary" onClick={()=>go(target)}>Entrenamiento recomendado · {titles[target]}</button>
  </>;
}

function Voyage({progress:p,save,go}:Shared & {go:Navigate}) {
  const count = conquered(p);
  const [selected,select] = useState(Math.min(count,8));
  const [playing,play] = useState(false);
  const [name,tip,target] = islands[selected];
  const coords = islands.map((_,i)=>[i%2?232:86,52+i*65]);
  if (playing && (target==='fork'||target==='pin')) return <>
    <h2>{name}</h2><p>{tip}</p>
    <PuzzleBoard puzzle={challenges[target]} retry finish={()=>{
      save({badges:[...new Set([...p.badges,target])]});
      play(false);
    }}/>
    <button onClick={()=>play(false)}>Volver al mapa</button>
  </>;
  return <>
    <section aria-live="polite"><b>{selected<count?'★ ':''}{name} · {count}/9</b>
      <p>{tip}</p><button onClick={()=>target==='fork'||target==='pin'?play(true):go(target)}>
        {target==='fork'||target==='pin'?'Resolver reto':titles[target]}</button></section>
    <div className="th-sea">
      <svg viewBox="0 0 320 630" aria-hidden="true">
        <defs>
          <pattern id="th-waves" width="56" height="34" patternUnits="userSpaceOnUse">
            <path d="M8 14q6 5 12 0q6 5 12 0" stroke="#94e7ff" opacity=".33" fill="none"/>
          </pattern>
        </defs>
        <rect width="320" height="630" fill="url(#th-waves)"/>
        <polyline points={coords.join(' ')} fill="none" stroke="#fff7cf" strokeWidth="3" strokeDasharray="3 8" strokeLinecap="round"/>
        {coords.map(([x,y],i)=><g key={i} transform={'translate('+x+' '+y+')'}>
          <ellipse rx="46" ry="22" cy="4" fill="#083b63"/>
          <path d="M-44 4Q-38-18-9-16Q20-30 44 0Q48 19 0 21Q-48 21-44 4" fill={i>count?'#799099':'#f9d991'}/>
          <ellipse rx="36" ry="15" cy="-3" fill={i>count?'#526579':'#23865f'}/>
          <path d="M-24 4l6-27 10 27m18 0 12-23 6 23" fill="#114846"/>
        </g>)}
      </svg>
      {islands.map(([label],i)=><button key={label} disabled={i>count} aria-pressed={i===selected}
        style={{left:coords[i][0]/3.2+'%',top:coords[i][1]/6.3+'%'}} onClick={()=>select(i)}>
        <span>{i<count?'🏅':i===count?'⚑':'🔒'}</span>{label}</button>)}
    </div>
  </>;
}

const key = 'daily-training';
function readProgress(): Progress {
  try { return {...initial,...JSON.parse(localStorage.getItem(key) ?? '{}')}; }
  catch { return initial; }
}

export function TrainingHub({onBack,onReviewGame}:{
  onBack():void; onReviewGame(gameId:string,initialPly?:number):void;
}) {
  const [page,go] = useState<Page|null>(null);
  const [progress,setProgress] = useState(readProgress);
  const [data,setData] = useState<Data>();
  const [warning,warn] = useState('');
  useEffect(()=>{
    let active = true;
    Promise.all([listGames(),listExercises(),listAnalyses()]).then(async ([games,errors,analyses])=>{
      const puzzles = await loadPuzzles(errors,games);
      if (active) setData({games,errors,analyses,puzzles});
    }).catch(()=>{ if (active) warn('No se pudo leer el historial. Vuelve a entrar para reintentar.'); });
    return ()=>{ active=false; };
  },[]);
  function save(patch:Partial<Progress>) {
    const next = {...progress,...patch};
    setProgress(next);
    try { localStorage.setItem(key,JSON.stringify(next)); }
    catch { warn('No se pudo guardar el progreso en este dispositivo.'); }
  }
  const shared = {progress,save};
  const captions = {
    daily:'Racha de '+streak(progress.days,new Date())+' días',academy:progress.endings.length+' de 18 posiciones',
    map:conquered(progress)+' de 9 islas',weekly:'Tu evolución en cuatro semanas',
    rush:'Récord de '+Math.max(...progress.records)+' puntos',book:'Aperturas y variantes',
  };
  return <main className="th">
    <header><button aria-label="Volver" onClick={()=>page?go(null):onBack()}>←</button>
      <h1>{page?titles[page]:'Entrenamiento'}</h1><Logo/></header>
    {warning && <p role="alert">{warning}</p>}
    {!data ? !warning && <p role="status">Preparando ejercicios…</p> :
      <div key={page} className="th-content">
        {!page && <div className="th-menu">{(Object.keys(titles) as Page[]).map((id,i)=>
          <button key={id} onClick={()=>go(id)}><span aria-hidden="true">{['☀','♜','⚑','▥','♞','♟'][i]}</span>
            {titles[id]}<small>{captions[id]}</small></button>)}</div>}
        {page==='daily' && <Daily {...shared} {...data} replace={ex=>setData({...data,errors:data.errors.map(e=>e.id===ex.id?ex:e)})}/>}
        {page==='academy' && <Academy {...shared}/>}
        {page==='map' && <Voyage {...shared} go={go}/>}
        {page==='weekly' && <Report {...data} go={go}/>}
        {page==='rush' && <Rush {...shared} {...data}/>}
        {page==='book' && <Repertoire {...shared} games={data.games} review={onReviewGame}/>}
      </div>}
  </main>;
}
