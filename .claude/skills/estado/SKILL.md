---
name: estado
description: Revisión del estado de todos los proyectos con el guardián. Úsala cuando el usuario pregunte "¿cómo va todo?", "estado", "revisa mis proyectos" o al empezar el día.
---

# Estado del arnés

1. Ejecuta `node motor/guardian.mjs`.
2. Presenta el informe en este orden y sin relleno:
   - **Urgente** (secretos, proyectos en producción sin repositorio remoto): qué hacer ya.
   - **Decisiones**: solo lo que el usuario tiene que decidir (archivar, commit o descartar,
     extraer un módulo compartido). Una pregunta por línea.
   - **Mantenimiento**: no lo listes todo. Di cuántas cosas son y ofrece arreglarlas tú
     (crear fichas que faltan, corregir conexiones rotas, actualizar fichas viejas).
3. Si el usuario dice que sí, arregla el mantenimiento con la skill `ficha` y vuelve a pasar el
   guardián para confirmar que ha quedado en cero.
