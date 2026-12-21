/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    // onnxruntime-web trae su .wasm (≈15 MB) y Vite lo copiaría a assets/, pero nosotros lo cargamos
    // desde public/engine/ort/ (ver src/engine/maiaWeb.ts). Se quita la copia que no se usa.
    {
      name: 'drop-unused-ort-wasm',
      apply: 'build',
      generateBundle(_options, bundle) {
        for (const name of Object.keys(bundle)) {
          if (/ort-wasm-simd-threaded.*\.wasm$/.test(name)) delete bundle[name];
        }
      },
    },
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
        // Maia (modelo ≈22 MB + ONNX Runtime ≈15 MB) NO se descarga al instalar: solo la primera
        // vez que eliges Maia. Desde ahí queda guardado y funciona sin internet (runtimeCaching).
        globIgnores: ['**/engine/maia/**', '**/engine/ort/**', '**/assets/ort-*'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/engine/maia/') || url.pathname.includes('/engine/ort/'),
            handler: 'CacheFirst',
            options: { cacheName: 'maia-motor', expiration: { maxEntries: 10 } },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    // maia3-js importa 'onnxruntime-web' (versión con WebGPU, ≈30 MB de .wasm). Usamos la versión
    // solo-WebAssembly (≈15 MB), que es la que se copia a public/engine/ort/.
    alias: [{ find: /^onnxruntime-web$/, replacement: 'onnxruntime-web/wasm' }],
  },
  test: {
    // Los procesos separados fallan con EPERM en el sandbox de Windows.
    pool: 'threads',
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
