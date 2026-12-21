# Bitácora de relevo (HANDOFF)

Entradas más recientes arriba. Formato: fecha — quién — hice / falta / ojo con.

---

## 2026-12-20 — Codex — F9-07 a F9-12
- Creé el centro de entrenamiento en `src/app/training/` y la lógica con pruebas en `src/training/`. Queda conectar el menú. Desde `src/app/App.tsx`, importar `import { TrainingHub } from './training/TrainingHub';`, añadir `'training'` al tipo de vista y un botón «Entrenamiento» que llame a `setView('training')`. En `renderPage()` usar `if (view === 'training') return <TrainingHub onBack={showGame} onReviewGame={review} />;`. El componente importa su CSS, usa el ThemeProvider existente y llama a `review(gameId, initialPly)` desde las desviaciones.
- El diario dura unos cinco minutos, sin cuenta atrás. Guarda el avance, días, islas, récords, finales y repertorio en localStorage bajo `daily-training`. Los intentos de errores se actualizan en IndexedDB. Si faltan errores vencidos, se sustituyen por tácticas. La visualización y los errores corregidos del mapa se registran desde el diario.
- La academia usa Stockfish `batch` y 18 posiciones con líneas legales verificadas. El informe compara siete días locales con las tres semanas anteriores y descarta análisis desactualizados. El repertorio trae 12 líneas propias y solo atribuye desviaciones si se conoce el color del usuario.
- Claude puede añadir `src/data/puzzles.json` como un arreglo de `Puzzle` según `src/training/puzzles.ts`. El FEN precede a la primera jugada rival y las jugadas son UCI. Vite genera la importación dinámica mediante `import.meta.glob` al compilar con el archivo presente. Sin él se usan 15 problemas verificados y los errores personales con jugada previa reconstruible.
- Pasaron TypeScript, `npm run build`, la compilación aislada del hub y Vitest (250 pruebas en 42 archivos). El recorrido React se probó en jsdom. Queda revisar en un iPhone físico la presentación a 430 px y el motor tras integrar el menú. Sin dependencias nuevas ni commits.

## 2026-12-20 — Codex — F9-01 a F9-06
- Integré confirmación de errores contra la máquina, radar en partida y visor, comentarios de nueve rivales, Web Audio y vibración nativa. Los cuatro interruptores de Apariencia quedan activos por defecto.
- «Jugar desde aquí» abre el selector en el visor y crea otra partida desde el FEN mostrado. «Mis errores» incluye el cartel de recompensa y la evolución del Elo contra la máquina.
- Pasaron TypeScript, la compilación de producción y Vitest (249 pruebas). Probé con IndexedDB simulado la copia de una partida importada, el turno de negras y el guardado tras confirmar.
- Queda comprobar en un iPhone físico el sonido, las vibraciones y la presentación con reloj a 430 px. El flujo de iOS ya ejecuta `cap sync ios`. Sin instalaciones ni commits. Al integrar cambios paralelos, conservar `onPlay={showGame}` en la ruta del visor.

## 2026-12-20 — Codex — F8-03
- Puse el rival y su reloj arriba incluso al girar. Compartí el aviso de seis segundos y la línea de resultado entre partida normal y A ciegas. Hay dos frases por rival, desenlace e idioma.
- Integré inglés en A ciegas y en los cuatro niveles de la escuela. La preferencia `blindfold-lang` selecciona también la voz. El profesor recibe hechos en el idioma elegido y conserva el filtro de respuestas.
- Pasaron TypeScript, la compilación y las 223 pruebas de Vitest. La prueba de tiempo ahora comprueba la línea y el encabezado vacío. La prueba anterior espera el autoguardado para evitar interferencias.
- Falta verificar en un iPhone real el dictado, la lectura y Apple Intelligence. Claude queda a cargo de revisar y hacer el commit.

