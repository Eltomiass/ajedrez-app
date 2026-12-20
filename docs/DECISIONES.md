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

## D-006 (2026-12-19) — Sin ESLint/Prettier por ahora
- **Por qué:** TypeScript en modo estricto ya atrapa la mayoría de errores; menos configuración para empezar. Se puede agregar después.
- **Nota:** `npm audit` marca 4 avisos "moderados" en `vite-plugin-pwa` → `workbox-build` → `minimatch`. Solo se usan al **compilar**, no llegan a la app. Se revisa al actualizar el plugin.

## D-007 (2026-12-19) — `ChessGame` es la única puerta a chess.js
- **Por qué:** la UI solo usa `src/game` (tipos propios + `ChessGame`) y el hook `src/app/useChessGame.ts`. Las partidas se guardan como lista de jugadas **UCI** (`e2e4`, `e7e8q`): compacto y es lo que entiende Stockfish.
- `play()` devuelve `null` en vez de lanzar error si la jugada es ilegal; coronación sin pieza = dama.

## D-008 (2026-12-19) — Codex en Windows necesita `windows.sandbox="unelevated"`
- **Problema:** sin ese ajuste, Codex pide aprobación para cada comando y, al correr sin ventana (plugin o `codex exec`), falla con `Rejected("approval request failed")`.
- **Solución actual:** lanzar Codex con `codex exec --sandbox workspace-write -c 'windows.sandbox="unelevated"' -` (el prompt va por la entrada estándar). Dentro del sandbox, `.git` es de solo lectura: **Codex no hace commits**; Claude revisa y hace el commit.
- **Resuelto (2026-12-19):** con aprobación del usuario se agregó `[windows] sandbox = "unelevated"` a `~/.codex/config.toml` (respaldo en `config.toml.bak-2026-12-19`). Ya funciona `/codex:rescue` con `--write` sin pasar el ajuste a mano. Sigue valiendo: `.git` es de solo lectura para Codex, así que Claude hace los commits.

## D-005 (2026-12-19) — Separar lógica y UI
- **Por qué:** `game/`, `engine/` y `teacher/` sin React, para poder probarlos solos y para que Claude (lógica) y Codex (UI) no choquen en los mismos archivos.

## D-009 (2026-12-19) — Interacción del tablero
GamePage controla selección, destinos y coronación para que ambos gestos usen la misma validación de ChessGame. Board solo mantiene el estado temporal del puntero. El diálogo nativo permite cancelar con Escape y gestiona el foco sin dependencias.

## D-010 (2026-12-19) — Vista previa de Apariencia
La partida permanece montada y oculta para conservar la orientación y la selección. La vista previa reutiliza Board en un contenedor inerte con una posición independiente que muestra jaque, destinos y última jugada.
