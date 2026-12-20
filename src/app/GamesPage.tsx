import { useEffect, useRef, useState } from 'react';
import {
  deleteGame, deleteSetting, getSetting, listGames, savedGameToPgn, setSetting,
  type SavedGame,
} from '../storage';
import { fullMoveCount, pgnFileName, resultLabel } from './gamesFormat';
import './game.css';
import './games.css';

interface GamesPageProps {
  onBack: () => void;
  onOpen: (id: string) => void;
}

function downloadPgn(saved: SavedGame) {
  const blob = new Blob([savedGameToPgn(saved)], { type: 'application/x-chess-pgn;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = pgnFileName(saved);
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function GamesPage({ onBack, onOpen }: GamesPageProps) {
  const [games, setGames] = useState<SavedGame[] | null>(null);
  const [currentId, setCurrentId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<string>();
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let active = true;
    Promise.all([listGames(), getSetting<string>('currentGameId')])
      .then(([saved, id]) => {
        if (!active) return;
        setGames(saved);
        setCurrentId(id);
      })
      .catch(() => {
        if (active) setError('No se pudieron cargar las partidas guardadas.');
      });
    return () => {
      active = false;
      window.clearTimeout(timer.current);
    };
  }, []);

  async function openGame(id: string) {
    setBusy(true);
    setError('');
    try {
      await setSetting('currentGameId', id);
      onOpen(id);
    } catch {
      setError('No se pudo abrir la partida.');
      setBusy(false);
    }
  }

  async function removeGame(id: string) {
    if (!window.confirm('¿Borrar esta partida? No se puede deshacer.')) return;
    setBusy(true);
    setError('');
    let deleted = false;
    try {
      await deleteGame(id);
      deleted = true;
      setGames(previous => previous?.filter(game => game.id !== id) ?? null);
      if (id === currentId) {
        await deleteSetting('currentGameId');
        setCurrentId(undefined);
      }
      setGames(await listGames());
    } catch {
      setError(deleted
        ? 'Se borró la partida, pero no se pudo actualizar la vista. Vuelve a entrar en Mis partidas.'
        : 'No se pudo borrar la partida.');
    } finally {
      setBusy(false);
    }
  }

  async function copyPgn(saved: SavedGame) {
    setError('');
    window.clearTimeout(timer.current);
    setCopied(undefined);
    try {
      await navigator.clipboard.writeText(savedGameToPgn(saved));
      setCopied(saved.id);
      timer.current = window.setTimeout(() => setCopied(undefined), 2000);
    } catch {
      setError('No se pudo copiar el PGN. Revisa los permisos del portapapeles.');
    }
  }

  function exportPgn(saved: SavedGame) {
    setError('');
    try {
      downloadPgn(saved);
    } catch {
      setError('No se pudo exportar el PGN.');
    }
  }

  return (
    <main className="game games">
      <header>
        <h1>Mis partidas</h1>
        <button disabled={busy} onClick={onBack}>Volver al tablero</button>
      </header>
      {error && <p role="alert">{error}</p>}
      {!games && !error && <p role="status">Cargando…</p>}
      {games?.length === 0 && <p>Aún no tienes partidas guardadas. ¡Juega una!</p>}
      <ul>
        {games?.map(saved => {
          const { id, white, black, moves, result, updatedAt } = saved;
          const date = new Date(updatedAt).toLocaleString('es');
          const count = fullMoveCount(moves);
          const name = `${white} vs ${black}`;
          const description = `${name}, ${date}, ${id.slice(0, 6)}`;
          const copyLabel = copied === id ? 'Copiado' : 'Copiar PGN';
          return (
            <li key={id}>
              <div>
                <h2>{name} {currentId === id && <span>Abierta</span>}</h2>
                <div>{resultLabel(result)} · {count} {count === 1 ? 'jugada' : 'jugadas'}</div>
                <small>Última modificación: {date}</small>
              </div>
              <div className="games-actions">
                <button disabled={busy} aria-label={`Abrir ${description}`}
                  onClick={() => openGame(id)}>Abrir</button>
                <button disabled={busy} aria-label={`Exportar PGN de ${description}`}
                  onClick={() => exportPgn(saved)}>Exportar PGN</button>
                <button disabled={busy} aria-label={`${copyLabel} de ${description}`}
                  onClick={() => copyPgn(saved)}><span aria-live="polite">{copyLabel}</span></button>
                <button disabled={busy} aria-label={`Borrar ${description}`}
                  onClick={() => removeGame(id)}>Borrar</button>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
