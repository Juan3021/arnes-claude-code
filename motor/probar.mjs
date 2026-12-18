// Pruebas del arnés. Uso: node motor/probar.mjs   (o npm test)
// Crea una copia temporal del kit con proyectos de ejemplo y comprueba cada pieza
// enviando a los hooks la misma entrada que les envía Claude Code. No toca tus proyectos.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { RAIZ } from './lib.mjs';

// Claves FALSAS, partidas en trozos para que ningún escáner las confunda con reales.
const CLAVE_ANTHROPIC = ['sk', 'ant', 'api03', 'abcdefghijklmnopqrstuvwxyz0123456789ABCD'].join('-');
const CLAVE_STRIPE = ['sk', 'live', '51HqLyjWDarjtT1zdp7dcXYZabc123'].join('_');

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'arnes-prueba-'));
for (const p of ['CLAUDE.md', '.claude', 'motor', 'proyectos/_plantilla']) {
  fs.cpSync(path.join(RAIZ, p), path.join(T, p), { recursive: true });
}

const P = path.join(T, 'proyectos');
function ficha(slug, campos) {
  fs.mkdirSync(path.join(P, slug), { recursive: true });
  const f = { nombre: slug, hace: `Proyecto ${slug}`, tipo: 'app', estado: 'desarrollo', grupo: 'General', capacidades: '[]', conecta_con: '[]', actualizado: '2026-01-01', ...campos };
  fs.writeFileSync(path.join(P, slug, 'FICHA.md'), `---\n${Object.entries(f).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n`);
}
ficha('crm', { estado: 'produccion', grupo: 'Clientes', url: 'https://crm.ejemplo.com', capacidades: '[enviar emails, dashboard de ventas]', conecta_con: '[finanzas]' });
ficha('finanzas', { grupo: 'Núcleo', capacidades: '[dashboard de ventas]', conecta_con: '[crm, inexistente]' });
fs.mkdirSync(path.join(P, 'sin-ficha'));
fs.writeFileSync(path.join(P, 'sin-ficha', 'package.json'), '{"dependencies":{"react":"1"}}');

const W = path.join(P, 'web');
ficha('web', { estado: 'produccion', grupo: 'Contenido', url: 'https://web.ejemplo.com' });
const g = (...a) => execFileSync('git', ['-C', W, ...a], { stdio: 'pipe' });
g('init', '-q', '-b', 'main'); g('config', 'user.email', 'prueba@ejemplo.com'); g('config', 'user.name', 'Prueba');
g('config', 'core.autocrlf', 'false');
fs.writeFileSync(path.join(W, 'config.js'), `const API_KEY = "${CLAVE_ANTHROPIC}";\n`);
fs.writeFileSync(path.join(W, '.env'), 'X=1\n');
g('add', 'config.js'); g('commit', '-qm', 'init');
fs.writeFileSync(path.join(W, 'clave-admin.txt'), 'x\n');          // nombre de credencial, sin ignorar
fs.writeFileSync(path.join(W, 'tokens.css'), ':root{--a:1}\n');     // NO es una credencial

// Proyecto que vive FUERA del arnés, enlazado (junction en Windows, symlink en el resto).
const EXTERNO = path.join(T, 'fuera', 'mi-app');
fs.mkdirSync(EXTERNO, { recursive: true });
fs.writeFileSync(path.join(EXTERNO, 'package.json'), '{"dependencies":{"express":"1"}}');
fs.symlinkSync(EXTERNO, path.join(P, 'enlazado'), 'junction');
fs.mkdirSync(path.join(T, 'fichas'), { recursive: true });
fs.writeFileSync(path.join(T, 'fichas', 'enlazado.md'), '---\nnombre: App enlazada\nhace: Vive fuera del arnés\nestado: desarrollo\ngrupo: Externos\ncapacidades: [api rest]\nconecta_con: [crm]\nactualizado: 2026-01-01\n---\n\nNotas mías.\n');

