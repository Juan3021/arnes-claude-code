// Hook PreToolUse (Read) — ahorro de tokens.
// Leer un archivo enorme entero puede costar decenas de miles de tokens y quedarse en el contexto
// el resto de la sesión. Este hook frena esas lecturas y propone la alternativa barata:
//  - archivos generados (lockfiles, .min.js, .map): casi nunca aportan nada; usa Grep.
//  - carpetas de terceros o de build (node_modules, dist, build, .next, coverage, backups).
//  - cualquier archivo de más de LIMITE_BYTES sin offset/limit: Grep + lectura por partes.
// Siempre hay salida: la misma lectura con `offset`/`limit` pasa sin bloqueo.
import fs from 'node:fs';
import path from 'node:path';
import { leerEntradaHook } from '../../motor/lib.mjs';

export const LIMITE_BYTES = 60_000; // ≈ 15.000 tokens
const GENERADOS = /(^|[\\/])(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|composer\.lock|poetry\.lock|Cargo\.lock|Gemfile\.lock)$|\.(min\.(js|css)|map)$/i;
const CARPETAS = /(^|[\\/])(node_modules|dist|build|\.next|\.nuxt|coverage|backups?|\.venv|__pycache__)([\\/])/i;
const MULTIMEDIA = /\.(png|jpe?g|gif|webp|svg|ico|pdf|ipynb)$/i;

function denegar(motivo) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `💡 Ahorro de tokens: ${motivo}` },
  }));
  process.exit(0);
}

const entrada = await leerEntradaHook();
try {
  const t = entrada.tool_input || {};
  const ruta = t.file_path || '';
  if (entrada.tool_name === 'Read' && ruta && t.offset == null && t.limit == null && !MULTIMEDIA.test(ruta)) {
    const abs = path.resolve(entrada.cwd || process.cwd(), ruta);
    const nombre = path.basename(ruta);
    if (GENERADOS.test(ruta)) {
      denegar(`${nombre} es un archivo generado. Usa Grep para buscar lo concreto (por ejemplo, la versión de un paquete) o léelo con offset/limit.`);
    }
    if (CARPETAS.test(ruta)) {
      denegar(`${nombre} está en una carpeta de terceros o de build. Busca en el código fuente o en la documentación (Context7); si de verdad lo necesitas, léelo con offset/limit.`);
    }
    let bytes = 0;
    try { bytes = fs.statSync(abs).size; } catch { /* no existe: que Read dé su propio error */ }
    if (bytes > LIMITE_BYTES) {
      const lineas = fs.readFileSync(abs, 'utf8').split('\n').length;
      denegar(`${nombre} es grande (${Math.round(bytes / 1024)} KB, ${lineas} líneas, ≈${Math.round(bytes / 4000)}k tokens). ` +
        'Localiza lo que necesitas con Grep (con -n) y lee solo ese tramo con offset/limit.');
    }
  }
} catch (e) {
  process.stderr.write(`ahorro: error interno (${e.message}); no se ha bloqueado nada\n`);
}
process.exit(0);
