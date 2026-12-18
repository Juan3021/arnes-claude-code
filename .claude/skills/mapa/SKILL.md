---
name: mapa
description: Abre el mapa visual de todos los proyectos del arnés. Úsala cuando el usuario diga "abre el mapa", "enséñame mis proyectos" o "mapa".
---

# Mapa

1. Ejecuta `node motor/indexar.mjs --abrir`. Regenera el índice y abre `estado/mapa.html`
   en el navegador.
2. Explica en 2 o 3 líneas lo que se ve: los grupos (constelaciones), el color según el estado,
   el tamaño según el número de conexiones y el borde discontinuo para los proyectos sin ficha.
3. Si hay proyectos sin ficha o sin conexiones, ofrece completarlos con la skill `ficha`.
