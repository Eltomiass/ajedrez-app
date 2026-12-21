import { useEffect, useRef, useState } from 'react';
import { chatterLine, type Rival } from './rivalChatter';

export function useRivalChatter(rival: Rival | undefined, userTurn: boolean, fen: string, revision: number) {
  const [line, setLine] = useState('');
  const last = useRef(-Infinity);

  function speak(moment: Parameters<typeof chatterLine>[1]) {
    const now = performance.now();
    if (!rival || now - last.current < 8000) return;
    last.current = now;
    setLine(chatterLine(rival, moment));
  }

  useEffect(() => {
    setLine('');
  }, [revision, rival]);
  useEffect(() => {
    if (!line) return;
    const timeout = window.setTimeout(() => setLine(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [line]);
  useEffect(() => {
    if (!rival || !userTurn) return;
    const timeout = window.setTimeout(() => speak('slow'), 40001);
    return () => window.clearTimeout(timeout);
  }, [rival, userTurn, fen, revision]);

  return { line: rival ? line : '', speak };
}
