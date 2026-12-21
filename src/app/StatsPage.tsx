import { useEffect, useState } from 'react';
import { advice } from '../analysis/advice';
import { graphX, graphY } from '../analysis/graph';
import { analysisKey } from '../engine';
import { getGame, listAnalyses } from '../storage';
import { computeStats, MOTIF_LABEL, MOVE_CLASS_LABEL, type MistakeStats, type MoveClass, type ReviewedGame } from '../teacher';
import { Logo } from './Logo';
import { BountyCard } from './BountyCard';

async function loadStats() {
  const analyses = await listAnalyses();
  const games = await Promise.all(analyses.map(async ({ gameId, review, analysis }): Promise<ReviewedGame | null> => {
    const game = await getGame(gameId);
    // Si la partida cambió después de analizarla, ese análisis ya no vale.
    const current = game && analysis.key === analysisKey(game.startFen, game.moves);
    return current ? { gameId, review, userColor: game.userColor, playedAt: game.playedAt ?? game.createdAt } : null;
  }));
  return computeStats(games.filter(g => g !== null));
}

export function StatsPage({ onBack }: { onBack(): void }) {
  const [stats, setStats] = useState<MistakeStats>();
  const [error, setError] = useState(false);
  useEffect(() => { loadStats().then(setStats).catch(() => setError(true)); }, []);
  return <main className="game games stats">
    <header><Logo /><h1>Mis errores</h1><button onClick={onBack}>Mis partidas</button></header>
    <BountyCard />
    {error ? <p role="alert">No se pudieron cargar los análisis.</p> : !stats ? <p>Cargando…</p> :
      !stats.games ? <p>Abre Mis partidas y analiza una partida en el visor para ver tus estadísticas.</p> :
      <Summary {...stats} />}
  </main>;
}

function Summary({ games, averageAccuracy, accuracyTrend, topMotifs, byPhase, byClass, moves }: MistakeStats) {
  const points = accuracyTrend.map(({ accuracy }, i) => [games === 1 ? 200 : graphX(i, games - 1), graphY(accuracy)]);
  return <>
    <header><strong>Partidas analizadas: {games}</strong><strong>Precisión media: {averageAccuracy} %</strong></header>
    <div className="stats-grid">
      <section><h2>Jugadas por categoría</h2>
        {(Object.keys(byClass) as MoveClass[]).map(key => <div className="bar" key={key}>
          {MOVE_CLASS_LABEL[key]}<span><i data-class={key} style={{ width: 100 * byClass[key] / (moves || 1) + '%' }} /></span>{byClass[key]}
        </div>)}
      </section>
      <section><h2>Precisión por partida</h2>
        <svg viewBox="-40 -10 450 120" role="img" aria-label="Evolución de precisión en orden cronológico">
          {[0, 50, 100].map(n => <g key={n} transform={`translate(0 ${graphY(n)})`}>
            <text x="-38" y="5" fill="currentColor" fontSize="13">{n}%</text>
            <path d="M0 0H400" stroke="#8294a4" strokeDasharray="4 4" />
          </g>)}
          <polyline points={points.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" />
          {points.map(([x,y], i) => <circle key={i} cx={x} cy={y} r="4" fill="var(--accent)">
            <title>Partida {i + 1} · {accuracyTrend[i].accuracy} %</title>
          </circle>)}
        </svg>
        <small>De la más antigua a la más reciente</small>
        <div className="graph-data"><table><caption>Precisión por partida</caption>
          <thead><tr><th>Partida</th><th>Fecha</th><th>Precisión</th></tr></thead>
          <tbody>{accuracyTrend.map((p,i) => <tr key={p.gameId}><th>{i + 1}</th>
            <td>{new Date(p.playedAt).toLocaleDateString('es-MX')}</td><td>{p.accuracy} %</td></tr>)}</tbody>
        </table></div>
      </section>
      <section><h2>Tus errores más frecuentes</h2>
        {!topMotifs.length && <p>Aún no hay motivos identificados.</p>}
        {topMotifs.map(({ motif, count }) => <article key={motif}>
          <strong>{MOTIF_LABEL[motif]} · {count}</strong><p>{advice[motif]}</p>
        </article>)}
      </section>
      <section><h2>Errores por fase</h2>
        {Object.entries(byPhase).map(([phase, count]) => <p key={phase}>{phase[0].toUpperCase() + phase.slice(1)} · {count}</p>)}
      </section>
    </div>
  </>;
}
