import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor "envuelve" la app web (carpeta dist/) en una app nativa de iPhone.
 * El proyecto de Xcode (ios/) se genera en la Mac de GitHub Actions (.github/workflows/ios.yml),
 * así que no hace falta una Mac para trabajar en Windows.
 */
const config: CapacitorConfig = {
  appId: 'app.ajedrez.personal',
  appName: 'Ajedrez',
  webDir: 'dist',
  ios: {
    // Fondo mientras carga (igual que el de la app). Toda la página se desplaza (como chess.com);
    // el espacio de la isla dinámica y la barra de inicio lo reserva el CSS con env(safe-area-inset-*).
    backgroundColor: '#1f2937',
    scrollEnabled: true,
    contentInset: 'never',
  },
};

export default config;
