---
name: ficha
description: Crea o actualiza la FICHA.md de un proyecto leyendo su código. Úsala cuando un proyecto no tenga ficha, cuando el guardián diga que está desactualizada o cuando cambie algo relevante (estado, URL, despliegue, capacidades).
---

# Ficha de proyecto

La ficha es lo que el resto del arnés sabe de un proyecto: tiene que ser **corta y verdadera**.

0. **Dónde va:** si el proyecto es un enlace (`proyectos/<slug>` apunta a otra carpeta; míralo en
   `estado/indice.json`, campo `enlazado`), la ficha va en `fichas/<slug>.md`. Si no, en
   `proyectos/<slug>/FICHA.md`. Nunca escribas archivos del arnés dentro de un proyecto enlazado.
1. Lee la ficha actual (si existe), el README, el package.json o el requirements, los
   puntos de entrada y la configuración de despliegue (Dockerfile, vercel.json, workflows).
   Mira el `git log --oneline -10`.
2. Rellena o corrige el frontmatter según `proyectos/_plantilla/FICHA.md`:
   - `hace`: una frase, para quién y para qué. Sin palabras de marketing.
   - `capacidades`: lo que este proyecto **sabe hacer y otro podría reutilizar**, en 2 a 5
     palabras cada una ("enviar emails", "login con Google", "dashboard de ventas",
     "generar factura pdf"). Esto es lo que evita construir dos veces lo mismo.
   - `estado`: idea | desarrollo | staging | produccion | pausado | archivado.
   - `donde_corre`, `url` y `repo`: solo lo que hayas comprobado o te confirme el usuario.
   - `conecta_con`: slugs de otros proyectos de `proyectos/`.
   - `actualizado`: la fecha de hoy.
3. En "Notas": cómo se arranca, cómo se despliega, qué variables de entorno usa (solo los
   nombres) y los pendientes.
4. No inventes. Si algo no se puede deducir, déjalo vacío y pregúntalo al final.
5. Ejecuta `node motor/indexar.mjs`. En las fichas de `fichas/` añade (o actualiza) un bloque
   `arnes:conexiones` con enlaces `[[slug]]` para Obsidian, generado desde `conecta_con`: no lo edites a mano.
