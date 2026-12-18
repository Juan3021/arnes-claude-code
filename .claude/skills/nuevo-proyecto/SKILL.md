---
name: nuevo-proyecto
description: Crea un proyecto nuevo dentro del arnés con su ficha, git (main/develop) y archivos base. Úsala cuando el usuario quiera empezar una app, web, agente, automatización o cualquier proyecto nuevo.
---

# Nuevo proyecto

1. **Primero busca, después crea.** Lee `estado/INDICE.md`. Si otro proyecto ya tiene
   capacidades parecidas a las que se piden, dilo antes de seguir: "Esto ya lo hace X, ¿lo
   reutilizamos, lo ampliamos o empezamos de cero?".
2. **Define la idea** (fase 1 del desarrollo). Si la idea es vaga, haz como máximo 3 preguntas:
   para quién es, qué problema resuelve y cómo se sabe que funciona. Escríbelo en la ficha.
3. **Crea la carpeta** `proyectos/<slug>/` (minúsculas, con guiones) con:
   - `FICHA.md`, copiada de `proyectos/_plantilla/FICHA.md` y rellenada (`estado: idea` o
     `desarrollo`, `actualizado` con la fecha de hoy).
   - `.gitignore`, que incluya como mínimo `.env`, `.env.*`, `!.env.example` y `node_modules/`.
   - `.env.example`, con los nombres de las variables que hagan falta y valores de mentira.
   - `README.md`: cómo arrancarlo en local, en 5 líneas.
4. **Git con GitFlow:** `git init -b main`, primer commit y después `git checkout -b develop`.
   Los cambios se hacen en `feature/<nombre>` desde `develop`.
5. **Conexiones:** si se relaciona con otros proyectos, añádelo en `conecta_con` de los dos
   lados.
6. **Actualiza el índice:** `node motor/indexar.mjs`.
7. Resume lo creado y propón el primer paso de desarrollo.