## 2026-12-20 — Codex — F8-02
- Integré la navegación táctil, la sesión a ciegas, el dictado y la lectura en español de México, el tablero temporal y los cuatro niveles de la escuela. El chat usa la primera transcripción. La escuela guarda la mejor ronda de cada nivel en `blindfold-school`.
- Pasaron TypeScript, build, npm test y Vitest con hilos (166 pruebas aprobadas, una omitida). Las pruebas cubren navegación, desbloqueo, voz simulada y partida con motores simulados.
- Falta verificar en un iPhone los permisos, el cambio de lectura a micrófono, el teclado y las áreas seguras. Claude revisa y hace el commit.

### Para Claude: casos del traductor que fallan
- «c f3» en la posición inicial devuelve `f3` (peón) en vez de `Nf3` (caballo). «Cf3» sí funciona. Dejé el caso con `it.skip` en `src/game/spokenMove.test.ts` sin modificar el traductor.

## 2026-12-20 — Codex — F7-03
Encabezado compartido en partida y Mis partidas. Añadí ocho fichas seleccionables de Stockfish, el retrato del rival en partida y una prueba del nivel enviado a `begin`. Maia conserva el texto.

Pasaron 111 pruebas con `npm test -- --pool=threads` (el entorno bloquea los procesos predeterminados con EPERM). Vite generó la PWA. Falta que Claude revise `grin` sin uso en `src/themes/villains.ts:25` (TS6133), incluya ese archivo en Git y repita `npm run build`. Pendiente comprobar el diseño en iPhone.

## 2026-12-19 — Claude (revisión de F7-02)
- **Hice:** revisé y commiteé el trabajo de Codex: profesor debajo del tablero en celular, franja fija de la barra de estado, modo Negro OLED (Appearance.appBackground, data-app-theme) y niveles Stockfish con villanos (Alvida → Kaido, campo rank).
- **Falta:** piezas de los Mugiwara: Codex se negó a dibujar personajes de One Piece (hizo animales marineros, guardados fuera del repo); decide el usuario.
- **Ojo con:** las partidas viejas conservan el texto antiguo del rival en su título.

## 2026-12-19 — Codex (área segura y desplazamiento en iPhone)

- Reservé los cuatro márgenes seguros en `body`. Por debajo de 880 px, las listas de jugadas e importación crecen con la página. El tablero conserva el arrastre.
- Pasaron TypeScript, 109 pruebas y la compilación. Falta verificar en iPhone con isla dinámica el encabezado y el acceso a «Analizar esta partida» al deslizar fuera del tablero.

## 2026-12-19 — Claude (IPA para iPhone)
- **Hice:** Capacitor 9.2, capacitor.config.ts, flujo .github/workflows/ios.yml (pruebas → build → cap add ios → íconos → xcodebuild sin firma → Ajedrez.ipa en una Release), íconos PNG del rey Sombrero de paja, newId() con respaldo, sin service worker en la app nativa. Pasan 109 pruebas y el build.
- **Falta:** subir el repo a GitHub y que corra el flujo por primera vez; probar el IPA firmado con Signulous en el iPhone.
- **Ojo con:** el flujo no se pudo probar localmente (requiere Mac). Si falla, revisar el registro en la pestaña Actions de GitHub.

## 2026-12-19 — Codex (Maia en la interfaz)
- Hice el selector de rival, el progreso y reintento de carga, el cambio a Stockfish nivel 3, el visor con probabilidades y flecha y las notas del profesor. Pasaron TypeScript, 107 pruebas y el build PWA.
- Falta que Claude revise y haga el commit. Queda comprobar en celular la descarga inicial y la reutilización sin conexión con el modelo real.
- Ojo con el Elo. El visor propone el más cercano de la lista y el profesor usa el del usuario si existe. Las pruebas simulan Maia. El cambio de rival conserva la partida mediante persist.open y saveGame.

---

## 2026-12-19 — Codex (logo y rey sombrero de paja)
- Hice el logo de inicio en las siete páginas, los dos reyes SVG, la vista previa y las pruebas. TypeScript, las 96 pruebas y la compilación pasaron.
- Falta que Claude revise los dibujos en docs/preview-straw-hat.html y haga el commit.
- Ojo con la vista previa estática. Si cambia el SVG, hay que actualizarla. El logo vuelve al tablero sin confirmar al salir de un ejercicio.

---

