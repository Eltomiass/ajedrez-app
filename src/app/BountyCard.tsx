import { useEffect, useState } from 'react';
import { bountyHistory } from '../game/bounty';
import { listGames } from '../storage';
import { strawHat } from '../themes/pieces/strawHat';
import './bounty.css';

export function BountyCard() {
  const [data, setData] = useState<ReturnType<typeof bountyHistory>>();
  const [error, setError] = useState(false);
  useEffect(() => {
    listGames().then(games => setData(bountyHistory(games))).catch(() => setError(true));
  }, []);
  if (error) return <p role="alert">No se pudo calcular tu recompensa.</p>;
  if (!data) return <p>Cargando recompensa…</p>;
  const { history, best, rating, berries } = data;
  const low = Math.min(...history);
  const count = history.length - 1;
  const points = history.map((value, i) => [
    6 + 308 * i / Math.max(1, count),
    best === low ? 43 : 80 - 74 * (value - low) / (best - low),
  ]);
  return <section className="bounty" aria-labelledby="bounty-title">
    <div className="poster">
      <b lang="en">WANTED</b>
      <img src={strawHat.images.wK} width="122" height="122" alt="Rey Sombrero de paja" />
      <span lang="en">DEAD OR ALIVE</span>
      <strong>฿ {berries.toLocaleString('es-ES')}</strong>
    </div>
    <div className="bounty-trend">
      <h2 id="bounty-title">Mi recompensa</h2>
      <p>Elo estimado <strong>{rating}</strong> · Mejor marca <strong>{best}</strong></p>
      {count ? <>
        <svg viewBox="0 0 320 86" role="img" aria-label={`Elo por partida, desde 800 hasta ${rating}. Mínimo ${low}, máximo ${best}.`}>
          <path d="M6 6H314 M6 43H314 M6 80H314" stroke="currentColor" opacity=".22" strokeDasharray="4 4" />
          <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
          {points.map(([x,y], i) => <circle key={i} cx={x} cy={y} r={count > 45 ? 2 : 4} fill="currentColor">
            <title>{i ? 'Partida ' + i : 'Inicio'} · {history[i]} Elo</title>
          </circle>)}
        </svg>
        <small>Inicio · 800 Elo — {count} {count === 1 ? 'partida' : 'partidas'} contra la máquina</small>
      </> : <p>Termina una partida contra la máquina para ver tu progreso.</p>}
    </div>
  </section>;
}
