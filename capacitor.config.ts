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
    // Fondo mientras carga (igual que el de la app) y sin rebote al desplazar.
    backgroundColor: '#1f2937',
    scrollEnabled: false,
    contentInset: 'never',
  },
};

export default config;