const node = process.execPath;
function hook(nombre, entrada) {
  const r = spawnSync(node, [path.join(T, '.claude', 'hooks', nombre)], { input: JSON.stringify(entrada), encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${nombre} salió con código ${r.status}: ${r.stderr}`);
  return r.stdout.trim() ? JSON.parse(r.stdout) : null;
}
const deniega = o => o?.hookSpecificOutput?.permissionDecision === 'deny';
function transcript(lineas) {
  const f = path.join(T, `tr-${Math.random().toString(36).slice(2)}.jsonl`);
  fs.writeFileSync(f, lineas.map(l => JSON.stringify(l)).join('\n'));
  return f;
}
const usuario = texto => ({ type: 'user', message: { content: texto } });
const usa = (id, name, input) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
const resultado = (id, is_error) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, is_error, content: 'x' }] } });

let ok = 0, fallos = 0;
function prueba(nombre, fn) {
  try { fn(); console.log(`  ✓ ${nombre}`); ok++; } catch (e) { console.log(`  ✗ ${nombre}\n      ${e.message}`); fallos++; }
}
const afirmar = (c, msg) => { if (!c) throw new Error(msg); };

console.log('\nÍndice y guardián');
prueba('el índice incluye todos los proyectos y detecta capacidades repetidas', () => {
  execFileSync(node, [path.join(T, 'motor', 'indexar.mjs')], { stdio: 'pipe' });
  const idx = fs.readFileSync(path.join(T, 'estado', 'INDICE.md'), 'utf8');
  for (const s of ['crm', 'finanzas', 'sin-ficha', 'web']) afirmar(idx.includes(`**${s}**`), `falta ${s}`);
  afirmar(/dashboard de ventas: crm, finanzas/.test(idx), 'no detectó la capacidad repetida');
  afirmar(fs.existsSync(path.join(T, 'estado', 'mapa.html')), 'no generó el mapa');
});
prueba('el guardián detecta secreto, .env sin ignorar, conexión rota y proyecto sin ficha', () => {
  const out = execFileSync(node, [path.join(T, 'motor', 'guardian.mjs')], { encoding: 'utf8' });
  afirmar(/Clave de Anthropic en `config\.js`/.test(out), 'no vio la clave');
  afirmar((out.match(/config\.js/g) || []).length === 1, 'contó la misma clave más de una vez');
  afirmar(/\.env` no está en \.gitignore/.test(out), 'no vio el .env');
  afirmar(/"inexistente"/.test(out), 'no vio la conexión rota');
  afirmar(/sin-ficha\*\*: no tiene ficha \(`proyectos\/sin-ficha\/FICHA\.md`\)/.test(out), 'no vio el proyecto sin ficha');
});

