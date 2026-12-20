# Decisiones de diseño

Formato: número, fecha, decisión, por qué, alternativas descartadas.

## D-001 (2026-12-19) — PWA con React + TypeScript + Vite
- **Por qué:** una sola base de código para PC, celular y tablet; instalable y funciona sin internet. TypeScript evita muchos errores al crecer el proyecto. Vite es rápido y sencillo.
- **Descartado:** apps nativas (doble trabajo), Electron (no sirve en celular).

## D-002 (2026-12-19) — Reglas con chess.js
- **Por qué:** biblioteca madura y probada; valida jugadas, detecta finales y lee/escribe PGN (necesario para chess.com en la fase 3).

## D-003 (2026-12-19) — Datos en el dispositivo con IndexedDB
- **Por qué:** guarda mucha información (cientos de partidas y análisis) y funciona sin internet. `localStorage` es muy limitado.

## D-004 (2026-12-19) — Stockfish en WebAssembly (fase 4)
- **Por qué:** el motor gratuito más fuerte; corre en el navegador sin servidor, también sin internet.

## D-005 (2026-12-19) — Separar lógica y UI
- **Por qué:** `game/`, `engine/` y `teacher/` sin React, para poder probarlos solos y para que Claude (lógica) y Codex (UI) no choquen en los mismos archivos.
