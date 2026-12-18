# Arnés para Claude Code

[![Pruebas](https://github.com/Juan3021/arnes-claude-code/actions/workflows/pruebas.yml/badge.svg)](https://github.com/Juan3021/arnes-claude-code/actions/workflows/pruebas.yml)

Una carpeta madre para **todos** tus proyectos. Hace que Claude Code trabaje con el contexto de
todo tu negocio y no con cada proyecto aislado. Además, te protege de los errores caros.

![Mapa del arnés con proyectos de ejemplo](docs/mapa.png)

*Mapa generado por el arnés (datos de ejemplo).*

## Qué hace

| Pieza | Qué hace | Cuándo actúa |
|---|---|---|
| **Índice** | Cada sesión empieza sabiendo qué proyectos tienes, qué hace cada uno y qué sabe hacer (`capacidades`). Si pides algo que ya existe, Claude te lo dice en vez de construirlo otra vez. | Al empezar cada sesión |
| **Vigía** | Bloquea claves, tokens y contraseñas antes de que se escriban en el código, y cualquier `git commit` o `git push` que lleve un secreto o un `.env`. | Antes de cada escritura o comando |
| **Verificación** | Si Claude cambia código y no ejecuta nada para comprobarlo, no le deja terminar sin verificar o sin decir qué falta. "Listo" significa comprobado. | Al final de cada respuesta |
| **Bitácora** | Apunta qué se pidió y qué archivos se tocaron. La siguiente sesión sabe por dónde ibas. | Al cerrar cada sesión |
| **Sesiones paralelas** | Avisa si abres dos sesiones de Claude sobre lo mismo, para que no se pisen. | Al empezar cada sesión |
| **Guardián** | Revisión diaria: secretos, `.env` sin ignorar, cambios sin commit, fichas viejas o que faltan, conexiones rotas, proyectos abandonados, trabajo duplicado. Solo te pregunta lo que tienes que decidir tú. | Cada mañana (programado) |
| **Mapa** | Mapa visual interactivo de todos los proyectos por grupos, estados y conexiones. Funciona sin internet. | Cuando lo pidas |
| **Ahorro de tokens** | Frena lecturas enteras de archivos enormes, lockfiles y `node_modules`; acota el contexto de inicio aunque tengas 100 proyectos; subagente `explorador` con modelo barato; barra de estado con contexto y coste. | Antes de cada lectura y siempre |
| **Permisos** | Claude no puede leer `.env`, `secrets/` ni claves privadas, ni volcarlas con `cat`. | Siempre |

Todo es Node.js puro, sin dependencias ni servicios externos. Funciona en Windows, macOS y Linux.

## Requisitos

- [Claude Code](https://code.claude.com) (terminal, VS Code o la app de escritorio)
- Node.js 22 o superior y Git

## Instalación (2 minutos)

1. Descarga el kit: botón **Code → Download ZIP** en GitHub (y descomprímelo), o
   ```bash
   git clone https://github.com/Juan3021/arnes-claude-code.git mi-arnes
   ```
2. Comprueba que todo funciona en tu equipo: `npm test` (o `node motor/probar.mjs`).
3. Abre **esa carpeta raíz** con Claude Code (en VS Code: Archivo → Abrir carpeta).
4. Escribe: `setup`

Claude te ayudará a traer tus proyectos, creará la ficha de cada uno, generará el mapa y
programará al guardián.

> Abre siempre la carpeta raíz. Los hooks del arnés solo se activan cuando Claude Code se abre
> aquí. Dentro de la sesión puedes trabajar en cualquier proyecto: "en el CRM, añade…".

## Uso diario

| Le dices a Claude | Qué pasa |
|---|---|
| `nuevo proyecto: un agente de WhatsApp para la clínica` | Busca si ya tienes algo parecido, crea la carpeta, la ficha, git y los archivos base |
| `¿cómo va todo?` | Pasa el guardián y te resume lo urgente y lo que tienes que decidir |
| `abre el mapa` | Abre el mapa visual |
| `actualiza la ficha del CRM` | Lee el código y corrige la ficha |
| `enlaza mi proyecto de C:\...\mi-web` | Lo conecta al arnés sin moverlo (ficha en `fichas/`) |

Comandos sin Claude:

```bash
node motor/indexar.mjs --abrir     # índice + mapa
node motor/guardian.mjs            # revisión completa
node motor/medir.mjs               # cuántos tokens fijos cuesta el arnés por sesión
node motor/enlazar.mjs "<ruta>"    # enlazar un proyecto sin moverlo
node motor/programar.mjs 09:00     # guardián cada día a las 9:00
node motor/programar.mjs --quitar  # quitar la tarea programada
```

## Estructura

```
arnes/
├── CLAUDE.md                 reglas que Claude sigue en todo el arnés
├── .claude/
│   ├── settings.json         hooks, permisos y barra de estado
│   ├── hooks/                inicio-sesion · vigia · ahorro · verificacion · fin-sesion
│   ├── agents/explorador.md  subagente de búsqueda con modelo barato
│   ├── statusline.mjs        barra de estado: contexto, coste y consejo
│   └── skills/               setup · nuevo-proyecto · ficha · estado · mapa · verificar
├── motor/                    lib · indexar · mapa · guardian · enlazar · medir · programar · probar
├── fichas/                   fichas de los proyectos enlazados (no se escribe en ellos)
├── proyectos/
│   ├── _plantilla/FICHA.md
│   └── <tus-proyectos>/      cada uno con su FICHA.md y su propio git
└── estado/                   (se genera) INDICE.md · mapa.html · bitacora/ · informes/
```

## La ficha (el corazón del arnés)

Cada proyecto tiene una `FICHA.md` corta. El campo más importante es `capacidades`: lo que ese
proyecto sabe hacer y otro podría reutilizar. Con él, Claude puede decirte "eso ya lo tienes en
el proyecto X". Claude escribe y mantiene las fichas; tú solo confirmas lo que no puede deducir.

## Verlo en Obsidian (opcional)

Todo el arnés es Markdown, así que puedes abrirlo como bóveda de [Obsidian](https://obsidian.md):

1. Abre Obsidian → *Abrir carpeta como bóveda* → elige la carpeta del arnés.
2. En *Ajustes → Archivos y enlaces → Archivos excluidos*, añade `proyectos/` (si no, Obsidian indexa
   el código de todos tus proyectos).
3. Abre la vista de grafo. Las fichas de `fichas/` llevan enlaces `[[slug]]` generados desde
   `conecta_con`, así que el grafo muestra cómo se conectan tus proyectos, y las etiquetas
   `#grupo` y `#estado` sirven para filtrarlo.

Obsidian es tu ventana para leer y editar la memoria. Claude la recibe igualmente por los hooks.

## Ahorro de tokens

El arnés está pensado para gastar poco:

- **Contexto fijo pequeño:** `node motor/medir.mjs` te dice cuánto cuesta por sesión (algo más de 1.000
  tokens con el kit). El índice que se inyecta al empezar está acotado: con 120 proyectos ocupa unos
  1.700 tokens en lugar de unos 11.000, y conserva el detalle del proyecto en el que estás.
- **Lecturas caras frenadas:** el hook `ahorro` bloquea leer enteros archivos de más de 60 KB,
  lockfiles y carpetas como `node_modules` o `dist`, y le dice a Claude cómo hacerlo barato (Grep y
  lectura por partes). Siempre puede leerlos por partes.
- **Búsquedas fuera de tu conversación:** el subagente `explorador` (modelo Haiku) busca en todos tus
  proyectos y devuelve solo el resumen.
- **Barra de estado** (en la terminal): contexto usado, coste estimado y aviso de `/compact` o `/clear`.
- **Compactación guiada:** el `CLAUDE.md` dice qué conservar al resumir una conversación larga.

Guía completa, con los hábitos que más ahorran: [docs/ahorro-de-tokens.md](docs/ahorro-de-tokens.md).

## Personalizar

- **Patrones de secretos:** `PATRONES` en `motor/lib.mjs`.
- **Días para considerar un proyecto abandonado:** `DIAS_INACTIVO` en `motor/guardian.mjs`.
- **Desactivar una pieza:** quita su entrada de `.claude/settings.json`.
- **Saltarte la verificación en un caso concreto:** díselo a Claude ("no hace falta verificar
  esto"). El hook solo insiste una vez por respuesta.

## Pruebas

`npm test` crea una copia temporal del kit con proyectos de ejemplo y comprueba cada pieza,
enviando a los hooks la misma entrada que les envía Claude Code: 24 pruebas, sin tocar tus
proyectos. Ejecútalo después de modificar cualquier script.

## Seguridad

- No uses el modo "bypass permissions". El arnés está pensado para trabajar con permisos normales.
- El vigía es una red de seguridad, no una garantía: detecta los formatos de clave más comunes
  y las asignaciones del tipo `password = "..."`. Si una clave llega a GitHub, **rótala**
  aunque luego borres el commit.

## Licencia

[MIT](LICENSE): úsalo, modifícalo e inclúyelo en tus servicios. Solo mantén el aviso de copyright.
