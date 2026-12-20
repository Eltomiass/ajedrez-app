import { formatScore, winChance, type Score } from '../engine';
import type { Color } from '../game';

export function EvalBar({ score, orientation }: { score?: Score; orientation: Color }) {
  const chance = score ? winChance(score) : 50;
  const label = score ? formatScore(score) : '—';
  return <div className={`eval-bar ${orientation} ${score ? '' : 'empty'}`} role="img"
    aria-label={score ? `Evaluación ${label}, blancas ${Math.round(chance)} %` : 'Sin evaluación'}>
    <div style={{ flexBasis: chance + '%' }} />
    <strong>{label}</strong>
  </div>;
}
