import type { PositionEval } from '../engine';
import { MOVE_CLASS_LABEL, type MoveReview } from '../teacher';
import { graphX, graphY, plyAt } from './graph';

interface Props {
  positions: PositionEval[];
  moves?: MoveReview[];
  total: number;
  index: number;
  onJump(index: number): void;
}

export function AdvantageGraph({ positions, moves, total, index, onJump }: Props) {
  const x = (ply: number) => graphX(ply, total);
  const last = positions.at(-1);
  if (!last) return null;
  const points = positions.map(p => x(p.ply) + ',' + graphY(p.winChance)).join(' ');
  const summary = `Gráfica de ventaja: ${positions.length} posiciones, blancas al ${Math.round(last.winChance)} % en la última evaluada`;
  return <div className="advantage">
    <svg viewBox="0 0 400 100" role="img" aria-label={summary}
      onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        onJump(plyAt((event.clientX - rect.left) / rect.width, total));
      }}>
      <rect width={x(last.ply)} height="100" fill="#121a23" />
      <polygon points={`0,100 ${points} ${x(last.ply)},100`} fill="#eff4f8" />
      <path d="M0 50H400" stroke="#8294a4" strokeDasharray="5 3" />
      <polyline points={points} fill="none" stroke="#70968d" strokeWidth="2" />
      {positions.map(p => {
        const category = moves?.[p.ply - 1]?.classification;
        return category && category !== 'buena' && <circle key={p.ply} cx={x(p.ply)}
          cy={graphY(p.winChance)} r="4" fill={`var(--${category})`} stroke="#162535" />;
      })}
      <path d={`M${x(index)} 0v100`} stroke="#4884ff" strokeWidth="3" />
    </svg>
    <div className="graph-data"><table>
      <caption>Ventaja por posición</caption>
      <thead><tr><th>Jugada</th><th>Blancas</th><th>Categoría</th></tr></thead>
      <tbody>{positions.map(p => {
        const move = moves?.[p.ply - 1];
        return <tr key={p.ply}><th>{p.ply || 'Inicio'} {move?.san}</th>
          <td>{Math.round(p.winChance)} %</td><td>{move && MOVE_CLASS_LABEL[move.classification]}</td></tr>;
      })}</tbody>
    </table></div>
  </div>;
}
