// Hook Stop — "listo significa verificado".
// Si en este turno Claude cambió código y no ejecutó NADA para comprobarlo (tests, build,
// ejecutar, curl, abrir en el navegador…), le pide una vez que lo verifique o que diga
// claramente qué falta por verificar. Nunca bloquea dos veces seguidas.
import { bloques, esMensajeDeUsuario, leerEntradaHook, leerTranscript } from '../../motor/lib.mjs';

const CODIGO = /\.(m?[jt]sx?|cjs|py|go|rs|php|rb|java|kt|cs|swift|vue|svelte|astro|html|css|scss|sql|sh|ps1)$/i;
const VERIFICA = /\b(test|tests|spec|build|lint|tsc|typecheck|check|pytest|vitest|jest|mocha|playwright|cypress|curl|wget|Invoke-WebRequest|Invoke-RestMethod|npm\s+(run|start|t)|pnpm|yarn|bun|npx|node|python3?|py|deno|go\s+(run|test|build|vet)|cargo|dotnet|php|ruby|make|docker|uvicorn|flask|next|vite)\b/i;
const HERRAMIENTA_VERIFICA = /(playwright|browser|preview|chrome|devtools)/i;

const entrada = await leerEntradaHook();
try {
  if (entrada.stop_hook_active) process.exit(0);
  const t = leerTranscript(entrada.transcript_path);
  let inicio = -1;
  for (let i = t.length - 1; i >= 0; i--) if (esMensajeDeUsuario(t[i])) { inicio = i; break; }

  const turno = t.slice(inicio + 1);
  // Herramientas que fallaron o se bloquearon (vigía, permisos): no cuentan como cambios hechos.
  const fallidas = new Set();
  for (const e of turno) {
    if (e.type !== 'user') continue;
    for (const b of bloques(e)) if (b.type === 'tool_result' && b.is_error) fallidas.add(b.tool_use_id);
  }

  const editados = new Set();
  let verifico = false;
  for (const e of turno) {
    if (e.type !== 'assistant') continue;
    for (const b of bloques(e)) {
      if (b.type !== 'tool_use' || fallidas.has(b.id)) continue;
      const inp = b.input || {};
      if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(b.name)) {
        const f = inp.file_path || inp.notebook_path || '';
        if (CODIGO.test(f)) editados.add(f.split(/[\\/]/).pop());
      } else if ((b.name === 'Bash' || b.name === 'PowerShell') && VERIFICA.test(inp.command || '')) {
        verifico = true;
      } else if (HERRAMIENTA_VERIFICA.test(b.name || '')) {
        verifico = true;
      }
    }
  }

  if (editados.size && !verifico) {
    process.stdout.write(JSON.stringify({
      decision: 'block',
      reason: `Arnés · verificación: en este turno has cambiado código (${[...editados].slice(0, 5).join(', ')}) ` +
        'pero no has ejecutado nada para comprobar que funciona. Antes de terminar, verifícalo (tests, build, ' +
        'ejecutarlo o abrirlo) siguiendo la skill "verificar". Si no se puede verificar desde aquí, dile al usuario ' +
        'exactamente qué queda por comprobar y cómo, sin decir que está listo.',
    }));
  }
} catch { /* un fallo del arnés nunca bloquea */ }
process.exit(0);
