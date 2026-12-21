import { useMemo, useState } from 'react';
import { ChessGame } from '../../game';
import type { SavedGame } from '../../storage';
import { addReply, deck, deviations, grade, notation, openings, slots, spanish, treeFor } from '../../training/book';
import { Position, type Shared } from './Practice';

export function Repertoire({progress:p,save,games,review}:Shared & {
  games:SavedGame[];review(id:string,ply:number):void;
}) {
  const book = p.book;
  const [editing,edit] = useState<number|null>(null);
  const [path,setPath] = useState<string[]>([]);
  const [practice,setPractice] = useState(false);
  const [feedback,setFeedback] = useState('');
  const cards = deck(book,Date.now());
  const groups = useMemo(()=>deviations(book,games),[book,games]);
  if (practice) {
    const card = cards[0];
    return <>
      <p role="status">{feedback}</p>
      {card ? <>
        <h2>{openings[card.id].name} · {cards.length} pendientes</h2>
        <p>Responde con {card.path.length%2?'negras':'blancas'} según tu repertorio.</p>
        <Position game={ChessGame.fromUciMoves(card.path)} play={move=>{
          const correct = move===card.move;
          const updated = grade(book.cards[card.uid],correct,Date.now());
          setFeedback(correct?'¡Correcto!':'Era '+notation(card.path,card.move)+'. Vuelve en diez minutos.');
          save({studied:p.studied+Number(correct),book:{...book,cards:{...book.cards,[card.uid]:updated}}});
        }}/>
      </> : <h2>¡Repaso al día!</h2>}
      <button onClick={()=>setPractice(false)}>Mi repertorio</button>
    </>;
  }
  if (editing!==null) {
    const opening = openings[editing];
    const tree = treeFor(book,editing);
    const game = ChessGame.fromUciMoves(path);
    const color = opening.slot?'b':'w';
    const mine = color===game.turn;
    const expected = tree[path.join(' ')];
    const start = opening.slot ? 1 : 0;
    const branches = Object.keys(tree).filter(k=>k.startsWith(path.join(' ')) && k.split(' ').length===path.length+1 && k);
    return <>
      <h2>{opening.name}</h2>
      <p>{mine?'Juega tu respuesta para guardarla.':'Juega una variante del rival.'}
        {expected && ' Cambiar '+notation(path,expected)+' sustituye su continuación.'}</p>
      <Position game={game} color={color} play={move=>{
        if (mine) save({book:{...book,trees:{...book.trees,[editing]:addReply(tree,path,move)}}});
        setPath([...path,move]);
      }}/>
      <small>{game.snapshot().history.map(m=>spanish(m.san)).join(' ') || 'Inicio'}</small>
      {expected && <button onClick={()=>setPath([...path,expected])}>Seguir con {notation(path,expected)}</button>}
      {!mine && branches.map(k=><button key={k} onClick={()=>setPath(k.split(' '))}>
        Variante {notation(path,k.split(' ').at(-1)!)}</button>)}
      <div className="th-row">
        <button disabled={path.length<=start} onClick={()=>setPath(path.slice(0,-1))}>Retroceder</button>
        <button onClick={()=>edit(null)}>Terminar</button>
      </div>
    </>;
  }
  return <>
    <button className="th-primary" disabled={!cards.length} onClick={()=>{setFeedback('');setPractice(true);}}>
      {cards.length?'Practicar · '+cards.length+' pendientes':'Repaso al día'}</button>
    {book.selected.map((id,slot)=>{
      const o = openings[id];
      return <section key={slot}><label>{slots[slot]}
        <select value={id} onChange={e=>save({book:{...book,selected:book.selected.map((v,i)=>i===slot?Number(e.target.value):v)}})}>
          {openings.filter(a=>a.slot===slot).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
        </select></label>
        <p>{o.plan}</p>
        <button onClick={()=>{setPath(o.moves.slice(0,slot?1:0));edit(id);}}>Editar variantes</button>
      </section>;
    })}
    <h2>Desviaciones</h2>
    {!groups.length && <p>Sin desvíos en partidas con tu color identificado.</p>}
    {groups.map(g=><button key={g.gameId} onClick={()=>review(g.gameId,g.ply)}>
      En {g.count} {g.count===1?'partida':'partidas'} {g.text}. Ver partida ↗</button>)}
  </>;
}
