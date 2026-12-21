import { analysisKey } from '../engine';
import type { SavedGame, StoredAnalysis } from '../storage';
import { computeStats, MOTIF_LABEL } from '../teacher';

export function weeklyReport(games: SavedGame[], analyses: StoredAnalysis[], now: number) {
  const lookup = new Map(analyses.map(a => [a.gameId,a]));
  const weeks = [0,1,2,3].map(index => {
    const start = new Date(now);
    start.setHours(0,0,0,0);
    start.setDate(start.getDate()-6-index*7);
    const end = new Date(start);
    end.setDate(start.getDate()+7);
    const played = games.filter(g => {
      const t = g.playedAt ?? g.createdAt;
      return g.moves.length && t >= +start && t < +end && t <= now;
    });
    const stats = computeStats(played.flatMap(g => {
      const a = lookup.get(g.id);
      return a && a.analysis.key === analysisKey(g.startFen,g.moves)
        ? [{ gameId:g.id, userColor:g.userColor, review:a.review, playedAt:g.playedAt ?? g.createdAt }] : [];
    }));
    return { played:played.length, stats, accuracy:stats.games ? stats.averageAccuracy : null,
      severe:stats.games ? stats.byClass.grave/stats.games : null };
  });
  const [current,...previous] = weeks;
  const total = previous.reduce((n,w) => n+w.stats.games,0);
  const top = current.stats.topMotifs[0];
  const insights: string[] = [];
  if (current.severe === null) insights.push('Analiza una partida de estos siete días para descubrir patrones.');
  else if (!total) insights.push('Esta semana será tu referencia para medir los próximos avances.');
  else {
    const old = previous.reduce((n,w) => n+w.stats.byClass.grave,0)/total;
    insights.push(current.severe === old ? 'Mantienes el promedio de errores graves.' :
      'Cometes '+(current.severe < old ? 'menos' : 'más')+' errores graves por partida que antes.');
    const accuracy = previous.reduce((n,w) => n+(w.accuracy ?? 0)*w.stats.games,0)/total;
    const delta = current.accuracy! - accuracy;
    insights.push(Math.abs(delta)<0.05 ? 'Tu precisión se mantiene.' :
      'Tu precisión '+(delta>0?'subió ':'bajó ')+Math.abs(delta).toFixed(1)+' puntos.');
  }
  if (top) {
    const before = previous.reduce((n,w) => n+(w.stats.topMotifs.find(t => t.motif===top.motif)?.count ?? 0),0);
    const diff = top.count*total - before*current.stats.games;
    insights.push('El error más frecuente fue «'+MOTIF_LABEL[top.motif]+'» ('+top.count+').'+
      (total ? ' Por partida aparece '+(diff===0?'igual que':diff<0?'menos que':'más que')+' antes.' : ''));
  } else insights.push(current.stats.games ? 'No se registraron motivos de error esta semana.' :
    'Los análisis antiguos o de partidas modificadas no cuentan para esta semana.');
  const phase = current.stats.byPhase;
  const target = top?.motif.includes('corona') || phase.final > phase.apertura+phase['medio juego'] ? 'academy'
    : phase.apertura > phase.final+phase['medio juego'] ? 'book' : top ? 'rush' : 'daily';
  return { weeks, insights, target } as const;
}
