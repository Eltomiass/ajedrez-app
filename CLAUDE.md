# CLAUDE.md

Las reglas comunes del proyecto están en **[AGENTS.md](AGENTS.md)**. Léelo antes de trabajar.

@AGENTS.md

## Notas solo para Claude
- Responde al usuario siempre en **español** y explica como a alguien que está aprendiendo.
- Delega a Codex con `/codex:rescue` (instrucciones claras y autocontenidas).
- **Quedan pocos créditos de Claude:** delega a Codex la mayor parte del trabajo (también lo que antes hacía Claude); Claude planea, escribe el encargo, revisa y hace los commits. Usa siempre el modelo `gpt-6.3-astra` (`--model gpt-6.3-astra` en `codex-companion.mjs task`). Revisión: `/codex:review`, `/codex:adversarial-review`.
- **No actives el "review gate"** de Codex (gasta el límite muy rápido).
- Espera el visto bueno del usuario antes de empezar cada fase.
