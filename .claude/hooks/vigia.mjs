// Hook PreToolUse — el vigía.
// Frena a Claude ANTES de que un secreto acabe en el código o en GitHub:
//  - Write/Edit/MultiEdit: si el contenido nuevo tiene una clave, token o contraseña (salvo en .env).
//  - Bash: si el comando lleva un secreto, o si un `git commit`/`git push` incluiría secretos o un .env.
import path from 'node:path';
import { buscarSecretos, esArchivoDeSecretos, git, leerEntradaHook } from '../../motor/lib.mjs';

function denegar(motivo) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `🛡 Vigía del arnés: ${motivo}` },
  }));
  process.exit(0);
}

const describir = h => [...new Set(h.map(x => x.tipo))].join(', ');

function revisarGit(comando, cwd) {
  // Directorio donde se ejecuta git: respeta un "cd carpeta &&" o "git -C carpeta" al principio.
  let dir = cwd;
  const cd = comando.match(/^\s*cd\s+("([^"]+)"|'([^']+)'|(\S+))\s*(&&|;)/);
  if (cd) dir = path.resolve(cwd, cd[2] || cd[3] || cd[4]);
  const gc = comando.match(/\bgit\s+-C\s+("([^"]+)"|(\S+))/);
  if (gc) dir = path.resolve(cwd, gc[2] || gc[3]);

  const esCommit = /\bgit\b[^|;&]*\bcommit\b/.test(comando);
  const esPush = /\bgit\b[^|;&]*\bpush\b/.test(comando);
  const conTodo = /\bcommit\b[^|;&]*\s-(\w*a\w*)\b|--all\b/.test(comando);

  let archivos = '', diff = '';
  if (esCommit) {
    archivos = git(dir, ['diff', '--cached', '--name-only']) || '';
    diff = git(dir, ['diff', '--cached', '-U0']) || '';
    if (conTodo) { archivos += '\n' + (git(dir, ['diff', '--name-only']) || ''); diff += '\n' + (git(dir, ['diff', '-U0']) || ''); }
  } else if (esPush) {
    const base = git(dir, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']) ? '@{u}' : null;
    const rango = [`${base}..HEAD`];
    if (base) {
      archivos = git(dir, ['diff', '--name-only', ...rango]) || '';
      diff = git(dir, ['diff', '-U0', ...rango]) || '';
    } else {
      archivos = git(dir, ['ls-files']) || '';
      diff = git(dir, ['log', '-p', '-U0', '-n', '100', '--format=', 'HEAD']) || '';
    }
  } else return;

  const envs = archivos.split('\n').map(s => s.trim()).filter(f => f && esArchivoDeSecretos(f));
  if (envs.length) denegar(`el ${esCommit ? 'commit' : 'push'} incluiría ${envs.join(', ')}. Los .env nunca se suben: sácalo con \`git rm --cached ${envs[0]}\` y añádelo a .gitignore.`);

  const añadidas = diff.split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++')).join('\n');
  const h = buscarSecretos(añadidas);
  if (h.length) denegar(`el ${esCommit ? 'commit' : 'push'} incluiría un secreto (${describir(h)}). Muévelo a .env, usa una variable de entorno y, si ya estuvo en GitHub, rota la clave.`);
}

const entrada = await leerEntradaHook();
try {
  const t = entrada.tool_input || {};
  switch (entrada.tool_name) {
    case 'Write':
    case 'Edit':
    case 'MultiEdit': {
      if (esArchivoDeSecretos(t.file_path)) break; // .env es justo donde deben ir
      const texto = [t.content, t.new_string, ...(t.edits || []).map(e => e.new_string)].filter(Boolean).join('\n');
      const h = buscarSecretos(texto);
      if (h.length) {
        denegar(`ibas a escribir un secreto (${describir(h)}) en ${path.basename(t.file_path || 'un archivo')}. ` +
          'Ponlo en .env (que está en .gitignore), léelo con una variable de entorno y documenta el nombre en .env.example.');
      }
      break;
    }
    case 'Bash': {
      const cmd = t.command || '';
      const h = buscarSecretos(cmd);
      if (h.length && !/>\s*\S*\.env\b/.test(cmd)) denegar(`el comando lleva un secreto escrito (${describir(h)}). Usa una variable de entorno.`);
      // Volcar un .env en la conversación expone las claves (y quedan en el historial).
      const volcado = cmd.match(/\b(cat|type|more|less|head|tail|bat|Get-Content|gc)\b[^|;&]*?([^\s"'|;&]*\.(env|dev\.vars)(\.[\w-]+)?)(?=["'\s|;&]|$)/i);
      if (volcado && !/\.(example|sample|template|dist|m?[jt]sx?|py|json|md)$/i.test(volcado[2])) {
        denegar(`mostrar ${volcado[2]} sacaría tus claves a la conversación. Para saber qué variables hay, lista solo los nombres: \`grep -o '^[A-Z_]*=' ${volcado[2]}\`, o mira .env.example.`);
      }
      if (/\bgit\b/.test(cmd)) revisarGit(cmd, entrada.cwd || process.cwd());
      break;
    }
  }
} catch (e) {
  process.stderr.write(`vigía: error interno (${e.message}); no se ha bloqueado nada\n`);
}
process.exit(0);
