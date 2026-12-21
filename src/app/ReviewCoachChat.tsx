import { useEffect, useRef, useState } from 'react';
import { safeSay, templateCoach, type Coach } from '../blindfold';
import type { Color } from '../game';
import { SUGGESTED_QUESTIONS, answerGameQuestion, type GameReview } from '../teacher';
import { appleCoach } from './appleCoach';
import './coach-chat.css';

interface Line { id: number; from: 'you' | 'coach'; text: string; ply?: number }

/**
 * "Charla con el profesor" bajo el análisis: preguntas libres sobre la partida.
 * Las respuestas salen del análisis de Stockfish; Apple Intelligence (si está) solo las redacta.
 */
export function ReviewCoachChat({ review, me: knownColor, result, onJump }: {
  review: GameReview;
  /** Color del usuario; si no se sabe (partida local o importada), se le pregunta. */
  me?: Color;
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  onJump?(ply: number): void;
}) {
  const [me, setMe] = useState<Color | undefined>(knownColor);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [coach, setCoach] = useState<Coach>(templateCoach);
  const next = useRef(1);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    appleCoach.available().then((ok) => { if (alive && ok) setCoach(appleCoach); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [lines]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy || !me) return;
    setDraft('');
    setBusy(true);
    setLines((l) => [...l, { id: next.current++, from: 'you', text: q }]);
    const answer = answerGameQuestion(review, me, q, result);
    const text = await safeSay(coach, { topic: 'question', question: q, facts: answer.facts.concat(answer.text), fallback: answer.text });
    setLines((l) => [...l, { id: next.current++, from: 'coach', text, ply: answer.ply }]);
    setBusy(false);
  }

  return <section className="coach-chat" aria-label="Charla con el profesor">
    <h3>Pregúntale al profesor <small>{coach.name}</small></h3>
    {!me && <div className="coach-chat-chips" role="group" aria-label="Tu color">
      <p className="coach-chat-hint" style={{ gridColumn: '1 / -1' }}>¿Con qué color jugaste esta partida?</p>
      <button type="button" onClick={() => setMe('w')}>Blancas</button>
      <button type="button" onClick={() => setMe('b')}>Negras</button>
    </div>}
    {me && <>
    <div className="coach-chat-log" ref={log} role="log">
      {lines.length === 0 && <p className="coach-chat-hint">Pregúntame sobre esta partida.</p>}
      {lines.map((l) => <p key={l.id} className={'coach-chat-' + l.from}>
        {l.text}
        {l.ply !== undefined && onJump && <button type="button" onClick={() => onJump(l.ply!)}>Ver jugada</button>}
      </p>)}
    </div>
    <div className="coach-chat-chips">
      {SUGGESTED_QUESTIONS.map((q) => <button key={q} type="button" disabled={busy} onClick={() => ask(q)}>{q}</button>)}
    </div>
    <form onSubmit={(e) => { e.preventDefault(); void ask(draft); }}>
      <input aria-label="Tu pregunta" placeholder="Escribe tu pregunta…" value={draft} disabled={busy} onChange={(e) => setDraft(e.target.value)} />
      <button disabled={busy || !draft.trim()}>{busy ? '…' : 'Preguntar'}</button>
    </form>
    </>}
  </section>;
}
