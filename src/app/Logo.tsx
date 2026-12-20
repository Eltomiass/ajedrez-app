import { createContext, useContext } from 'react';

export const HomeContext = createContext<() => void>(() => {});

export function Logo() {
  const onHome = useContext(HomeContext);
  return (
    <button type="button" className="app-logo" aria-label="Ir al inicio" onClick={onHome}>
      <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" fill="currentColor">
        <circle cx="20" cy="20" r="19" />
        <path fill="var(--panel)" d="M18.5 6h3v3h3v3h-3v3h-3v-3h-3V9h3z
          M8 15l7 4 5-4 5 4 7-4-5 11H13zM13 28h14l2 3H11z" />
      </svg>
      <span>Ajedrez</span>
    </button>
  );
}
