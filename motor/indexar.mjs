// Genera estado/INDICE.md, estado/indice.json y estado/mapa.html a partir de las fichas.
// Uso: node motor/indexar.mjs [--abrir]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ESTADO, RAIZ, asegurarDir, cargarTodos, hoy } from './lib.mjs';
import { generarMapa } from './mapa.mjs';

const ORDEN = { produccion: 0, staging: 1, desarrollo: 2, idea: 3, pausado: 4, archivado: 5, desconocido: 6 };

const corta = (t, n) => (t && t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);

// compacto: para el contexto de Claude. mini: una línea corta por proyecto, salvo los de `foco`
// (el proyecto actual y sus conexiones), que conservan el detalle.
export function textoIndice(proyectos, { compacto = false, mini = false, foco = [] } = {}) {
  if (mini) compacto = true;
  const activos = proyectos.filter(p => p.estado !== 'archivado');
  const lineas = [];
  if (!compacto) {
    lineas.push('# Índice de proyectos', '',
      `> Generado automáticamente el ${hoy()} por \`motor/indexar.mjs\`. No lo edites a mano: edita la \`FICHA.md\` de cada proyecto.`, '');
  }
  lineas.push(`${activos.length} proyectos activos` + (proyectos.length > activos.length ? ` (+${proyectos.length - activos.length} archivados)` : '') + '.', '');

  const grupos = {};
  for (const p of activos) (grupos[p.grupo] ||= []).push(p);
  for (const g of Object.keys(grupos).sort()) {
    lineas.push(`## ${g}`);
    for (const p of grupos[g].sort((a, b) => (ORDEN[a.estado] ?? 9) - (ORDEN[b.estado] ?? 9) || a.slug.localeCompare(b.slug))) {
      const partes = [`**${p.slug}**`, `[${p.estado}]`];
      if (mini && !foco.includes(p.slug)) {
        lineas.push(`- ${partes.join(' ')}${p.capacidades.length ? ` sabe: ${corta(p.capacidades.join(', '), 90)}` : ''}`);
        continue;
      }
      if (p.hace) partes.push(`— ${compacto ? corta(p.hace, 140) : p.hace}`);
      else if (!p.tieneFicha) partes.push('— ⚠ sin FICHA.md');
      const extra = [];
      if (p.capacidades.length) extra.push(`sabe: ${p.capacidades.join(', ')}`);
      if (p.conecta_con.length) extra.push(`conecta: ${p.conecta_con.join(', ')}`);
      if (!compacto) {
        if (p.stack.length) extra.push(`stack: ${p.stack.join(', ')}`);
        if (p.donde_corre) extra.push(`corre: ${p.donde_corre}${p.url ? ` (${p.url})` : ''}`);
      }
      lineas.push(`- ${partes.join(' ')}${extra.length ? `\n  ${extra.join(' · ')}` : ''}`);
    }
    lineas.push('');
  }

  // Capacidades repetidas: candidatas a reutilizar en lugar de reconstruir.
  const porCap = {};
  for (const p of activos) for (const c of p.capacidades) (porCap[c.toLowerCase()] ||= new Set()).add(p.slug);
  const repetidas = Object.entries(porCap).filter(([, s]) => s.size > 1);
  if (repetidas.length) {
    lineas.push('## Capacidades repetidas (candidatas a módulo compartido)');
    for (const [c, s] of repetidas) lineas.push(`- ${c}: ${[...s].join(', ')}`);
    lineas.push('');
  }
  return lineas.join('\n');
}

// Bloque de enlaces [[slug]] para Obsidian (u otro editor de notas con wikilinks). Solo en fichas/,
// que es del arnés: nunca se escribe dentro de un proyecto. Se regenera desde conecta_con.
const INICIO = '<!-- arnes:conexiones (automático: edita conecta_con, no este bloque) -->';
const FIN = '<!-- /arnes:conexiones -->';
const etiqueta = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function bloqueConexiones(p) {
  const enlaces = p.conecta_con.length ? p.conecta_con.map(s => `[[${s}]]`).join(' · ') : '_(ninguna)_';
  return [INICIO, `**Conecta con:** ${enlaces}`, `**Grupo:** #${etiqueta(p.grupo) || 'sin-grupo'} · **Estado:** #${p.estado}`, FIN].join('\n');
}

export function enlazarFichas(proyectos) {
  for (const p of proyectos) {
    if (!p.tieneFicha || !p.rutaFicha?.startsWith('fichas/')) continue;
    const ruta = path.join(RAIZ, p.rutaFicha);
    const texto = fs.readFileSync(ruta, 'utf8');
    const bloque = bloqueConexiones(p);
    const i = texto.indexOf(INICIO), f = texto.indexOf(FIN);
    let nuevo;
    if (i >= 0 && f > i) nuevo = texto.slice(0, i) + bloque + texto.slice(f + FIN.length);
    else {
      const fm = texto.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n?/);
      if (!fm) continue;
      nuevo = fm[0].replace(/\r?\n?$/, '\n') + '\n' + bloque + '\n' + texto.slice(fm[0].length);
    }
    if (nuevo !== texto) fs.writeFileSync(ruta, nuevo);
  }
}

export function indexar() {
  asegurarDir(ESTADO);
  const proyectos = cargarTodos();
  enlazarFichas(proyectos);
  fs.writeFileSync(path.join(ESTADO, 'INDICE.md'), textoIndice(proyectos));
  fs.writeFileSync(path.join(ESTADO, 'indice.json'), JSON.stringify({ generado: new Date().toISOString(), proyectos }, null, 2));
  fs.writeFileSync(path.join(ESTADO, 'mapa.html'), generarMapa(proyectos));
  return proyectos;
}

export function abrir(archivo) {
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', archivo]]
    : process.platform === 'darwin' ? ['open', [archivo]] : ['xdg-open', [archivo]];
  spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const proyectos = indexar();
  console.log(`Índice actualizado: ${proyectos.length} proyectos → ${path.relative(RAIZ, path.join(ESTADO, 'INDICE.md'))}`);
  console.log(`Mapa: ${path.join(ESTADO, 'mapa.html')}`);
  if (process.argv.includes('--abrir')) abrir(path.join(ESTADO, 'mapa.html'));
}
