# Arnés: la carpeta madre de todos los proyectos

Trabajas con el contexto de TODO el negocio. Al empezar cada sesión, el arnés te pasa el índice de
proyectos, las últimas sesiones y lo urgente: úsalo antes de abrir archivos.

- `proyectos/<slug>/`: un proyecto por carpeta. Algunos son **enlaces** a carpetas externas: nunca
  los borres con `rm -r` (borrarías el original); su ficha va en `fichas/<slug>.md`.
- `estado/`: índice, bitácora, informes y mapa. Lo genera el arnés: no lo edites a mano.
- `motor/`: scripts (`indexar`, `guardian`, `enlazar`, `medir`). Skills: `setup`, `nuevo-proyecto`,
  `ficha`, `estado`, `mapa`, `verificar`.

## Reglas

1. **Antes de crear, busca** en las `capacidades` del índice. Si ya existe, propón reutilizarlo.
2. **Un proyecto = carpeta o enlace + ficha.** Crea proyectos con `nuevo-proyecto`. Si cambia algo
   relevante (estado, URL, capacidad, conexión), actualiza la ficha con la skill `ficha`.
3. **Listo significa verificado** (tests, build, abrirlo). Si no puedes, di qué falta. Skill `verificar`.
4. **Secretos solo en `.env`** (en `.gitignore`); en el código, variables de entorno. El vigía bloquea
   lo que se escape.
5. **Git:** `main` = producción, `develop` = desarrollo, `feature/<nombre>` por cambio. Nada a `main`
   ni a producción sin confirmación.
6. **Cruza contexto:** si un cambio afecta a otro proyecto, avísalo.
7. **Respeta los permisos:** sin modo bypass; confirma antes de borrar, desplegar o tocar datos de clientes.

## Ahorro de contexto

- Busca con Grep/Glob antes de leer; lee archivos grandes por partes (`offset`/`limit`). No releas
  lo que ya está en la conversación.
- Para búsquedas amplias en varios proyectos, delega en el subagente `explorador` (modelo barato,
  devuelve solo el resumen). Espera su resultado antes de responder.
- Respuestas cortas y al grano; no repitas código que no cambia.

## Instrucciones de compactación

Al resumir la conversación conserva: el objetivo y los criterios de "hecho", el proyecto en el que
se trabaja, las rutas de archivos leídos o cambiados, los resultados de pruebas y errores, y las
decisiones tomadas con su motivo. Descarta salidas largas de comandos ya resueltas.
