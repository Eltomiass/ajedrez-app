import { MAIA_ELOS } from '../engine/maia';

export function MaiaElo({ value, change }: { value: number; change(elo: number): void }) {
  return <label>Elo de Maia{' '}
    <select value={value} onChange={e => change(Number(e.target.value))}>
      {MAIA_ELOS.map(n => <option key={n}>{n}</option>)}
    </select>
  </label>;
}
