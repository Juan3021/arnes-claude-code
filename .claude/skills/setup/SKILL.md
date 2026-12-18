---
name: setup
description: Primer arranque del arnés. Úsala cuando el usuario escriba "setup", "instala el arnés", "empecemos" o quiera traer sus proyectos existentes al arnés.
---

# Setup del arnés

Objetivo: que en 10 minutos el usuario tenga sus proyectos dentro de `proyectos/`, cada uno
con su ficha, el índice generado, el mapa abierto y el guardián programado.

1. **Comprueba el entorno.** Ejecuta `node --version` (hace falta Node 22 o superior) y `git --version`.
   Si falta algo, explica cómo instalarlo y para.
2. **Pregunta dónde están sus proyectos actuales** (por ejemplo `~/Desktop`, `~/proyectos`).
   Lista las carpetas que encuentres allí y pregunta cuáles traer.
3. **Trae los proyectos.** Recomienda **enlazar** (no mueve ni copia nada, y no rompe despliegues,
   rutas de Docker, soluciones de Visual Studio ni OneDrive): `node motor/enlazar.mjs "<ruta>" [slug]`.
   Mover a `proyectos/<slug>` solo si el usuario lo prefiere y lo confirma. No muevas ni borres nada
   sin un sí explícito. Si un proyecto ya tiene `.git`, se conserva tal cual. Para quitar un enlace:
   `node motor/enlazar.mjs --quitar <slug>` (nunca `rm -r`, que borraría el original).
4. **Crea la ficha de cada proyecto** con la skill `ficha`: lee su README, package.json o
   requirements, y su estructura, y rellena la plantilla `proyectos/_plantilla/FICHA.md`.
   Lo que no puedas deducir (estado, cliente, URL de producción) pregúntalo todo junto,
   en una sola lista, no proyecto a proyecto.
5. **Conexiones.** Propón las relaciones `conecta_con` entre proyectos que veas (comparten
   datos, cliente, API o usuarios) y confirma con el usuario.
6. **Genera índice y mapa:** `node motor/indexar.mjs --abrir`.
7. **Primera revisión:** `node motor/guardian.mjs`. Resume lo urgente.
8. **Programa al guardián** (pide permiso, porque crea una tarea programada en su sistema):
   `node motor/programar.mjs 09:00`.
9. **Git del arnés (opcional):** propone `git init` en la raíz. El `.gitignore` ya excluye los
   proyectos, porque cada uno tiene su propio repositorio.

Termina con un resumen: cuántos proyectos hay, cuántas conexiones, qué es urgente y cómo usar
el arnés a partir de ahora: abrir siempre esta carpeta raíz con Claude Code.
