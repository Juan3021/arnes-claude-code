# Ahorrar tokens con Claude Code

Guía práctica, ordenada de más a menos impacto. Se basa en la documentación oficial de Claude Code
(code.claude.com/docs: *costs*, *how Claude Code works*, *sub-agents*, *statusline*), consultada en
diciembre de 2026. Las cifras de este kit son mediciones reales con `node motor/medir.mjs`.

## Primero, entiende dónde se van los tokens

En cada mensaje, Claude vuelve a procesar **todo** lo que hay en la conversación: instrucciones,
archivos leídos, salidas de comandos y respuestas anteriores. La caché de prompts abarata lo que se
repite, pero no lo hace gratis, y el contexto lleno empeora las respuestas. Por eso lo que más
cuesta casi nunca es el `CLAUDE.md`: son los **archivos grandes leídos enteros** y las **sesiones
largas** que arrastran todo lo anterior.

Mídelo, no lo adivines:

| Comando | Qué te dice |
|---|---|
| `/context` | Qué ocupa tu contexto ahora mismo (instrucciones, herramientas, mensajes) |
| `/usage` | Cuánto llevas gastado |
| `node motor/medir.mjs` | Cuánto cuesta el arnés antes de escribir nada |
| Barra de estado del arnés | Contexto usado, coste y aviso de compactar, siempre a la vista (en la terminal) |

## 1. Hábitos (lo que más ahorra, y es gratis)

1. **`/clear` al cambiar de tarea.** El contexto viejo se paga en cada mensaje nuevo. Antes,
   `/rename` para poder volver con `/resume`.
2. **`/compact` con foco cuando la barra pase del 60 %:** `/compact conserva los cambios del login
   y los errores de los tests`. El `CLAUDE.md` del arnés ya le dice qué conservar.
3. **Pide cosas concretas.** "Arregla el error de `login.ts:42`" cuesta una fracción de "mira por
   qué falla el login". Si sabes el archivo, nómbralo.
4. **Planifica lo grande** (modo plan) antes de que Claude empiece a leer y escribir a ciegas.
5. **No pegues logs enteros.** Pega el error y 10 líneas de contexto.

## 2. Elige el modelo según la tarea

| Tarea | Modelo |
|---|---|
| Lo normal: código, webs, arreglos, guiones | **Sonnet** |
| Arquitectura difícil, bugs que nadie entiende, decisiones de diseño | Opus o Fable, solo para eso |
| Búsquedas, resúmenes, clasificar | **Haiku** (el subagente `explorador` ya lo usa) |

Cambia con `/model` en mitad de la sesión. Baja también el **esfuerzo** (`/effort`) en tareas
mecánicas: menos razonamiento = menos tokens de salida.

## 3. Lo que el arnés ya hace por ti

- **Contexto fijo pequeño** (algo más de 1.000 tokens): `CLAUDE.md` corto; las guías largas van en
  skills, que solo se cargan al usarlas.
- **Inicio con presupuesto:** con 120 proyectos el índice inyectado ocupa unos 1.700 tokens en lugar
  de unos 11.000, y conserva el detalle del proyecto actual y sus conexiones.
- **Hook `ahorro`:** frena leer enteros archivos de más de 60 KB, lockfiles y `node_modules`/`dist`,
  y le explica a Claude cómo hacerlo barato. Una lectura frenada puede ahorrar decenas de miles de tokens.
- **Subagente `explorador`:** las búsquedas amplias se hacen en una ventana aparte con Haiku, y a tu
  conversación solo vuelve el resumen.
- **Permisos:** Claude no lee `.env` ni `secrets/` (seguridad, y de paso menos ruido).

## 4. Configuración que vale la pena revisar

- **Servidores MCP:** sus herramientas se cargan bajo demanda, pero cada servidor añade algo.
  Desactiva con `/mcp` los que no uses. Si existe una CLI (`gh`, `aws`), es más barata que su MCP.
- **Tu `~/.claude/CLAUDE.md` global** se paga en *todas* tus sesiones, en cualquier carpeta.
  Mantenlo en pocas líneas y pasa tablas y procedimientos a skills de usuario (`~/.claude/skills/`).
- **Skills que solo invocas tú:** `disable-model-invocation: true` en su frontmatter saca hasta su
  descripción del contexto.
- **Hooks que preprocesan:** si Claude tiene que revisar logs enormes, mejor un script que filtre
  `ERROR` y le pase solo esas líneas.

## 5. Lo que NO recomiendo

- Recortar el `CLAUDE.md` hasta dejarlo sin reglas: ahorra poco y Claude trabaja peor.
- Desactivar la verificación para "ahorrar": un "listo" falso cuesta mucho más en arreglos.
- Bajar a ciegas los límites de salida o de razonamiento por variables de entorno: mejor elegir
  modelo y esfuerzo por tarea.

## Resumen en una línea

**Sesiones cortas y enfocadas, Sonnet por defecto, búsquedas en subagentes y nunca leer entero lo
que se puede buscar.**
