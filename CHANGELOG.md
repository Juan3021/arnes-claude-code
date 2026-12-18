# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones con
[SemVer](https://semver.org/lang/es/).

## [1.3.0] - 2026-12-18

### Añadido
- Hook `ahorro`: frena leer enteros archivos de más de 60 KB, lockfiles y carpetas de terceros o de
  build, y propone Grep y lectura por partes.
- Subagente `explorador` (Haiku, solo lectura) para búsquedas amplias fuera de la conversación principal.
- Barra de estado con contexto usado, coste estimado, límite de 5 horas y consejo de `/compact` o `/clear`.
- Permisos que impiden leer `.env`, `secrets/` y claves privadas; el vigía bloquea volcarlos con `cat`.
- `motor/medir.mjs`: mide el contexto fijo por sesión y da consejos.
- CI en GitHub Actions: Windows, macOS y Linux con Node 22 y 24.
- Guía `docs/ahorro-de-tokens.md`.

### Cambiado
- El contexto de inicio tiene presupuesto: con muchos proyectos se resume y conserva el detalle del
  proyecto actual. Las sesiones sin cambios ya no se inyectan.
- `CLAUDE.md` un 35 % más corto, con reglas de ahorro e instrucciones de compactación.
- Node 22 o superior.

## [1.2.0] - 2026-12-18
### Añadido
- Bloque de enlaces `[[slug]]` en las fichas para ver el arnés en Obsidian.

## [1.1.0] - 2026-12-18
### Añadido
- Proyectos enlazados sin moverlos (`motor/enlazar.mjs`), con la ficha en `fichas/`.
- El guardián avisa de archivos con nombre de credencial que git no ignora.
### Cambiado
- Las lecturas de git no escriben nada en tus proyectos (`--no-optional-locks`).

## [1.0.0] - 2026-12-18
- Primera versión: índice, vigía, verificación, bitácora, sesiones paralelas, guardián y mapa.
