import { useMaiaLoad } from './useMaia';

export function MaiaLoadNotice({ retry }: { retry?(): void }) {
  const { state, ensure } = useMaiaLoad();
  if (state.status === 'error') return <div role="alert">
    <p>{state.message}</p>
    <button onClick={retry ?? (() => void ensure().catch(() => {}))}>Reintentar</button>
  </div>;
  if (state.status !== 'loading') return null;
  if (!state.total) return <p role="status">Preparando Maia…</p>;
  const percent = Math.round(100 * state.loaded / state.total);
  return <div role="status">
    Descargando Maia (solo la primera vez, ≈22 MB)… {percent} %
    <progress aria-label="Descarga de Maia" value={state.loaded} max={state.total} />
  </div>;
}