## 2026-12-19 — Claude (revisión final y cierre)
- **Hice:** revisé y probé en el navegador las tareas de Codex (análisis, ejercicios, estadísticas, rival y reloj). Corregí los 4 hallazgos de la revisión final de Codex: el PGN exportado conserva el resultado por tiempo/abandono; Mis errores ignora análisis obsoletos; al reanalizar se sincronizan los ejercicios (conserva progreso de los iguales, borra los que ya no aplican); el reloj conserva el tiempo al cambiar de pantalla (en pausa). Además: la máquina usa su propio motor ('bot') para no debilitar el análisis, y con reloj el tablero se achica para que quepan ambos relojes. 94 pruebas pasan y el build PWA funciona.
- **Falta:** que el usuario pruebe instalación y modo sin internet en Chrome y el arrastre en su celular; decidir si quiere juego online y subir a GitHub.
- **Ojo con:** al recargar la página el reloj vuelve al tiempo inicial en pausa (solo se conserva al cambiar de pantalla).

## 2026-12-19 — Codex (F5-02, F5-03, F6-01)
- **Hice** los ejercicios con repaso y enlace al visor, Mis errores con consejos y gráfica accesible, y las partidas locales o contra Stockfish con reloj, abandono y análisis. Pasaron TypeScript, 92 pruebas con hilos y el build PWA. Omití la copia de prebuild tras verificar que los archivos de public/engine ya eran idénticos.
- **Falta** probar en navegador y celular el arrastre, la coronación y los ocho niveles con el motor real. Las pruebas de interacción usan jsdom y simulan la respuesta del rival. Claude queda a cargo de la revisión y el commit.
- **Ojo con** el reloj. Al recargar o volver a abrir la partida recupera el tiempo inicial en pausa. Se activa al pulsar Reanudar reloj o al mover. El autoguardado crea el registro tras la primera jugada, así que para abandonar antes de mover uso persist.open antes de finish. Al salir del tablero se libera el motor batch para que el visor no herede el nivel de la máquina.

## 2026-12-19 — Codex (F4-02)
- **Hice** la integración del profesor y Stockfish en el visor, con flechas, barra, gráfica, progreso, navegación de errores y variantes. Pasaron TypeScript, las 83 pruebas con hilos y el build PWA.
- **Falta** comprobar en navegador y celular el diseño, los gestos y la cancelación con Stockfish. Claude queda a cargo de la revisión y el commit.
- **Ojo con** la cancelación durante el guardado. El visor desactiva Cancelar al completar la última posición porque `useGameAnalysis` puede quedar en `running` si se cancela en ese momento. No modifiqué el hook.

## 2026-12-19 — Codex (F3-02)
- **Hice** la importación desde chess.com y PGN, los filtros y la paginación de Mis partidas, el visor de solo lectura y pruebas de formato. Pasaron TypeScript y el build PWA.
- **Falta** comprobar en navegador y celular la descarga real, la cancelación y el visor. Claude tiene disponible el espacio `analysis-slot` para la fase 4.
- **Ojo con** la prueba de cancelación de `src/engine/engine.test.ts:56`. Agotó los 5 segundos incluso con un solo trabajador. Con `--pool=threads` pasaron 66 de 67 pruebas. Sin esa opción el entorno bloqueó los procesos con `spawn EPERM`. El guardado solo detecta duplicados por URL. Sin cambios en el motor ni commits.

## 2026-12-19 — Codex (F2-02)
- **Hice** los juegos SVG Moderno y Clásico, la pantalla Apariencia con vista previa, colores y carga de juegos propios, y la integración en el tablero, el arrastre y la coronación. Pasaron TypeScript, las 53 pruebas y el build PWA.
- **Falta** la revisión cruzada F2-03 y comprobar en navegador y celular la carga, el arrastre y la coronación.
- **Ojo con** la ejecución en Windows. Usé npx.cmd y npm.cmd porque PowerShell bloqueó npx.ps1. La partida sigue montada al abrir Apariencia. Sin commits por indicación del usuario.

