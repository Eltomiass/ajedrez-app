# AGENTS.md — Reglas comunes para Claude y Codex

Este archivo lo leen **ambas IAs** (Codex lo carga automáticamente; Claude llega aquí desde `CLAUDE.md`).

## El proyecto
App de ajedrez personalizada: PWA instalable (PC, celular, sin internet).
Stack: **React + TypeScript + Vite**, reglas con **chess.js**, datos locales en **IndexedDB**,
motor **Stockfish (WebAssembly)** corriendo en el navegador.

## Idioma
- Documentación, comentarios de commits y textos de la interfaz: **español**.
- Nombres de variables, funciones y archivos de código: **inglés** (convención estándar).

## Roles
| Quién | Responsabilidad |
|---|---|
| **Claude** (arquitecto/líder) | Planificación, división de tareas, arquitectura, integración del motor, análisis, "modo profesor", revisión del trabajo de Codex. |
| **Codex** | Interfaz, estilos, piezas y temas, pruebas, tareas repetitivas. Revisa el código de Claude (`/codex:review`) antes de cerrar cada fase. |

## Reglas de trabajo
1. **Una IA a la vez sobre los mismos archivos.** Antes de empezar, mira `docs/TAREAS.md`: si una tarea está "en curso" por la otra IA, no toques sus archivos.
2. **Al tomar una tarea**: muévela a "En curso" en `docs/TAREAS.md` con tu nombre.
3. **Al terminar una tarea**:
   - Muévela a "Hecho" en `docs/TAREAS.md`.
   - Agrega una entrada en `docs/HANDOFF.md` (hice X, falta Y, ojo con Z).
   - Si tomaste una decisión de diseño, anótala en `docs/DECISIONES.md`.
   - Haz **un commit pequeño** con mensaje claro en español, p. ej. `feat: tablero con movimientos legales`.
4. **Commits pequeños y frecuentes.** Prefijos: `feat:`, `fix:`, `style:`, `test:`, `docs:`, `chore:`, `refactor:`.
5. **No instales dependencias nuevas** sin que la tarea lo indique o sin anotarlo en `docs/DECISIONES.md`.
6. **Antes de cerrar una tarea de código**: `npm run build` y `npm test` deben pasar.
7. No subas secretos ni datos personales al repositorio.
8. Archivos de texto en **UTF-8 sin BOM**. Los `import` van todos juntos al principio del archivo (primero paquetes, luego archivos propios).
9. Codex trabaja dentro de un sandbox donde `.git` es de solo lectura: **Codex no hace commits**; Claude revisa y commitea (ver D-008).

## Estructura prevista (se completa en la fase 1)
```
src/
  app/        # arranque, rutas, layout
  board/      # tablero, casillas, arrastrar/soltar (UI)
  game/       # lógica de partida sobre chess.js (sin UI)
  storage/    # IndexedDB
  engine/     # Stockfish (fase 4)
  teacher/    # modo profesor (fase 5)
  themes/     # piezas y temas (fase 2)
docs/         # coordinación
```
Regla: la **lógica** (`game/`, `engine/`, `teacher/`) no importa nada de React; la **UI** usa la lógica.

## Archivos de coordinación
- `docs/PLAN.md` — fases del proyecto
- `docs/TAREAS.md` — pendiente / en curso / hecho, y quién tiene cada una
- `docs/HANDOFF.md` — bitácora de relevo
- `docs/DECISIONES.md` — decisiones de diseño y por qué
