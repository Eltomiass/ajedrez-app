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

## D-011 (2026-12-19) — Stockfish 19 "lite single-threaded" (paquete npm `stockfish` 19.0.2, fijado)
- **Por qué:** ≈1,8 MB (el completo pesa ≈94 MB), un solo hilo → no necesita cabeceras COOP/COEP y corre en cualquier celular y hosting estático. Sigue siendo muchísimo más fuerte que cualquier humano.
- `scripts/copy-engine.mjs` lo copia a `public/engine/` antes de `dev`/`build` (no se versiona). La PWA lo guarda para usarlo sin internet.
- **Licencia:** Stockfish es GPL-3.0. Uso personal: sin problema. Si algún día se publica la app, el código de la app debe distribuirse también bajo GPL-3.0 (se incluye `COPYING-stockfish.txt`).
- En Node (pruebas) el motor responde de forma síncrona; por eso `Engine` registra la espera antes de enviar cada orden.

## D-012 (2026-12-19) — Clasificación de jugadas por probabilidad de ganar
- Se usa la fórmula de Lichess (centipeones → % de ganar). Pérdida = % antes (con la mejor) − % después.
- Umbrales: imprecisión ≥ 5, error ≥ 10, error grave ≥ 18 puntos. (Perder un peón en posición igualada ≈ 9; una pieza menor ≈ 25.)
- "Genial": la mejor jugada siendo un sacrificio correcto, o la única buena (la 2.ª opción era ≥ 15 puntos peor), en posiciones no decididas.
- Explicaciones: reglas en `src/teacher/explain.ts`, de la más grave a la más suave (mate permitido, mate no visto, horquilla sufrida, pieza colgada/descuidada/no salvada, táctica o horquilla no vista, captura gratis, coronación, rey descuidado, dama temprano, posicional).

## D-013 (2026-12-19) — Versiones de la base de datos (IndexedDB `ajedrez-app`)
- v1 partidas + ajustes · v2 juegos de piezas · v3 índice `by-sourceUrl` (no importar duplicados) · v4 análisis y ejercicios.
- Ejercicios con repaso espaciado (cajas de Leitner: 0, 1, 3, 7, 14, 30 días; si fallas vuelve en 10 min).
- Borrar una partida borra su análisis y sus ejercicios.

## D-014 (2026-12-19) — Rival automático para principiantes
- 8 niveles (~400 a 2500+). En niveles bajos: poca profundidad y elección al azar entre varias candidatas que no pierdan "demasiado", para que cometa descuidos humanos (Stockfish con "Skill Level" bajo sigue siendo muy fuerte para un principiante).

## D-015 (2026-12-19) — Navegación del visor
- La variante conserva el índice de la partida y usa un paso independiente para volver a la jugada revisada. Los saltos entre errores son circulares.
- El motor en vivo toma el umbral del diseño de escritorio (880 px) como valor inicial. La preferencia guardada tiene prioridad. La barra usa la evaluación de la partida si aún no hay resultado en vivo para esa posición.

## D-016 (2026-12-19) — Partidas locales y entrenamiento
- El tablero interactivo comparte los controles de selección, arrastre y coronación. Cada ejercicio usa una partida independiente y solo el acierto al primer intento sube de caja.
- newGameOptions conserva la elección de color al azar y currentGameMode guarda el color ya sorteado. Cada partida local conserva modo y nivel en sourceInfo, junto con userColor y timeClass en el registro, para recuperar sus propios ajustes al abrirla.
- Deshacer retira la respuesta de la máquina y la jugada del usuario. Si la máquina aún piensa, se cancela la búsqueda y se retira solo la jugada del usuario.

## D-017 (2026-12-19) — Logo y Sombrero de paja
- El logo recibe la acción de inicio por contexto para compartir la navegación al tablero entre las siete páginas. En Apariencia se conserva la partida montada.
- Sombrero de paja reutiliza las imágenes de Moderno salvo los reyes. Ambos comparten el dibujo y distinguen el bando por el pantalón, la base y el contorno.

## D-018 (2026-12-19) — Maia 3 como segundo motor (humano), sin quitar Stockfish
- **Qué:** `maia3-js` 0.2.0 (MIT, de un autor de la comunidad; sin scripts de instalación; código revisado) + `onnxruntime-web` 1.31.1 (MIT, de Microsoft), versiones fijadas. Modelo Maia 3 de 5M parámetros (≈22 MB, incluido en el paquete).
- **Por qué:** Stockfish dice la jugada perfecta; Maia predice qué jugaría una persona de cierto Elo. Sirve para un rival que se equivoca como humano y para que el profesor diga "el 60 % de tu nivel también lo habría jugado". Medido en el navegador: carga ≈1,5 s, ≈40 ms por posición. El usuario elige motor (Stockfish o Maia).
- **Cómo:** `scripts/copy-engine.mjs` copia el modelo a `public/engine/maia/` y el `.wasm` de ONNX Runtime (versión solo-WebAssembly, alias en `vite.config.ts`) a `public/engine/ort/`. Se cargan de forma diferida: NO se descargan al instalar la PWA, solo la primera vez que se usa Maia; luego quedan en caché (funciona sin internet). Se quita del build la copia duplicada del `.wasm` que genera Vite.
- **Licencia:** los pesos de Maia 3 son **AGPL-3.0** (según sus autores, CSSLab). Uso personal: sin problema. Si algún día se publica la app, el código tendría que publicarse bajo AGPL-3.0 (además de la GPL-3.0 de Stockfish).

