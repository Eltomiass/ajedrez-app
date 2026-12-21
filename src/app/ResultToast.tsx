import { useEffect, useRef, useState, type ReactNode } from 'react';
import { botLevel } from '../engine/bot';
import type { Color, GameStatus } from '../game';
import { MAIA_PORTRAIT, STOCKFISH_PORTRAIT, villainPortrait } from '../themes/villains';
import { rivalLine, type Outcome } from './rivalLines';
import './result.css';

export type Ending = { kind: 'tiempo' | 'abandono'; winner: Color };
type Rival = number | 'maia' | 'stockfish';
const reasons = {
  checkmate: ['jaque mate', 'checkmate'],
  tiempo: ['tiempo', 'time'],
  abandono: ['abandono', 'resignation'],
  stalemate: ['ahogado', 'stalemate'],
  threefold: ['triple repetición', 'threefold repetition'],
  'fifty-moves': ['la regla de los 50 movimientos', 'the fifty-move rule'],
  'insufficient-material': ['material insuficiente', 'insufficient material'],
};

function ResultToast({ title, reason, rival, outcome, lang }: {
  title: string; reason: string; rival?: Rival; outcome: Outcome; lang: 'es' | 'en';
}) {
  const [visible, setVisible] = useState(true);
  const [line] = useState(() => rival && rivalLine(rival, outcome, lang));
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  const portrait = rival === 'maia' ? MAIA_PORTRAIT : rival === 'stockfish' ? STOCKFISH_PORTRAIT : rival ? villainPortrait(rival) : '';
  const name = rival === 'maia' ? 'Maia' : rival === 'stockfish' ? 'Stockfish' : rival ? botLevel(rival).name : '';
  return <button className="result-toast" onClick={() => setVisible(false)}>
    {portrait && <img className="result-portrait" width="56" height="56" alt={name} src={portrait} />}
    <strong>{title}</strong>
    <small>{reason}</small>
    {rival && line && <q><b>{name}:</b> {line}</q>}
  </button>;
}

export function ResultBoard({ children, status, rival, userColor, lang = 'es' }: {
  children: ReactNode; status: GameStatus | Ending; rival?: Rival; userColor?: Color; lang?: 'es' | 'en';
}) {
  const en = lang === 'en';
  const winner = 'winner' in status ? status.winner : undefined;
  const outcome = !winner ? 'draw' : winner === userColor ? 'win' : 'loss';
  const title = !winner ? (en ? 'Draw' : 'Tablas')
    : !rival ? (winner === 'w' ? 'Ganan las blancas' : 'Ganan las negras')
    : outcome === 'win' ? (en ? 'You won!' : '¡Ganaste!') : (en ? 'You lost' : 'Perdiste');
  const cause = status.kind === 'playing' ? '' : reasons[status.kind === 'draw' ? status.reason : status.kind][Number(en)];
  const reason = (en ? status.kind === 'tiempo' ? 'on ' : 'by ' : 'por ') + cause;
  // El aviso solo sale cuando la partida termina con la pantalla abierta, no al reabrir una ya terminada.
  const seenPlaying = useRef(!cause);
  if (!cause) seenPlaying.current = true;
  return <>
    <div className="result-board">
      {children}
      {cause && seenPlaying.current && <ResultToast title={title} reason={reason} rival={rival} outcome={outcome} lang={lang} />}
    </div>
    <div className="result-line" role="status">
      {cause && <>{en ? 'Result' : 'Resultado'}: {title} ({status.kind === 'tiempo' || status.kind === 'abandono' ? reason : cause})</>}
    </div>
  </>;
}
