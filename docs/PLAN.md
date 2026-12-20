# Plan del proyecto

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Estructura del proyecto, tablero con reglas, partidas locales y PWA instalable | Planificada (esperando visto bueno) |
| 2 | Piezas y temas personalizados (SVG propios, subir diseños, colores) | Pendiente |
| 3 | Importar partidas de chess.com (API pública por usuario) y pegando PGN | Pendiente |
| 4 | Análisis con Stockfish WASM: barra de evaluación, mejores jugadas, gráfica de ventaja | Pendiente |
| 5 | Modo profesor: clasificar jugadas, explicar errores para principiantes, ejercicios con mis errores, estadísticas | Pendiente |
| 6 | Extras (jugar online por enlace, etc.) | Pendiente |

## Fase 1 — detalle

**Objetivo:** abrir la app en el navegador (o instalada), jugar una partida completa con otra persona en el mismo dispositivo, que respete todas las reglas, y que la partida se guarde y pueda retomarse aun sin internet.

**Criterios de "terminado":**
- Se puede jugar una partida completa: jaque, jaque mate, ahogado, enroque, captura al paso, coronación (con elección de pieza), tablas por repetición / 50 movimientos / material insuficiente.
- Movimiento por **clic-clic** y **arrastrar**; resalta casillas legales y la última jugada; funciona con el dedo en el celular.
- Lista de jugadas en notación (SAN), deshacer, nueva partida, girar el tablero.
- La partida en curso se guarda sola en IndexedDB y se recupera al recargar; lista de partidas guardadas; exportar a PGN.
- PWA: se puede instalar y abre **sin internet**.
- `npm run build` y `npm test` pasan. Revisión cruzada hecha.

Ver tareas en `docs/TAREAS.md`.