prueba('un proyecto enlazado se indexa con su ficha de fichas/ sin escribir nada en él', () => {
  const idx = JSON.parse(fs.readFileSync(path.join(T, 'estado', 'indice.json'), 'utf8')).proyectos;
  const e = idx.find(p => p.slug === 'enlazado');
  afirmar(e, 'no aparece el proyecto enlazado');
  afirmar(e.enlazado && e.tieneFicha && e.hace === 'Vive fuera del arnés', 'no leyó la ficha de fichas/');
  afirmar(e.stack.includes('express'), 'no detectó el stack a través del enlace');
  afirmar(fs.readdirSync(EXTERNO).join() === 'package.json', 'escribió archivos dentro del proyecto enlazado');
});
prueba('la ficha de fichas/ recibe enlaces [[...]] para Obsidian, una sola vez y sin perder notas', () => {
  execFileSync(node, [path.join(T, 'motor', 'indexar.mjs')]);
  const f = fs.readFileSync(path.join(T, 'fichas', 'enlazado.md'), 'utf8');
  afirmar(/\*\*Conecta con:\*\* \[\[crm\]\]/.test(f), 'no escribió el enlace [[crm]]');
  afirmar((f.match(/arnes:conexiones \(/g) || []).length === 1, 'duplicó el bloque');
  afirmar(f.includes('Notas mías.') && f.startsWith('---\nnombre: App enlazada'), 'estropeó la ficha');
  const d = JSON.parse(fs.readFileSync(path.join(T, 'estado', 'indice.json'), 'utf8')).proyectos.find(p => p.slug === 'enlazado');
  afirmar(d.hace === 'Vive fuera del arnés' && d.conecta_con.join() === 'crm', 'la ficha ya no se lee bien');
});
prueba('el guardián avisa de un archivo con nombre de credencial, sin falsos positivos', () => {
  const out = execFileSync(node, [path.join(T, 'motor', 'guardian.mjs')], { encoding: 'utf8' });
  afirmar(/`clave-admin\.txt` parece guardar una credencial/.test(out), 'no vio clave-admin.txt');
  afirmar(!/tokens\.css/.test(out), 'tokens.css dio un falso positivo');
});

console.log('\nVigía (PreToolUse)');
prueba('bloquea escribir una clave en el código', () => afirmar(deniega(hook('vigia.mjs', { tool_name: 'Write', tool_input: { file_path: 'pago.js', content: `const k = '${CLAVE_STRIPE}'` } })), 'no bloqueó'));
prueba('permite escribir la clave en .env', () => afirmar(!hook('vigia.mjs', { tool_name: 'Write', tool_input: { file_path: '/x/.env', content: `K=${CLAVE_STRIPE}` } }), 'bloqueó .env'));
prueba('permite process.env y valores de ejemplo', () => {
  afirmar(!hook('vigia.mjs', { tool_name: 'Write', tool_input: { file_path: 'a.js', content: 'const apiKey = process.env.API_KEY' } }), 'bloqueó process.env');
  afirmar(!hook('vigia.mjs', { tool_name: 'Edit', tool_input: { file_path: 'a.ts', new_string: 'api_key: "tu_api_key_aqui_xxxx"' } }), 'bloqueó un placeholder');
});
prueba('bloquea un comando con una clave escrita', () => afirmar(deniega(hook('vigia.mjs', { tool_name: 'Bash', tool_input: { command: `curl -H "x-api-key: ${CLAVE_ANTHROPIC}" https://api` }, cwd: T })), 'no bloqueó'));
prueba('bloquea un commit que incluye .env', () => {
  g('add', '.env');
  try { afirmar(deniega(hook('vigia.mjs', { tool_name: 'Bash', tool_input: { command: 'git commit -m x' }, cwd: W })), 'no bloqueó'); }
  finally { g('reset', '-q', '.env'); }
});
prueba('bloquea un commit con un secreto (también con "cd carpeta &&")', () => {
  fs.writeFileSync(path.join(W, 'db.js'), `const db = '${['postgres:', '', 'admin:superclave123@host', 'db'].join('/')}'\n`);
  g('add', 'db.js');
  try { afirmar(deniega(hook('vigia.mjs', { tool_name: 'Bash', tool_input: { command: `cd "${W}" && git commit -m x` }, cwd: T })), 'no bloqueó'); }
  finally { g('reset', '-q', 'db.js'); fs.rmSync(path.join(W, 'db.js')); }
});
prueba('permite un commit limpio', () => afirmar(!hook('vigia.mjs', { tool_name: 'Bash', tool_input: { command: 'git commit -m x' }, cwd: W }), 'bloqueó un commit limpio'));

prueba('bloquea volcar un .env en la conversación, pero no .env.example ni código', () => {
  const b = c => deniega(hook('vigia.mjs', { tool_name: 'Bash', tool_input: { command: c }, cwd: T }));
  afirmar(b('cat .env') && b('Get-Content proyectos/web/.env.local') && b('head -5 "x/.dev.vars"'), 'no bloqueó');
  afirmar(!b('cat .env.example') && !b('cat src/app.env.ts') && !b('cat environment.md'), 'falso positivo');
});

console.log('\nAhorro de tokens');
prueba('frena leer enteros archivos enormes, lockfiles y node_modules', () => {
  const grande = path.join(T, 'enorme.log');
  fs.writeFileSync(grande, 'linea de log\n'.repeat(8000));
  const lee = (file_path, extra = {}) => hook('ahorro.mjs', { tool_name: 'Read', tool_input: { file_path, ...extra }, cwd: T });
  afirmar(deniega(lee(grande)) && /Grep/.test(lee(grande).hookSpecificOutput.permissionDecisionReason), 'no frenó el archivo grande');
  afirmar(deniega(lee('proyectos/web/package-lock.json')) && deniega(lee('proyectos/web/node_modules/x/index.js')), 'no frenó lockfile o node_modules');
});
prueba('deja pasar lecturas por partes, archivos pequeños e imágenes', () => {
  const lee = (file_path, extra = {}) => hook('ahorro.mjs', { tool_name: 'Read', tool_input: { file_path, ...extra }, cwd: T });
  afirmar(!lee(path.join(T, 'enorme.log'), { offset: 100, limit: 50 }) && !lee(path.join(T, 'CLAUDE.md')) && !lee('captura.png'), 'bloqueó algo legítimo');
});
prueba('la barra de estado muestra contexto, coste y aconseja /compact', () => {
  const r = spawnSync(node, [path.join(T, '.claude', 'statusline.mjs')], { encoding: 'utf8',
    input: JSON.stringify({ model: { display_name: 'Sonnet' }, context_window: { used_percentage: 64.2 }, cost: { total_cost_usd: 0.314 } }) });
  afirmar(/Sonnet/.test(r.stdout) && /64%/.test(r.stdout) && /\$0\.31/.test(r.stdout) && /\/compact/.test(r.stdout), `salida: ${r.stdout}`);
});
prueba('settings.json es válido y protege .env con permisos', () => {
  const s = JSON.parse(fs.readFileSync(path.join(T, '.claude', 'settings.json'), 'utf8'));
  afirmar(s.permissions.deny.includes('Read(**/.env)') && s.hooks.PreToolUse.some(h => h.matcher === 'Read') && s.statusLine, 'falta algo');
});

console.log('\nVerificación (Stop)');
prueba('pide verificar si cambió código sin comprobarlo', () => {
  const tr = transcript([usuario('cambia el login'), usa('a', 'Edit', { file_path: 'src/login.ts' }), resultado('a', false)]);
  afirmar(hook('verificacion.mjs', { transcript_path: tr, stop_hook_active: false })?.decision === 'block', 'no pidió verificar');
});
prueba('no insiste dos veces seguidas', () => {
  const tr = transcript([usuario('x'), usa('a', 'Edit', { file_path: 'a.js' }), resultado('a', false)]);
  afirmar(!hook('verificacion.mjs', { transcript_path: tr, stop_hook_active: true }), 'entró en bucle');
});
prueba('acepta el cambio si ejecutó los tests', () => {
  const tr = transcript([usuario('x'), usa('a', 'Edit', { file_path: 'a.js' }), resultado('a', false), usa('b', 'Bash', { command: 'npm test' }), resultado('b', false)]);
  afirmar(!hook('verificacion.mjs', { transcript_path: tr, stop_hook_active: false }), 'bloqueó tras npm test');
});
prueba('ignora escrituras que el vigía bloqueó', () => {
  const tr = transcript([usuario('x'), usa('a', 'Write', { file_path: 'pago.js' }), resultado('a', true)]);
  afirmar(!hook('verificacion.mjs', { transcript_path: tr, stop_hook_active: false }), 'contó una escritura bloqueada');
});

console.log('\nSesiones y bitácora');
prueba('avisa si hay otra sesión abierta en el mismo sitio', () => {
  hook('inicio-sesion.mjs', { session_id: 'sesion-a', cwd: T });
  const ctx = hook('inicio-sesion.mjs', { session_id: 'sesion-b', cwd: T })?.hookSpecificOutput?.additionalContext || '';
  afirmar(ctx.includes('AVISO'), 'no avisó');
  afirmar(ctx.includes('**crm**') && ctx.includes('enviar emails'), 'el contexto no trae el índice');
});
prueba('la bitácora apunta la sesión y la siguiente la recibe', () => {
  const tr = transcript([usuario('Añade login con Google al CRM'), usa('a', 'Edit', { file_path: path.join(P, 'crm', 'login.ts') }), resultado('a', false),
    { type: 'user', message: { content: 'Stop hook feedback: verifica' } }]);
  hook('fin-sesion.mjs', { session_id: 'sesion-a', cwd: T, transcript_path: tr });
  hook('fin-sesion.mjs', { session_id: 'sesion-b', cwd: T });
  const bit = fs.readdirSync(path.join(T, 'estado', 'bitacora')).map(f => fs.readFileSync(path.join(T, 'estado', 'bitacora', f), 'utf8')).join('');
  afirmar(bit.includes('· crm ·') && bit.includes('login.ts'), 'no apuntó el cambio');
  afirmar(!bit.includes('Stop hook feedback'), 'apuntó un aviso del hook como pedido');
  const ctx = hook('inicio-sesion.mjs', { session_id: 'sesion-c', cwd: path.join(P, 'crm') })?.hookSpecificOutput?.additionalContext || '';
  afirmar(ctx.includes('Últimas sesiones en crm') && ctx.includes('login con Google'), 'la sesión siguiente no recibió la bitácora');
  afirmar(!ctx.includes('AVISO'), 'quedaron sesiones cerradas marcadas como abiertas');
});

console.log('\nPresupuesto de contexto');
prueba('con 120 proyectos, el contexto de inicio sigue acotado y resumido', () => {
  for (let i = 0; i < 120; i++) ficha(`p${i}`, { grupo: `Grupo ${i % 7}`, hace: 'Descripción larga de un proyecto de prueba que repite texto para ocupar sitio '.repeat(3), capacidades: '[enviar emails, generar facturas pdf, login con google, dashboard]' });
  const ctx = hook('inicio-sesion.mjs', { session_id: 'sesion-d', cwd: path.join(P, 'crm') })?.hookSpecificOutput?.additionalContext || '';
  afirmar(ctx.length < 9000, `el contexto ocupa ${ctx.length} caracteres`);
  afirmar(ctx.includes('Resumido') && ctx.includes('**crm**') && ctx.includes('enviar emails'), 'perdió el resumen o el proyecto actual');
});

fs.rmSync(T, { recursive: true, force: true });
console.log(`\n${ok} pruebas correctas, ${fallos} fallidas.`);
process.exit(fallos ? 1 : 0);
