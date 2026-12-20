import { registerSW } from 'virtual:pwa-register';

/**
 * Registra el service worker (lo que permite usar la app sin internet).
 * Si hay una versión nueva, pregunta antes de recargar para no cortar una partida.
 * Más adelante se puede cambiar el `confirm` por un aviso más bonito dentro de la app.
 */
export function setupPwa(): void {
  if (!('serviceWorker' in navigator)) return;
  const updateSW = registerSW({
    onNeedRefresh() {
      if (window.confirm('Hay una versión nueva de la app. ¿Actualizar ahora?')) {
        void updateSW(true);
      }
    },
    onOfflineReady() {
      console.info('La app ya funciona sin internet.');
    },
  });
}
