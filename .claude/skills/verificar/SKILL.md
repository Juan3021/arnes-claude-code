---
name: verificar
description: Cómo comprobar de verdad que algo funciona antes de decir que está listo. Úsala después de cambiar código, antes de un commit a main o de un despliegue, o cuando el hook de verificación lo pida.
---

# Verificar antes de decir "listo"

Elige la comprobación más fuerte posible para el tipo de cambio:

| Tipo de cambio | Comprobación mínima |
|---|---|
| Lógica o funciones | Ejecutar los tests (`npm test`, `pytest`…). Si no hay tests, escribe uno pequeño para lo que cambiaste. |
| TypeScript / build | `npx tsc --noEmit` y `npm run build` |
| Web o UI | Arrancar en local y abrir la página (navegador o captura). Comprobar la consola sin errores. |
| API o servidor | Arrancarlo y hacer una petición real con `curl` al endpoint cambiado. |
| Script o automatización | Ejecutarlo con datos de prueba y enseñar la salida. |
| Despliegue (staging o producción) | Pedir la URL pública con `curl -I` y comprobar que da 200 y la versión nueva. |

Reglas:
- Enseña la evidencia: la salida del comando, el código de estado o la captura.
- Si algo falla, no lo escondas: dilo y arréglalo, o explica el bloqueo.
- Si no puedes verificarlo (falta una clave o un servidor), di **exactamente** qué queda sin
  verificar y el comando para que lo haga el usuario. Nunca digas "debería funcionar" como
  si estuviera comprobado.
- Antes de pasar de `develop` a `main` (producción): tests en verde, build en verde y
  confirmación explícita del usuario.
