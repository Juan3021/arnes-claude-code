// Mide el contexto fijo que el arnés añade a cada sesión de Claude Code (lo que pagas en tokens
// antes de escribir nada) y da consejos concretos para reducirlo.
// Uso: node motor/medir.mjs
// La estimación usa ≈ 3,6 caracteres por token (texto en español). Para la cifra exacta de tu
// sesión, escribe /context dentro de Claude Code.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { RAIZ, leer } from './lib.mjs';

const tokens = n => Math.round(n / 3.6);
const frontmatter = t => t?.match(/^---\r?\n[\s\S]*?\r?\n---/)?.[0] || '';
const filas = [];
const fila = (que, chars, nota = '') => filas.push({ que, chars, nota });

const claudeProyecto = leer(path.join(RAIZ, 'CLAUDE.md')) || '';
fila('CLAUDE.md del arnés', claudeProyecto.length, `${claudeProyecto.split('\n').length} líneas`);
const claudeGlobal = leer(path.join(os.homedir(), '.claude', 'CLAUDE.md'));
if (claudeGlobal) fila('~/.claude/CLAUDE.md (global)', claudeGlobal.length, 'se carga en TODAS tus sesiones');

// Contexto que inyecta el hook de inicio (en una carpeta temporal de sesiones para no ensuciar).
const r = spawnSync(process.execPath, [path.join(RAIZ, '.claude', 'hooks', 'inicio-sesion.mjs')], {
  input: JSON.stringify({ session_id: 'medicion', cwd: RAIZ }), encoding: 'utf8',
});
fs.rmSync(path.join(RAIZ, 'estado', 'sesiones', 'medicion.json'), { force: true });
let inicio = '';
try { inicio = JSON.parse(r.stdout).hookSpecificOutput.additionalContext; } catch { /* sin salida */ }
fila('Contexto de inicio (índice + bitácora)', inicio.length, 'acotado a ~6.000 caracteres de índice');

const descripciones = dir => {
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = e.isDirectory() ? path.join(dir, e.name, 'SKILL.md') : path.join(dir, e.name);
    if (f.endsWith('.md')) n += frontmatter(leer(f)).length;
  }
  return n;
};
fila('Descripciones de skills del arnés', descripciones(path.join(RAIZ, '.claude', 'skills')), 'el cuerpo solo se carga al usarlas');
fila('Descripciones de subagentes', descripciones(path.join(RAIZ, '.claude', 'agents')));

const total = filas.reduce((s, f) => s + f.chars, 0);
console.log('Contexto fijo por sesión (estimado)\n');
for (const f of filas) console.log(`  ${f.que.padEnd(40)} ${String(tokens(f.chars)).padStart(6)} tokens  ${f.nota}`);
console.log(`  ${'TOTAL'.padEnd(40)} ${String(tokens(total)).padStart(6)} tokens\n`);

const consejos = [];
if (claudeProyecto.split('\n').length > 200) consejos.push('CLAUDE.md pasa de 200 líneas: mueve los flujos específicos a skills (se cargan solo al usarlas).');
if (claudeGlobal && claudeGlobal.length > 2500) consejos.push('Tu CLAUDE.md global es largo y se paga en todas tus sesiones: pasa tablas y guías a una skill de usuario (~/.claude/skills/).');
if (inicio.length > 7000) consejos.push('El contexto de inicio es grande: archiva proyectos parados (estado: archivado) para que no entren en el índice.');
consejos.push('El gasto grande no es este: son los archivos que lee Claude y las sesiones largas. Usa /clear al cambiar de tarea y mira /context de vez en cuando.');
console.log('Consejos:');
for (const c of consejos) console.log(`  - ${c}`);
