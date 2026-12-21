import { useEffect, useRef, useState } from 'react';
import {
  deleteGame, deleteSetting, getSetting, listGames, savedGameToPgn, setSetting,
  type SavedGame,
} from '../storage';
import { fullMoveCount, gameDate, pgnFileName, playersLabel, resultLabel, timeClassLabel, userOutcome } from './gamesFormat';
import { Logo } from './Logo';
import './game.css';
import './games.css';

interface GamesPageProps {
  links: React.ReactNode;
  onBack: () => void;
  onOpen: (id: string) => void;
  onReview: (id: string) => void;
  onShowImport: () => void;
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

export function GamesPage({ links, onBack, onOpen, onReview, onShowImport }: GamesPageProps) {
  const [source, setSource] = useState('');
  const [outcome, setOutcome] = useState('');
  const [limit, setLimit] = useState(50);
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
        await Promise.all([deleteSetting('currentGameId'), deleteSetting('currentGameMode')]);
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

  const filtered = games?.filter(game => (!source || game.source === source)
    && (!outcome || userOutcome(game.result, game.userColor) === outcome)) ?? [];
  return (
    <main className="game games">
      <header className="play-header">
        <Logo />
        <h1>Mis partidas</h1>
        <nav className="play-actions">
          <button disabled={busy} onClick={onShowImport}>Importar</button>
          <button disabled={busy} onClick={onBack}>Volver al tablero</button>
          {links}
        </nav>
      </header>
      <div className="games-filters">
        <label>Origen
          <select value={source} onChange={e => { setSource(e.target.value); setLimit(50); }}>
            <option value="">Todas</option><option value="local">Locales</option>
            <option value="chesscom">chess.com</option><option value="pgn">PGN</option>
          </select>
        </label>
        <label>Mi resultado
          <select value={outcome} onChange={e => { setOutcome(e.target.value); setLimit(50); }}>
            <option value="">Todos</option><option value="win">Ganadas</option>
            <option value="loss">Perdidas</option><option value="draw">Tablas</option>
          </select>
        </label>
      </div>
      {!!games?.length && <small role="status">Mostrando {Math.min(limit, filtered.length)} de {filtered.length}
        {outcome && ' · Solo partidas con tu color identificado'}</small>}
      {error && <p role="alert">{error}</p>}
      {!games && !error && <p role="status">Cargando…</p>}
      {games?.length === 0 && <p>Aún no tienes partidas guardadas. ¡Juega una!</p>}
      <ul>
        {filtered.slice(0, limit).map(saved => {
          const { id, moves, result } = saved;
          const date = gameDate(saved);
          const personal = userOutcome(result, saved.userColor);
          const count = fullMoveCount(moves);
          const name = playersLabel(saved);
          const description = `${name}, ${date}, ${id.slice(0, 6)}`;
          const copyLabel = copied === id ? 'Copiado' : 'Copiar PGN';
          return (
            <li key={id}>
              <div>
                <h2>{name} {currentId === id && <span>Abierta</span>}</h2>
                <div>{personal ? <strong className={personal}>
                  {{ win: 'Ganaste', loss: 'Perdiste', draw: 'Tablas' }[personal]}
                </strong> : resultLabel(result)} · {count} {count === 1 ? 'jugada' : 'jugadas'}
                  {saved.termination && ' · ' + saved.termination}</div>
                <small>{[date, { local: 'Local', chesscom: 'chess.com', pgn: 'PGN' }[saved.source],
                  timeClassLabel(saved.timeClass)].filter(Boolean).join(' · ')}</small>
              </div>
              <div className="games-actions">
                {saved.source === 'local' && <button disabled={busy} aria-label={`Abrir ${description}`}
                  onClick={() => openGame(id)}>Abrir</button>}
                <button disabled={busy} aria-label={`Revisar ${description}`}
                  onClick={() => onReview(id)}>Revisar</button>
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
      {filtered.length > limit && <button className="games-more" onClick={() => setLimit(limit + 50)}>Mostrar más</button>}
    </main>
  );
}
