import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';

/**
 * Registra el service worker (lo que permite usar la app web sin internet).
 * Si hay una versión nueva, pregunta antes de recargar para no cortar una partida.
 *
 * En la app de iPhone (Capacitor) NO se usa: ahí todos los archivos ya vienen dentro de la app
 * y el navegador interno de iOS no admite service workers.
 */
export function setupPwa(): void {
  if (Capacitor.isNativePlatform()) return;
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
