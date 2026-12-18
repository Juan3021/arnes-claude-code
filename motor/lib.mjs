// Librería compartida del arnés. Sin dependencias: solo Node.js >= 18.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PROYECTOS = path.join(RAIZ, 'proyectos');
export const ESTADO = path.join(RAIZ, 'estado');
// Fichas de proyectos enlazados (que viven fuera del arnés): así no se escribe nada en ellos.
export const FICHAS = path.join(RAIZ, 'fichas');

export const ESTADOS = ['idea', 'desarrollo', 'staging', 'produccion', 'pausado', 'archivado'];
const IGNORAR_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'build', '.venv', 'venv',
  '__pycache__', '.cache', '.turbo', 'coverage', 'vendor', '.vercel', '.svelte-kit', 'target']);

export function hoy() { return new Date().toISOString().slice(0, 10); }
export function asegurarDir(d) { fs.mkdirSync(d, { recursive: true }); return d; }
export function leer(f) { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } }

// ---------- Fichas (frontmatter YAML sencillo) ----------
function valor(v) {
  v = v.replace(/\s+#.*$/, '').trim();
  if (v.startsWith('[') && v.endsWith(']')) {
    return v.slice(1, -1).split(',').map(s => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  }
  return v.replace(/^["']|["']$/g, '');
}

export function leerFicha(texto) {
  if (!texto) return null;
  const m = texto.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const datos = {};
  let lista = null;
  for (const linea of m[1].split(/\r?\n/)) {
    const item = linea.match(/^\s*-\s+(.*)$/);
    if (item && lista) { datos[lista].push(valor(item[1])); continue; }
    const kv = linea.match(/^([A-Za-z_áéíóúñ]+):\s*(.*)$/);
    if (!kv) continue;
    const v = valor(kv[2]);
    if (v === '') { datos[kv[1]] = []; lista = kv[1]; } else { datos[kv[1]] = v; lista = null; }
  }
  for (const k of ['stack', 'capacidades', 'conecta_con']) {
    if (!Array.isArray(datos[k])) datos[k] = datos[k] ? [datos[k]] : [];
  }
  for (const [k, v] of Object.entries(datos)) if (Array.isArray(v) && v.length === 0 && !['stack', 'capacidades', 'conecta_con'].includes(k)) datos[k] = '';
  return datos;
}

// ---------- Detección automática (para proyectos sin ficha) ----------
function detectarStack(dir) {
  const s = new Set();
  const pkg = leer(path.join(dir, 'package.json'));
  if (pkg) {
    s.add('node');
    try {
      const j = JSON.parse(pkg);
      const deps = { ...j.dependencies, ...j.devDependencies };
      for (const [dep, nombre] of [['next', 'next'], ['react', 'react'], ['vue', 'vue'], ['svelte', 'svelte'],
        ['astro', 'astro'], ['express', 'express'], ['@supabase/supabase-js', 'supabase'], ['prisma', 'prisma'],
        ['tailwindcss', 'tailwind'], ['@anthropic-ai/sdk', 'claude-api'], ['openai', 'openai'], ['remotion', 'remotion']]) {
        if (deps?.[dep]) s.add(nombre);
      }
    } catch { /* package.json roto */ }
  }
  if (fs.existsSync(path.join(dir, 'requirements.txt')) || fs.existsSync(path.join(dir, 'pyproject.toml'))) s.add('python');
  if (fs.existsSync(path.join(dir, 'Dockerfile'))) s.add('docker');
  if (fs.existsSync(path.join(dir, 'index.html'))) s.add('html');
  return [...s];
}

export function git(dir, args) {
  try {
    return execFileSync('git', ['--no-optional-locks', '-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 8000 }).trim();
  } catch { return null; }
}

function infoGit(dir) {
  if (!fs.existsSync(path.join(dir, '.git'))) return null;
  const ultimo = git(dir, ['log', '-1', '--format=%cI']);
  const rama = git(dir, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const cambios = git(dir, ['status', '--porcelain']);
  const remoto = git(dir, ['remote', 'get-url', 'origin']);
  return {
    rama, remoto,
    ultimoCommit: ultimo ? ultimo.slice(0, 10) : null,
    cambiosSinCommit: cambios ? cambios.split('\n').filter(Boolean).length : 0,
  };
}

// Recorre los archivos de un proyecto (sin node_modules, .git, etc.) con un límite.
export function* archivos(dir, limite = 4000) {
  const pila = [dir];
  let n = 0;
  while (pila.length) {
    const d = pila.pop();
    let entradas = [];
    try { entradas = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
    for (const e of entradas) {
      if (e.isDirectory()) { if (!IGNORAR_DIRS.has(e.name)) pila.push(path.join(d, e.name)); continue; }
      if (!e.isFile()) continue;
      if (++n > limite) return;
      yield path.join(d, e.name);
    }
  }
}

function ultimaModificacion(dir) {
  let max = 0;
  for (const f of archivos(dir, 3000)) {
    try { const t = fs.statSync(f).mtimeMs; if (t > max) max = t; } catch { /* */ }
  }
  return max ? new Date(max).toISOString().slice(0, 10) : null;
}

// ---------- Proyectos ----------
export function listarProyectos() {
  if (!fs.existsSync(PROYECTOS)) return [];
  return fs.readdirSync(PROYECTOS, { withFileTypes: true })
    .filter(e => !e.name.startsWith('_') && !e.name.startsWith('.'))
    // Carpetas reales y enlaces (symlink / junction de Windows) que apuntan a una carpeta.
    .filter(e => e.isDirectory() || (e.isSymbolicLink() && esCarpeta(path.join(PROYECTOS, e.name))))
    .map(e => e.name).sort();
}

function esCarpeta(ruta) { try { return fs.statSync(ruta).isDirectory(); } catch { return false; } }

export function esEnlazado(slug) {
  try { return fs.lstatSync(path.join(PROYECTOS, slug)).isSymbolicLink(); } catch { return false; }
}

// Dónde está (o debe estar) la ficha: dentro del proyecto o, si es enlazado, en fichas/<slug>.md
export function rutaFicha(slug) {
  const dentro = path.join(PROYECTOS, slug, 'FICHA.md');
  const fuera = path.join(FICHAS, `${slug}.md`);
  if (fs.existsSync(dentro)) return dentro;
  if (fs.existsSync(fuera) || esEnlazado(slug)) return fuera;
  return dentro;
}

export function cargarProyecto(slug) {
  const dir = path.join(PROYECTOS, slug);
  const enlazado = esEnlazado(slug);
  const ficha = leerFicha(leer(rutaFicha(slug)));
  const g = infoGit(dir);
  const p = {
    slug,
    enlazado,
    origen: enlazado ? fs.realpathSync(dir) : '',
    rutaFicha: path.relative(RAIZ, rutaFicha(slug)).split(path.sep).join('/'),
    tieneFicha: !!ficha,
    nombre: ficha?.nombre || slug,
    hace: ficha?.hace || '',
    tipo: ficha?.tipo || 'otro',
    estado: ESTADOS.includes(ficha?.estado) ? ficha.estado : (ficha?.estado ? ficha.estado : 'desconocido'),
    grupo: ficha?.grupo || 'Sin grupo',
    cliente: ficha?.cliente || '',
    donde_corre: ficha?.donde_corre || '',
    url: ficha?.url || '',
    repo: ficha?.repo || g?.remoto || '',
    stack: ficha?.stack?.length ? ficha.stack : detectarStack(dir),
    capacidades: ficha?.capacidades || [],
    conecta_con: ficha?.conecta_con || [],
    actualizado: ficha?.actualizado || '',
    git: g,
    ultimaActividad: (g?.ultimoCommit && g.cambiosSinCommit === 0) ? g.ultimoCommit : ultimaModificacion(dir),
  };
  return p;
}

export function cargarTodos() { return listarProyectos().map(cargarProyecto); }

// Dado un directorio (cwd), devuelve el slug del proyecto en el que está, o null.
export function proyectoDe(cwd) {
  if (!cwd) return null;
  const rel = path.relative(PROYECTOS, path.resolve(cwd));
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  const slug = rel.split(path.sep)[0];
  return slug && !slug.startsWith('_') ? slug : null;
}

// ---------- Secretos ----------
const PATRONES = [
  ['Clave de Anthropic', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['Clave de OpenAI', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/],
  ['Clave de AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['Token de GitHub', /\b(?:ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}/],
  ['Clave de Google', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Clave de Stripe (live)', /\b(?:sk|rk)_live_[0-9A-Za-z]{20,}/],
  ['Token de Slack', /\bxox[abpors]-[0-9A-Za-z-]{10,}/],
  ['Clave privada', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['Cadena de conexión con contraseña', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:@/'"]+:[^\s@/'"]{6,}@/],
  ['Secreto escrito en el código', /\b(?:api[_-]?key|apikey|secret|secret[_-]?key|password|passwd|contrase(?:ñ|n)a|access[_-]?token|auth[_-]?token|client[_-]?secret)\b["']?\s*[:=]\s*["'`]([^"'`\s]{12,})["'`]/i],
];
const FALSO_POSITIVO = /(x{4,}|tu[_-]|your[_-]|example|ejemplo|placeholder|changeme|cambiar|dummy|fake|test|\$\{|process\.env|os\.environ|<[^>]+>|\*{4,}|\.\.\.)/i;

export function buscarSecretos(texto) {
  if (!texto || typeof texto !== 'string') return [];
  const hallazgos = [];
  const tramos = []; // un mismo secreto solo se cuenta una vez, con el patrón más específico
  for (const [nombre, re] of PATRONES) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    for (const m of texto.matchAll(g)) {
      const valorSecreto = m[1] || m[0];
      if (FALSO_POSITIVO.test(valorSecreto)) continue;
      const ini = m.index, fin = m.index + m[0].length;
      if (tramos.some(([a, b]) => ini < b && fin > a)) continue;
      tramos.push([ini, fin]);
      hallazgos.push({ tipo: nombre, muestra: valorSecreto.slice(0, 6) + '…' });
    }
  }
  return hallazgos;
}

// ¿Es un archivo donde SÍ deben vivir los secretos? (.env, .env.local… pero no .env.example)
export function esArchivoDeSecretos(ruta) {
  // Una carpeta llamada secrets/ existe precisamente para guardar secretos (fuera de git).
  if (/(^|[\\/])\.?secrets?[\\/]/i.test(ruta || '')) return true;
  const base = path.basename(ruta || '').toLowerCase();
  if (base === '.dev.vars') return true; // variables locales de Cloudflare Workers
  if (!base.startsWith('.env')) return false;
  return !/(example|sample|template|plantilla|ejemplo)/.test(base);
}

// ---------- Entrada de hooks ----------
export async function leerEntradaHook() {
  let datos = '';
  for await (const trozo of process.stdin) datos += trozo;
  try { return JSON.parse(datos || '{}'); } catch { return {}; }
}

// Lee un transcript JSONL de Claude Code de forma tolerante.
export function leerTranscript(ruta) {
  const texto = leer(ruta);
  if (!texto) return [];
  const out = [];
  for (const linea of texto.split('\n')) {
    if (!linea.trim()) continue;
    try { out.push(JSON.parse(linea)); } catch { /* línea incompleta */ }
  }
  return out;
}

export function bloques(entrada) {
  const c = entrada?.message?.content;
  if (typeof c === 'string') return [{ type: 'text', text: c }];
  return Array.isArray(c) ? c : [];
}

// ¿Es este mensaje un mensaje real del usuario (no un resultado de herramienta)?
export function esMensajeDeUsuario(entrada) {
  if (entrada?.type !== 'user' || entrada.isMeta) return false;
  const b = bloques(entrada);
  return b.length > 0 && b.every(x => x.type === 'text') && !b.some(x => /^(<(command-|local-command|system-reminder)|Stop hook feedback|\[Request interrupted)/.test(x.text || ''));
}