## D-019 (2026-12-19) — Preferencias de Maia
El rival se guarda en cada partida. Si falla Maia, cambiar a Stockfish conserva el historial y el reloj sin alterar las preferencias de la siguiente partida. El visor guarda el motor por separado y propone el Elo disponible más cercano. El profesor usa el Elo original cuando se conoce y prioriza comentar la jugada realizada si también era difícil encontrar la mejor.

## D-020 (2026-12-19) — App de iPhone (IPA sin firmar) con Capacitor y GitHub Actions
Capacitor 9.2 (MIT) envuelve la carpeta dist/ en una app nativa de iOS sin reescribir nada. Como el IPA solo se compila en una Mac con Xcode, el flujo .github/workflows/ios.yml lo genera en una Mac de GitHub (gratis en repositorios públicos; en privados consume minutos). El IPA va **sin firmar** porque el usuario lo firma con Signulous, así que no hacen falta certificados de Apple. La carpeta ios/ no se guarda en Git: se crea en cada ejecución (en Windows, cap add falla al crear enlaces simbólicos). Dentro de la app nativa no se registra el service worker (los archivos ya van dentro de la app) y crypto.randomUUID tiene respaldo (src/util/id.ts) porque no existe fuera de contextos seguros. Íconos: resources/king.svg → scripts/render-icons.mjs (Edge sin ventana).

## D-021 (2026-12-20) — Navegación y niveles en móvil
Usamos «Entrenar errores» para mantener los cuatro botones en dos columnas iguales. Las fichas van en una columna para conservar la legibilidad del rango y el Elo. Los controles de radio nativos permiten seleccionar con teclado o tocando cualquier parte de la ficha.

## D-022 (2026-12-20) — A ciegas y escuela
La sesión a ciegas permanece en memoria al volver a la partida normal. Al salir se interrumpen micrófono y lectura. El tablero normal utiliza su pausa de reloj al desmontarse. El quinto botón ocupa la fila completa. La escuela conserva el mejor puntaje por nivel y, en empate, el menor tiempo para que practicar no vuelva a bloquear niveles.

Vitest usa hilos por defecto porque el sandbox de Windows impide iniciar procesos de prueba separados con spawn EPERM.

## D-022 · Modo A ciegas: voz nativa y profesor con Apple Intelligence (Claude, 2026-12-20)
- Dependencias nuevas: `@capacitor-community/speech-recognition` y `@capacitor-community/text-to-speech` (MIT) para dictar y leer en voz alta en el iPhone; `@capgo/capacitor-llm` (MPL-2.0) para usar Apple Intelligence sin internet (iOS 26+, iPhone compatible).
- Regla de oro: chess.js y Stockfish deciden qué es verdad; la IA solo redacta. `isGrounded` descarta respuestas que mencionan casillas que no están en los hechos o usan notación inglesa, y entonces se usa la frase preparada.
- Cada pregunta a la IA abre un chat nuevo (memoria de ≈4.000 tokens) y se hace una a la vez.
- Los permisos de micrófono y dictado se agregan al Info.plist en GitHub Actions (el proyecto iOS se genera allí).

## D-023 · Resultados e idioma de A ciegas (Codex, 2026-12-20)
- `ResultBoard` usa el estado de la partida o el ganador explícito por tiempo o abandono. El color del usuario determina el resultado y la posición de los relojes contra la máquina aunque cambie la orientación.
- La frase se elige al montar el aviso. El resumen final del profesor se reserva para la voz para evitar duplicar el resultado en el chat.
- El idioma se guarda aparte del progreso de la escuela. La sesión usa español por defecto y comparte el filtrado de jugadas legales y la validación del profesor en ambos idiomas.

## D-024 · Asistencia, posiciones del visor y recompensa (Codex, 2026-12-20)
- El aviso y el radar comparten `hangingPieces`. El visor muestra las amenazas contra el bando al turno y sustituye temporalmente las flechas del motor para evitar superposiciones.
- La partida no mantiene una evaluación en vivo. El rival comenta al cruzar una diferencia de cuatro puntos de material. Las preferencias se mezclan con los valores de Apariencia existentes.
- Desde el visor se guarda una copia independiente, incluso sin jugadas, en una transacción con los ajustes de partida activa. Así se conserva el FEN al salir antes de mover y al cancelar el diálogo sigue intacta la partida anterior.
- El cartel vive en Mis errores para conservar la rejilla del inicio. El Elo se recalcula por fecha de creación desde 800 con K=32, conservando decimales entre partidas. La cifra visible redondeada se multiplica por un millón de berries.

## D-025 — Datos de Lichess: aperturas y problemas (2026-12-20)
- **Aperturas:** `src/data/openings.json` sale de `lichess-org/chess-openings` (CC0, dominio público): 3.865 aperturas indexadas por posición (FEN sin contadores), así se reconocen aunque se llegue por otro orden de jugadas. Nombres en inglés tal como vienen (traducirlos a medias quedaba raro). Se carga aparte (~63 KB comprimido) solo cuando hay jugadas.
- **Problemas:** `src/data/puzzles.json` sale de la base de problemas de Lichess (`database.lichess.org`, CC0): 3.014 problemas de 400 a 2600 de rating, ~136 por cada tramo de 100, solo los populares (popularidad ≥ 85, ≥ 500 partidas jugadas, desviación ≤ 90, ≤ 8 jugadas). Se leyó el archivo en streaming y se cortó la descarga al tener suficientes; no se guardó el original. Todos se validaron con chess.js.
- Los scripts que generan los datos no están en el repositorio (eran de un solo uso); se pueden regenerar con los mismos filtros.
