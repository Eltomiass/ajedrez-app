/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    // PWA: genera el manifiesto y un service worker que guarda la app en caché
    // para que se pueda instalar y abrir sin internet.
    VitePWA({
      // 'prompt': cuando haya versión nueva, la app pregunta antes de recargar
      // (así no se pierde una partida a medias). Ver src/app/pwa.ts.
      registerType: 'prompt',
      includeAssets: ['icons/favicon-32.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Ajedrez',
        short_name: 'Ajedrez',
        description: 'Juega, analiza y aprende de tus partidas de ajedrez.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#1f2937',
        theme_color: '#1f2937',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Todo lo de la app queda guardado en el dispositivo, incluido Stockfish (≈1,8 MB de .wasm).
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2,wasm,txt}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
