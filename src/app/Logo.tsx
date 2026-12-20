import { createContext, useContext } from 'react';
import { strawHat } from '../themes/pieces/strawHat';

export const HomeContext = createContext<() => void>(() => {});

/** El logo de la app es el rey "Sombrero de paja" (el mismo que se usa para jugar). */
export const LOGO_IMAGE = strawHat.images.wK;

/** Pone el rey como ícono de la pestaña del navegador. */
export function setFavicon(): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.append(link);
  }
  link.type = 'image/svg+xml';
  link.href = LOGO_IMAGE;
}

export function Logo() {
  const onHome = useContext(HomeContext);
  return (
    <button type="button" className="app-logo" aria-label="Ir al inicio" onClick={onHome}>
      <img src={LOGO_IMAGE} alt="" width="44" height="44" />
      <span>Ajedrez</span>
    </button>
  );
}
