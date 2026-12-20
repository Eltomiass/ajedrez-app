import { useEffect, useState } from 'react';
import { useLiveAnalysis } from '../app/useAnalysis';
import { formatScore } from '../engine';
import { uciLineToSan } from '../game';
import { getSetting, setSetting } from '../storage';

export function useReviewEngine(fen: string | null) {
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
  return { ...live, enabled, result, toggle, warning };
}

function numberedLine(fen: string, pv: string[]) {
  const fields = fen.split(' ');
  const offset = fields[1] === 'b' ? 1 : 0;
  return uciLineToSan(fen, pv, 8).map((san, i) => {
    const n = Number(fields[5]) + Math.floor((i + offset) / 2);
    return (i + offset) % 2 ? (i ? san : n + '… ' + san) : n + '. ' + san;
  }).join(' ');
}

interface Props {
  engine: ReturnType<typeof useReviewEngine>;
  onPreview(uci?: string): void;
}

export function EnginePanel({ engine, onPreview }: Props) {
  const { enabled, result, thinking, warning, error, toggle } = engine;
  return <section className="review-card">
    <button role="switch" aria-checked={!!enabled} disabled={enabled === undefined} onClick={toggle}>
      Motor en vivo <span aria-hidden="true">{enabled ? ' · Encendido' : ' · Apagado'}</span>
    </button>
    {warning && <p role="alert">{warning}</p>}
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
  </section>;
}
