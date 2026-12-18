# Arnés — tu universo de proyectos

Esta carpeta es un **arnés**: la carpeta madre de todos los proyectos. Trabajas con
contexto de TODO el negocio, no de un proyecto aislado.

## Cómo está organizado

- `proyectos/<slug>/` — cada proyecto en su carpeta, con su `FICHA.md` (qué es, en qué estado
  está, dónde corre, qué sabe hacer y con qué se conecta). Plantilla: `proyectos/_plantilla/FICHA.md`.
- Proyectos **enlazados**: algunas carpetas de `proyectos/` son enlaces a proyectos que viven en
  otro sitio (no se movieron). Su ficha está en `fichas/<slug>.md`, **nunca** dentro del proyecto.
  Enlazar: `node motor/enlazar.mjs "<ruta>" [slug]`. Quitar: `node motor/enlazar.mjs --quitar <slug>`
  (solo quita el enlace). No borres nunca una carpeta enlazada con rm -r: borrarías el original.
- Las fichas de `fichas/` llevan un bloque `arnes:conexiones` con enlaces `[[slug]]` (para Obsidian).
  Lo regenera el índice a partir de `conecta_con`: no lo edites a mano.
- `estado/INDICE.md` — índice de todos los proyectos, generado solo. **No lo edites a mano.**
- `estado/bitacora/` — qué se hizo en cada sesión (lo escribe el arnés al cerrar la sesión).
- `estado/informes/` — informes del guardián.
- `estado/mapa.html` — mapa visual de todos los proyectos.
- `motor/` — los scripts del arnés (índice, guardián, mapa, programación).

Al empezar cada sesión, el arnés te pasa el índice actualizado, lo último de la bitácora
y si hay otra sesión abierta en el mismo proyecto. Úsalo.

## Reglas

1. **Antes de crear, busca.** Antes de construir algo nuevo (un dashboard, un envío de emails,
   un login, un scraper…), revisa en el índice las `capacidades` de los otros proyectos. Si algo
   ya existe, dilo y propón reutilizarlo o extraerlo como módulo compartido antes de
   duplicarlo.
2. **Un proyecto = una carpeta (o enlace) en `proyectos/` con su ficha.** Para crear uno usa la skill
   `nuevo-proyecto`. Si cambias algo relevante (estado, URL, dónde corre, una capacidad nueva,
   una conexión con otro proyecto), actualiza su ficha (`FICHA.md` dentro del proyecto, o `fichas/<slug>.md` si es enlazado) y la fecha `actualizado`.
3. **Listo significa verificado.** No digas "funciona", "listo" ni "desplegado" sin haberlo
   comprobado: tests, build, ejecutarlo o pedir la URL y ver que responde. Si no puedes
   comprobarlo, di exactamente qué falta comprobar. Guía: skill `verificar`.
4. **Los secretos nunca van en el código.** Claves, tokens y contraseñas van en `.env`, que
   está en `.gitignore`. En el código, `process.env.X` / `os.environ["X"]`. Documenta las
   variables en `.env.example` con valores de mentira. El vigía bloquea lo que se te escape.
5. **Git como los profesionales.** `main` = producción y `develop` = desarrollo, con una rama
   `feature/<nombre>` por cambio. Nada va a `main` ni a producción sin que el usuario lo
   confirme.
6. **Cruza contexto.** Si lo que se pide en un proyecto afecta a otro (por ejemplo, cambiar un
   precio en la web afecta a finanzas), avísalo.
7. **Respeta los permisos.** No pidas modo bypass. Pide confirmación antes de borrar algo,
   desplegar o tocar datos de clientes.

## Comandos útiles

- `node motor/indexar.mjs` — regenera el índice y el mapa.
- `node motor/guardian.mjs` — revisión completa y escribe un informe.
- Skills: `setup`, `nuevo-proyecto`, `ficha`, `estado`, `mapa`, `verificar`.
