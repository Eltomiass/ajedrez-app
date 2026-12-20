# Tareas

Formato: `[ID] descripción — responsable`. Mover entre secciones al tomar/terminar.

## Pendiente (Fase 1)
- [F1-08] Pantalla "Mis partidas" (lista, abrir, borrar, exportar PGN) — **Codex**
- [F1-10] Revisión del código de Codex — **Claude**; `/codex:review` del código de Claude — **Codex**
- [F1-11] Cierre de fase: actualizar docs, commit, (opcional) subir a GitHub — **Claude**

## En curso
_(nada)_

## Hecho
- [F0-01] Plugin de Codex instalado y verificado — **Claude**
- [F0-02] Repositorio Git y archivos de coordinación — **Claude**
- [F1-01] Proyecto Vite + React + TS + Vitest (sin ESLint, ver D-006) — **Claude**
- [F1-02] Módulo `game/` (`ChessGame`) + hook `src/app/useChessGame.ts` — **Claude**
- [F1-03] Pruebas unitarias de `game/` (enroque, al paso, coronación, mates, tablas) — **Codex**
- [F1-04] Componente tablero: render 8x8, piezas provisionales, coordenadas, girar tablero — **Codex**
- [F1-05] Interacción: clic-clic, arrastrar (mouse y táctil), resaltar legales y última jugada, diálogo de coronación — **Codex**
- [F1-06] Pantalla de partida: lista de jugadas SAN, botones nueva/deshacer/girar, aviso de fin de partida, diseño adaptable — **Codex**
- [F1-07] Módulo `storage/` (IndexedDB) + hook `usePersistentGame` con autoguardado — **Claude**
- [F1-09] PWA: manifiesto, íconos provisionales (`scripts/make-icons.mjs`), service worker — **Claude**
