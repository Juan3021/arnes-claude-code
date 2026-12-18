// Hook SessionEnd — memoria entre sesiones.
// Al cerrar la sesión, apunta en estado/bitacora/AAAA-MM.md qué se pidió y qué archivos
// se tocaron en cada proyecto. La próxima sesión lo recibe al empezar.
import fs from 'node:fs';
import path from 'node:path';
import { ESTADO, asegurarDir, bloques, esMensajeDeUsuario, leerEntradaHook, leerTranscript, proyectoDe } from '../../motor/lib.mjs';

const entrada = await leerEntradaHook();
try {
  if (entrada.session_id) fs.rmSync(path.join(ESTADO, 'sesiones', `${entrada.session_id}.json`), { force: true });

  const t = leerTranscript(entrada.transcript_path);
  const pedidos = [];
  const porProyecto = new Map();
  let comandos = 0;
  const cwd = entrada.cwd || process.cwd();

  const fallidas = new Set();
  for (const e of t) if (e.type === 'user') for (const b of bloques(e)) if (b.type === 'tool_result' && b.is_error) fallidas.add(b.tool_use_id);

  for (const e of t) {
    if (esMensajeDeUsuario(e)) {
      const txt = bloques(e).map(b => b.text).join(' ').replace(/\s+/g, ' ').trim();
      if (txt) pedidos.push(txt.length > 140 ? txt.slice(0, 137) + '…' : txt);
      continue;
    }
    if (e.type !== 'assistant') continue;
    for (const b of bloques(e)) {
      if (b.type !== 'tool_use' || fallidas.has(b.id)) continue;
      if (['Bash', 'PowerShell'].includes(b.name)) comandos++;
      const f = b.input?.file_path || b.input?.notebook_path;
      if (!f || !['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(b.name)) continue;
      const abs = path.resolve(cwd, f);
      const slug = proyectoDe(abs) || 'raíz';
      if (!porProyecto.has(slug)) porProyecto.set(slug, new Set());
      porProyecto.get(slug).add(path.basename(abs));
    }
  }
  if (!pedidos.length) process.exit(0); // sesión vacía: nada que apuntar

  const proyectos = porProyecto.size ? [...porProyecto.keys()] : [proyectoDe(cwd) || 'raíz'];
  const ahora = new Date();
  const fecha = ahora.toISOString().slice(0, 10) + ' ' + ahora.toTimeString().slice(0, 5);
  const lineas = [`### ${fecha} · ${proyectos.join(' · ')} · sesión ${String(entrada.session_id || '').slice(0, 8)}`];
  lineas.push(`- Pedidos: ${pedidos.slice(0, 4).map(p => `«${p}»`).join(' → ')}${pedidos.length > 4 ? ` (+${pedidos.length - 4} más)` : ''}`);
  for (const [slug, archivos] of porProyecto) {
    const lista = [...archivos];
    lineas.push(`- ${slug}: ${lista.slice(0, 8).join(', ')}${lista.length > 8 ? ` (+${lista.length - 8})` : ''}`);
  }
  if (!porProyecto.size) lineas.push('- Sin cambios en archivos.');
  if (comandos) lineas.push(`- ${comandos} comando(s) ejecutado(s).`);

  const dir = asegurarDir(path.join(ESTADO, 'bitacora'));
  fs.appendFileSync(path.join(dir, `${ahora.toISOString().slice(0, 7)}.md`), lineas.join('\n') + '\n\n');
} catch (e) {
  process.stderr.write(`arnés: no se pudo escribir la bitácora (${e.message})\n`);
}
process.exit(0);