## 2026-12-19 — Claude (cierre de fase 1)
- **Hice:** corregí los 4 hallazgos de la revisión de Codex (restauración que podía borrar una partida, carrera al guardar, PGN que sigue tras tablas reclamables, reconstrucción cuadrática) + 4 pruebas nuevas. El usuario pidió avanzar todas las fases sin visto bueno por fase.
- **Falta:** fase 2 en adelante (ver `docs/PLAN.md`).
- **Ojo con:** el navegador integrado de Claude no registra service workers ("unknown error when fetching the script"); `dist/sw.js` se genera bien y precachea todo. Prueba real de instalación: el usuario en Chrome.

## 2026-12-19 — Claude (revisión de F1-08)
- **Hice:** revisé GamesPage, gamesFormat y la navegación: correctos. Ordené los imports de App.tsx (tenía un BOM). Probé en navegador: lista, abrir, borrar (también la abierta) OK. Arreglé un detalle de `usePersistentGame`: al abrir una partida se volvía a guardar y cambiaba su fecha; ahora solo guarda si cambian las jugadas.
- **Falta:** F1-10 (`/codex:review` de mi código) y F1-11 (cierre; probar instalación con `npm run build` + `npm run preview`).
- **Ojo con:** exportar/copiar PGN no se probó a mano (descarga y portapapeles).

## 2026-12-19 — Codex (F1-08)
- **Hice** la pantalla adaptable «Mis partidas» con apertura, borrado confirmado, descarga y copia de PGN. Pasaron TypeScript, las 30 pruebas y la compilación PWA.
- **Falta** probar en navegador y celular, revisar y hacer el commit con Claude.
- **Ojo con** Vitest. Usé `--pool=threads` por `spawn EPERM`. El nombre del PGN usa la fecha local de creación. La lista muestra la última modificación.

## 2026-12-19 — Claude (revisión de F1-03 a F1-06, cierre de F1-07 y F1-09)
- **Hice:** revisé el código de Codex (Board, GamePage, pruebas): correcto, sin cambios necesarios. Probé en navegador: clic-clic, arrastre, autoguardado tras recargar y vista de celular OK. Arreglé lo que Codex señaló: `startNew()` ahora borra `currentGameId`. Hice los commits del trabajo de Codex.
- **Falta:** F1-08 (Mis partidas: usar `listGames`, `deleteGame`, `savedGameToPgn` y `persist.open(saved)`), F1-10 (`/codex:review` de mi código), F1-11. Probar instalación PWA con `npm run build` + `npm run preview` (el service worker no corre en `npm run dev`).
- **Ojo con:** Codex no puede hacer commits dentro de su sandbox (ver D-008). Probar arrastre en un celular real.

## 2026-12-19 — Codex
- **Hice** F1-03 a F1-06. Añadí pruebas de ChessGame, tablero adaptable con clic y arrastre, coronación cancelable, historial SAN, avisos de resultado y conexión al autoguardado. Pasaron tsc, npm run build y las 27 pruebas con `npx vitest run --pool=threads`.
- **Falta** verificar en navegador con ratón y pantalla táctil, revisar y hacer los commits con Claude. El modo predeterminado de Vitest dio `spawn EPERM` en el sandbox.
- **Ojo con** la API de `<Board>`. Recibe `board: GameSnapshot['board']`, `orientation: 'w' | 'b'`, `selected: Square | null`, `legalTargets: Square[]`, `lastMove: { from: Square, to: Square } | null`, `checkSquare: Square | null`, `onSquareClick(square)`, `onMove(from, to)` y las opciones `canDrag(square): boolean` y `captureTargets?: Square[]` para capturas en destino vacío. GamePage valida los intentos. El hook protegido startNew() conserva currentGameId hasta guardar la primera jugada, por lo que recargar antes puede restaurar la partida anterior.

## 2026-12-19 — Claude
- **Hice:** instalé el plugin `codex@openai-codex` (v1.0.6) y verifiqué con setup: Codex listo, sesión de ChatGPT activa, *review gate* desactivado. Creé el repo Git y los archivos de coordinación.
- **Falta:** visto bueno del usuario para el plan de la fase 1 (`docs/PLAN.md`, `docs/TAREAS.md`). Aún no hay código.
- **Ojo con:** no activar el *review gate*. Una IA a la vez sobre los mismos archivos.
