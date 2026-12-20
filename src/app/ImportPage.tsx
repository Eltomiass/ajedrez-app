import { useEffect, useRef, useState } from 'react';
import {
  ChessComError, downloadChessComGames, fetchArchives, importPgnText,
  type ChessComArchive, type ImportProgress, type PgnTextImport,
} from '../import';
import { getSetting, saveImportedGames, setSetting, type SavedGame } from '../storage';
import { Logo } from './Logo';
import './game.css';
import './import.css';

const tabs = ['chess.com', 'PGN'];

export function ImportPage({ onBack }: { onBack(): void }) {
  const [tab, setTab] = useState(0);
  const [username, setUsername] = useState('');
  const [archives, setArchives] = useState<ChessComArchive[]>();
  const [selected, setSelected] = useState<ChessComArchive[]>([]);
  const [progress, setProgress] = useState<ImportProgress>();
  const controller = useRef<AbortController | null>(null);
  const [text, setText] = useState('');
  const [player, setPlayer] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [preview, setPreview] = useState<PgnTextImport>();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');

  useEffect(() => {
    let active = true;
    getSetting<string>('chesscomUsername').then(name => {
      if (active && name) setUsername(previous => previous || name);
    }).catch(() => { if (active) setError('No se pudo recuperar el último usuario.'); });
    return () => {
      active = false;
      controller.current?.abort();
    };
  }, []);

  function resetMessages() {
    setError('');
    setSummary('');
  }

  async function run(label: string, action: () => Promise<void>) {
    resetMessages();
    setBusy(label);
    try {
      await action();
    } catch (err) {
      setError(controller.current?.signal.aborted ? 'Importación cancelada.'
        : err instanceof ChessComError ? err.message : 'No se pudo completar la operación. Inténtalo de nuevo.');
    } finally {
      controller.current = null;
      setProgress(undefined);
      setBusy('');
    }
  }

  async function search() {
    setArchives(undefined);
    const months = await fetchArchives(username);
    setArchives(months);
    setSelected(months.slice(0, 3));
    await setSetting('chesscomUsername', username.trim()).catch(() => setError('No se pudo recordar el usuario.'));
  }

  async function save(games: SavedGame[], failed: number) {
    setProgress(undefined);
    setBusy('Guardando…');
    const { saved, skipped } = await saveImportedGames(games);
    setPreview(undefined);
    setSummary(`${saved} ${saved === 1 ? 'partida nueva' : 'partidas nuevas'} · ${skipped} ya ${skipped === 1 ? 'estaba' : 'estaban'} · ${failed} no se ${failed === 1 ? 'pudo' : 'pudieron'} leer`);
  }

  async function download() {
    if (!archives) return;
    const request = new AbortController();
    controller.current = request;
    const { games, failed } = await downloadChessComGames(username.trim(),
      archives.filter(month => selected.includes(month)),
      { signal: request.signal, onProgress: setProgress });
    request.signal.throwIfAborted();
    await save(games, failed);
  }

  async function review() {
    setPreview(undefined);
    const contents = await Promise.all(files.map(file => file.text()));
    // Cada archivo puede empezar directamente con jugadas, sin cabeceras.
    const combined: PgnTextImport = { games: [], errors: [] };
    for (const input of [text, ...contents]) {
      const offset = combined.games.length + combined.errors.length;
      const result = importPgnText(input, { source: 'pgn', username: player.trim() });
      combined.games.push(...result.games);
      combined.errors.push(...result.errors.map(e => ({ ...e, index: e.index + offset })));
    }
    setPreview(combined);
  }

  function changeTab(index: number) {
    if (busy || index === tab) return;
    resetMessages();
    setTab(index);
    document.getElementById('import-tab-' + index)?.focus();
  }

  return (
    <main className="game import-page">
      <header>
        <Logo />
        <h1>Importar</h1>
        <button disabled={!!busy} onClick={onBack}>Mis partidas</button>
      </header>
      <div role="tablist" aria-label="Origen de las partidas">
        {tabs.map((name, i) => (
          <button key={name} role="tab" id={'import-tab-' + i} aria-selected={tab === i}
            aria-controls={'panel-' + i} tabIndex={tab === i ? 0 : -1} disabled={!!busy}
            onClick={() => changeTab(i)} onKeyDown={e => {
              if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                e.preventDefault();
                changeTab(e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1 - i);
              }
            }}>{name}</button>
        ))}
      </div>
      <section role="tabpanel" id="panel-0" aria-labelledby="import-tab-0" hidden={tab !== 0}>
        <p>Solo usamos la API pública de chess.com. No pedimos tu contraseña.</p>
        <form onSubmit={e => { e.preventDefault(); void run('Buscando partidas…', search); }}>
          <label>Usuario de chess.com
            <input required disabled={!!busy} value={username} autoCapitalize="none" onChange={e => {
              setUsername(e.target.value);
              setArchives(undefined);
              resetMessages();
            }} />
          </label>
          <button disabled={!!busy || !username.trim()}>Buscar partidas</button>
        </form>
        {archives?.length === 0 && <p role="status">No hay partidas disponibles.</p>}
        {!!archives?.length && <fieldset disabled={!!busy} onChange={resetMessages}>
          <legend>Meses disponibles</legend>
          <button onClick={() => { resetMessages(); setSelected(archives); }}>Marcar todos</button>{' '}
          <button onClick={() => { resetMessages(); setSelected([]); }}>Ninguno</button>
          <div className="months">
            {archives.map(month => <label key={month.url}>
              <input type="checkbox" checked={selected.includes(month)}
                onChange={e => setSelected(e.target.checked ? [...selected, month] : selected.filter(m => m !== month))} />
              {month.label}
            </label>)}
          </div>
          <button className="primary" disabled={!selected.length || !!summary}
            onClick={() => run('Descargando…', download)}>
            Importar {selected.length} {selected.length === 1 ? 'mes' : 'meses'}
          </button>
        </fieldset>}
      </section>
      <section role="tabpanel" id="panel-1" aria-labelledby="import-tab-1" hidden={tab !== 1}>
        <fieldset disabled={!!busy} onChange={() => { resetMessages(); setPreview(undefined); }}>
          <label>Pega una o varias partidas en formato PGN
            <textarea rows={7} spellCheck={false} value={text} onChange={e => setText(e.target.value)} />
          </label>
          <label>Archivos PGN
            <input type="file" accept=".pgn,text/plain" multiple
              onChange={e => setFiles(Array.from(e.target.files ?? []))} />
          </label>
          <label>Tu nombre en esas partidas (opcional)
            <input value={player} onChange={e => setPlayer(e.target.value)} />
          </label>
          <button disabled={!text.trim() && !files.length} onClick={() => run('Revisando…', review)}>Revisar</button>
        </fieldset>
        {preview && <>
          <p role="status">{preview.games.length} {preview.games.length === 1 ? 'partida lista' : 'partidas listas'}, {preview.errors.length} con error</p>
          {!!preview.errors.length && <ul>{preview.errors.map(e =>
            <li key={e.index}>Partida {e.index} · {e.message}</li>)}</ul>}
          <button className="primary" disabled={!!busy || !preview.games.length || !!summary}
            onClick={() => run('Guardando…', () => save(preview.games, preview.errors.length))}>Guardar</button>
        </>}
      </section>
      {progress ? <div>
        <p role="status">Descargando {progress.label} ({progress.current} de {progress.total})…</p>
        <progress aria-label="Meses descargados" value={progress.current - 1} max={progress.total} />
        <button onClick={() => controller.current?.abort()}>Cancelar</button>
      </div> : busy && <p role="status">{busy}</p>}
      {error && <p role="alert">{error}</p>}
      {summary && <div>
        <p role="status">{summary}</p>
        <button className="primary" onClick={onBack}>Ver mis partidas</button>
      </div>}
    </main>
  );
}
