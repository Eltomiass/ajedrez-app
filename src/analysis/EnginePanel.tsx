import { useEffect, useState } from 'react';
import { MaiaElo } from '../app/MaiaElo';
import { MaiaLoadNotice } from '../app/MaiaLoadNotice';
import { useMaiaLoad, type useMaiaPrediction } from '../app/useMaia';
import { useLiveAnalysis } from '../app/useAnalysis';
import { formatScore } from '../engine';
import { applyUci, uciLineToSan } from '../game';
import { getSetting, setSetting } from '../storage';

type Rival = 'stockfish' | 'maia';

export function useReviewEngine(fen: string | null) {
  const [choice, setChoice] = useState<Rival>();
  useEffect(() => {
    let active = true;
    getSetting('reviewEngine').then(value => {
      if (active) setChoice(value === 'maia' ? 'maia' : 'stockfish');
    }).catch(() => {
      if (active) {
        setChoice('stockfish');
        setWarning('No se pudo leer la preferencia.');
      }
    });
    return () => { active = false; };
  }, []);
  function choose(value: Rival) {
    setChoice(value);
    setSetting('reviewEngine', value).catch(() => setWarning('No se pudo guardar la preferencia.'));
  }
  const [enabled, setEnabled] = useState<boolean>();
  const [warning, setWarning] = useState('');
  useEffect(() => {
    let active = true;
    const fallback = window.matchMedia('(min-width: 880px)').matches;
    getSetting<boolean>('liveEngine').then(value => {
      if (active) setEnabled(value ?? fallback);
    }).catch(() => {
      if (active) {
        setEnabled(fallback);
        setWarning('No se pudo leer la preferencia.');
      }
    });
    return () => { active = false; };
  }, []);
  function toggle() {
    setEnabled(!enabled);
    setWarning('');
    setSetting('liveEngine', !enabled).catch(() => setWarning('No se pudo guardar la preferencia.'));
  }
  const live = useLiveAnalysis(fen, { enabled: !!enabled, multiPv: 3 });
  const result = enabled && live.result?.fen === fen ? live.result : null;
  return { ...live, choice, choose, enabled, result, toggle, warning };
}

function numberedLine(fen: string, pv: string[]) {
  const fields = fen.split(' ');
  const offset = fields[1] === 'b' ? 1 : 0;
  return uciLineToSan(fen, pv, 8).map((san, i) => {
    const n = Number(fields[5]) + Math.floor((i + offset) / 2);
    return (i + offset) % 2 ? (i ? san : n + '… ' + san) : n + '. ' + san;
  }).join(' ');
}

interface HumanProps {
  elo: number;
  change(elo: number): void;
  played?: string;
  human: ReturnType<typeof useMaiaPrediction>;
}

function HumanPanel({ elo, change, played, human: { prediction, loading, error } }: HumanProps) {
  const { state } = useMaiaLoad();
  const actual = prediction && played && applyUci(prediction.fen, played);
  const probability = prediction?.moves.find(m => m.uci === played)?.probability ?? 0;
  return <>
    <MaiaElo value={elo} change={change} />
    <MaiaLoadNotice />
    {loading && state.status === 'ready' && <p role="status">Calculando jugadas…</p>}
    {error && state.status !== 'error' && <p role="alert">{error}</p>}
    {prediction && <div className="maia-lines" aria-live="polite">
      <strong>Lo que jugaría una persona de {elo}:</strong>
      {!prediction.moves.length && <p>Sin jugadas disponibles.</p>}
      {prediction.moves.slice(0, 5).map(({ uci, probability }) =>
        <div key={uci} className="maia-line" aria-current={played === uci || undefined}>
          <span>{applyUci(prediction.fen, uci)?.san} {played === uci && '✓'}</span>
          <progress aria-hidden="true" value={probability} max={1} />
          <span>{Math.round(probability * 100)} %</span>
        </div>)}
      {actual && <p>Jugada en la partida: <strong>{actual.san}</strong> · {Math.round(probability * 100)} % de las personas de ese nivel la juegan.</p>}
    </div>}
  </>;
}

interface Props extends HumanProps {
  engine: ReturnType<typeof useReviewEngine>;
  onPreview(uci?: string): void;
}

export function EnginePanel({ engine, onPreview, ...human }: Props) {
  const { enabled, result, thinking, warning, error, toggle } = engine;
  return <section className="review-card">
    <div role="radiogroup" aria-label="Motor del visor" className="pair">
      {(['stockfish', 'maia'] as const).map(value =>
        <button key={value} role="radio" aria-checked={engine.choice === value}
          disabled={!engine.choice} tabIndex={engine.choice === value ? 0 : -1}
          onClick={() => { onPreview(); engine.choose(value); }}
          onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
            event.preventDefault();
            event.stopPropagation();
            const other = event.currentTarget.parentElement?.querySelector<HTMLButtonElement>('[aria-checked=false]');
            other?.focus();
            other?.click();
          }}>{value === 'maia' ? 'Maia (humano)' : 'Stockfish'}</button>)}
    </div>
    {warning && <p role="alert">{warning}</p>}
    {engine.choice === 'maia' ? <HumanPanel {...human} /> : <>
      <button role="switch" aria-checked={!!enabled} disabled={enabled === undefined} onClick={toggle}>
        Motor en vivo <span aria-hidden="true">{enabled ? ' · Encendido' : ' · Apagado'}</span>
      </button>
      {enabled && <>
        {error && <p role="alert">{error}</p>}
        <p>Profundidad {result?.depth ?? '—'} {thinking && ' · pensando…'}</p>
        {result && !thinking && !result.lines.length && <p>Sin jugadas disponibles.</p>}
        {result?.lines.map(line => <button key={line.multipv} className="engine-line"
          onMouseEnter={() => onPreview(line.pv[0])} onMouseLeave={() => onPreview()}
          onFocus={() => onPreview(line.pv[0])} onBlur={() => onPreview()}
          onClick={() => onPreview(line.pv[0])}>
          <strong>{formatScore(line.score)}</strong> {numberedLine(result.fen, line.pv)}
        </button>)}
      </>}
    </>}
  </section>;
}
