import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { analysisKey } from '../engine';
import { ChessGame, STANDARD_START_FEN } from '../game';
import type { SavedGame, StoredAnalysis } from '../storage';
import type { Exercise } from '../teacher';
import { addReply, deck, deviations, grade, initialBook, openings, treeFor } from './book';
import { calendar, challenges, conquered, dailyTasks, dayKey, initial, streak } from './progress';
import { loadPuzzles, personalPuzzles, puzzleStep, rushStep, secondsLeft, starter } from './puzzles';
import { weeklyReport } from './weeklyReport';

const now = +new Date(2026,11,20,15);
const game: SavedGame = {
  id:'g',white:'A',black:'B',createdAt:now,updatedAt:now,startFen:STANDARD_START_FEN,
  moves:openings[0].moves,source:'local',userColor:'w',result:'*',
};
const error: Exercise = {
  id:'g:5',gameId:'g',ply:5,fen:ChessGame.fromUciMoves(game.moves.slice(0,4)).fen,color:'w',
  solutions:['f1b5'],bestSan:'Bb5',bestLineSan:[],playedSan:'Bc4',classification:'error',
  explanation:'',createdAt:now,box:0,due:now,attempts:0,correct:0,
};

it('los 15 problemas ofrecen mate o una dama sin recaptura',async()=>{
  expect(starter).toHaveLength(15);
  expect(new Set(starter.map(p=>p.fen)).size).toBe(15);
  for (const p of starter) {
    const board = new Chess(p.fen);
    expect(new Chess(p.fen.replace(' b ',' w ')).isCheck()).toBe(false);
    board.move(p.moves[0]);
    const solution = board.move(p.moves[1]);
    if (p.themes.includes('mateIn1')) expect(board.isCheckmate(),p.id).toBe(true);
    else {
      expect(solution.captured).toBe('q');
      expect(board.moves({verbose:true}).some(m=>m.to===solution.to)).toBe(false);
    }
  }
  expect((await loadPuzzles()).length).toBeGreaterThan(0);
});

it('reconstruye el turno previo, descarta datos obsoletos y procesa líneas largas',()=>{
  const [p] = personalPuzzles([error],[game]);
  expect(p.moves).toEqual(['b8c6','f1b5']);
  expect(personalPuzzles([{...error,fen:'otra'}],[game])).toEqual([]);
  const line = {...p,moves:['e7e5','g1f3','b8c6','f1b5']};
  expect(puzzleStep(line,1,'g1f3')).toEqual({correct:true,done:false,next:3});
  expect(puzzleStep(line,3,'f1b5').done).toBe(true);
  expect(puzzleStep(line,1,'d2d4').correct).toBe(false);
  expect(rushStep(2,1,false)).toEqual({score:2,lives:0});
  expect(rushStep(2,1,true)).toEqual({score:3,lives:1});
  expect(secondsLeft(180000,1)).toBe(180);
  expect(secondsLeft(180000,180500)).toBe(0);
});

it('prioriza tres errores vencidos y completa las sesiones vacías',()=>{
  const tasks = dailyTasks([0,-1,-2,-3,1].map(n=>({...error,id:String(n),due:now+n})),starter,now);
  expect(tasks.slice(0,3)).toEqual(['-3','-2','-1'].map(id=>({error:id})));
  expect(tasks[3]).toHaveProperty('visual');
  expect(tasks[4]).toHaveProperty('puzzle');
  expect(dailyTasks([],[],now).filter(t=>'puzzle' in t)).toHaveLength(4);
});

it('mantiene la racha de ayer, respeta años bisiestos y corta tras un día vacío',()=>{
  const today = new Date(2024,2,1);
  const days = ['2024-02-28','2024-02-29'];
  expect(streak(days,today)).toBe(2);
  expect(streak([...days,dayKey(today)],today)).toBe(3);
  expect(streak(days,new Date(2024,2,2))).toBe(0);
  expect(calendar(new Date(2024,1,2)).days).toHaveLength(29);
  expect(calendar(today).offset).toBe(4);
});

it('requiere las islas en orden y valida sus desafíos en el tablero',()=>{
  expect(conquered({...initial,studied:5})).toBe(0);
  const badges=['visual','fork','pin'];
  expect(conquered({...initial,badges})).toBe(3);
  expect(conquered({...initial,badges,studied:3,records:[10,0],corrected:3,
    endings:Array.from({length:18},(_,i)=>Math.floor(i/3)+'-'+i%3)})).toBe(9);
  for (const p of Object.values(challenges)) {
    const board = new Chess(p.fen);
    p.moves.forEach(m=>board.move(m));
    if (p.id==='fork') {
      expect(board.isCheck()).toBe(true);
      expect(board.isAttacked('a8','w')).toBe(true);
    } else expect(board.moves({square:'c6'})).toEqual([]);
  }
});

it('valida las 12 aperturas y las tarjetas de ambos bandos',()=>{
  expect(openings).toHaveLength(12);
  for (const o of openings) {
    const c = new Chess();
    o.moves.forEach(move=>c.move(move));
    expect(Object.keys(treeFor(initialBook,o.id))).toHaveLength(3);
  }
  const cards = deck(initialBook,now);
  expect(cards).toHaveLength(9);
  expect(cards[3].path).toEqual(['e2e4']);
  const first = grade(undefined,true,now);
  expect(first.due).toBe(now+86400000);
  expect(grade(first,false,now)).toEqual({box:0,due:now+600000});
  expect(deck({...initialBook,cards:{[cards[0].uid]:first}},now)).toHaveLength(8);
  const tree = addReply(treeFor(initialBook,0),['e2e4','c7c5'],'g1f3');
  expect(Object.keys(tree)).toHaveLength(4);
  expect(Object.keys(addReply(tree,['e2e4','e7e5'],'f1c4'))).toHaveLength(3);
});

it('agrupa la primera desviación del jugador y respeta el color',()=>{
  const book = {...initialBook,selected:[1,4,8]};
  const groups = deviations(book,[game,game,{...game,userColor:undefined}]);
  expect(groups[0]).toMatchObject({count:2,text:'jugaste 3.Ac4 en vez de 3.Ab5',ply:5});
  expect(deviations(book,[{...game,userColor:'b'}])[0].ply).toBe(2);
});

it('compara cuatro semanas, ignora análisis viejos y distingue la falta de datos',()=>{
  const analysis = (id:string,n:number,acc:number)=>({
    gameId:id,analysis:{key:analysisKey(game.startFen,game.moves)},
    review:{accuracy:{w:acc,b:20},moves:Array(n).fill({color:'w',classification:'grave',
      motif:'pieza-colgada',fenBefore:game.startFen})},
  } as StoredAnalysis);
  const report = weeklyReport([game,{...game,id:'old',playedAt:now-8*86400000},
    {...game,id:'changed',moves:['e2e4']}],[analysis('g',1,80),analysis('old',2,50),analysis('changed',2,20)],now);
  expect(report.weeks[0]).toMatchObject({played:2,accuracy:80,severe:1});
  expect(report.weeks[1].accuracy).toBe(50);
  expect(report.weeks[2].accuracy).toBeNull();
  expect(report.insights.join(' ')).toMatch(/menos.*subió.*menos/);
  expect(report.target).toBe('book');
  expect(weeklyReport([],[],now).target).toBe('daily');
});
