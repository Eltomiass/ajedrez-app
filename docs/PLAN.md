# Plan del proyecto

> 2026-12-19: el usuario pidió avanzar todas las fases sin pedir visto bueno en cada una ("superviso al último").

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Estructura, tablero con reglas, partidas locales, PWA | **Hecha** (falta que el usuario pruebe instalación sin internet en Chrome) |
| 2 | Piezas y temas personalizados | **Hecha** |
| 3 | Importar de chess.com y PGN | **Hecha** (probado con 548 partidas reales) |
| 4 | Análisis con Stockfish WASM | **Hecha** |
| 5 | Modo profesor | **Hecha** (clasificación, explicaciones, ejercicios, estadísticas) |
| 6 | Extras | **Hecha** salvo jugar online (requiere decisión del usuario) |

## Fase 1 — hecha
Partida local completa con todas las reglas, clic y arrastre, coronación, historial, deshacer, girar, autoguardado en IndexedDB, "Mis partidas" (abrir, borrar, exportar/copiar PGN), PWA (manifiesto + service worker). Revisión cruzada hecha (4 hallazgos de Codex corregidos).
Nota: el navegador integrado de Claude no permite service workers; la prueba de instalación/sin internet queda para el usuario (`npm run build` y `npm run preview`, abrir en Chrome, instalar, cortar internet, recargar).

## Fase 2 — Piezas y temas
- Temas de tablero predefinidos (colores de casillas, resaltados) y colores personalizados.
- Juegos de piezas: provisional (Unicode), uno o más juegos SVG propios dibujados para la app, y **juegos subidos por el usuario** (12 imágenes SVG/PNG, guardadas en el dispositivo).
- Pantalla "Apariencia" con vista previa. La elección se guarda y se aplica en toda la app.
- Seguridad: las imágenes subidas se muestran siempre con `<img>` (nunca insertando el SVG en la página), así un SVG con código no puede ejecutarse.

## Fase 3 — Importar
- chess.com por nombre de usuario: API pública `https://api.chess.com/pub/player/{usuario}/games/archives` → meses → partidas (PGN). Elegir meses, evitar duplicados, guardar jugadores, ratings, ritmo, URL y color del usuario.
- Pegar o subir un PGN (uno o varios juegos).
- Ver partidas importadas en "Mis partidas" con filtros (origen, resultado).
- Visor de partidas: avanzar/retroceder jugada a jugada (base para el análisis).

## Fase 4 — Stockfish
- Stockfish WebAssembly en un Web Worker (sin servidor, sin internet).
- Barra de evaluación, mejores jugadas (varias líneas), gráfica de ventaja de toda la partida.
- Análisis completo de una partida con progreso y resultados guardados en el dispositivo.

## Fase 5 — Modo profesor
- Clasificar cada jugada (genial / buena / imprecisión / error / error grave) por la pérdida de probabilidad de ganar.
- Explicar por qué en lenguaje de principiante (pieza colgada, horquilla no vista, mate no visto, rey descuidado, cambio malo…) y mostrar la jugada correcta.
- Ejercicios creados con mis propios errores (repaso espaciado).
- Estadísticas de mis errores más frecuentes.

## Fase 6 — Extras
- Jugar contra Stockfish con niveles.
- Reloj de ajedrez para partidas locales.
- (Requiere decisión del usuario) jugar online por enlace: necesita un servidor o servicio externo.
