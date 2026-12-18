// Genera un mapa HTML autocontenido (sin internet, sin dependencias) de todos los proyectos.
export function generarMapa(proyectos) {
  const datos = JSON.stringify(proyectos.map(p => ({
    slug: p.slug, nombre: p.nombre, hace: p.hace, tipo: p.tipo, estado: p.estado, grupo: p.grupo,
    cliente: p.cliente, donde_corre: p.donde_corre, url: p.url, repo: p.repo, stack: p.stack,
    capacidades: p.capacidades, conecta_con: p.conecta_con, actualizado: p.actualizado,
    ultimaActividad: p.ultimaActividad, tieneFicha: p.tieneFicha,
    cambios: p.git?.cambiosSinCommit || 0, rama: p.git?.rama || '',
  }))).replace(/</g, '\\u003c');
  const fecha = new Date().toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mapa del arnés</title>
<style>
  :root {
    --fondo: #0b0d12; --panel: #12151c; --linea: #232836; --texto: #e7e9ee; --tenue: #8a91a3;
    --produccion: #3ddc97; --staging: #f5b84b; --desarrollo: #5aa9ff; --idea: #b48cff;
    --pausado: #6b7280; --archivado: #3f4450; --desconocido: #ef6b6b;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; background: var(--fondo); color: var(--texto);
    font: 14px/1.45 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  body { display: grid; grid-template-columns: 1fr 340px; grid-template-rows: auto 1fr; }
  header { grid-column: 1 / -1; display: flex; gap: 16px; align-items: center; flex-wrap: wrap;
    padding: 14px 20px; border-bottom: 1px solid var(--linea); }
  h1 { font-size: 16px; margin: 0 12px 0 0; font-weight: 650; letter-spacing: .01em; }
  h1 small { color: var(--tenue); font-weight: 400; margin-left: 8px; }
  .filtros { display: flex; gap: 6px; flex-wrap: wrap; }
  .chip { border: 1px solid var(--linea); background: transparent; color: var(--texto); border-radius: 999px;
    padding: 4px 10px 4px 8px; cursor: pointer; font: inherit; font-size: 12px; display: flex; align-items: center; gap: 6px; }
  .chip[aria-pressed="false"] { opacity: .4; }
  .chip i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
  input[type=search] { margin-left: auto; background: var(--panel); border: 1px solid var(--linea); color: var(--texto);
    border-radius: 8px; padding: 6px 10px; font: inherit; width: 220px; }
  input[type=search]:focus-visible, .chip:focus-visible { outline: 2px solid var(--desarrollo); outline-offset: 2px; }
  #lienzo { width: 100%; height: 100%; display: block; cursor: grab; }
  #lienzo:active { cursor: grabbing; }
  aside { border-left: 1px solid var(--linea); background: var(--panel); padding: 20px; overflow: auto; }
  aside h2 { margin: 0 0 4px; font-size: 18px; }
  aside .sub { color: var(--tenue); margin: 0 0 16px; }
  dl { display: grid; grid-template-columns: 110px 1fr; gap: 6px 10px; margin: 0; }
  dt { color: var(--tenue); } dd { margin: 0; word-break: break-word; }
  .etiqueta { display: inline-block; border: 1px solid var(--linea); border-radius: 6px; padding: 1px 7px; margin: 0 4px 4px 0; font-size: 12px; }
  .aviso { color: var(--staging); }
  a { color: var(--desarrollo); }
  .resumen p { margin: 0 0 10px; color: var(--tenue); }
  .num { font-size: 28px; font-weight: 650; color: var(--texto); display: block; }
  .grid-num { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px; }
  .grupo-etq { fill: var(--tenue); font-size: 12px; letter-spacing: .08em; text-transform: uppercase; pointer-events: none; }
  .nodo text { fill: var(--texto); font-size: 11.5px; pointer-events: none; paint-order: stroke; stroke: var(--fondo); stroke-width: 4px; }
  .nodo circle { stroke: var(--fondo); stroke-width: 2px; cursor: pointer; transition: r .15s; }
  .nodo.sel circle { stroke: #fff; }
  .nodo.tenue, .arista.tenue { opacity: .12; }
  .arista { stroke: #3a4154; stroke-width: 1.2px; }
  .arista.activa { stroke: #c9cfdd; stroke-width: 1.6px; }
  @media (max-width: 800px) { body { grid-template-columns: 1fr; grid-template-rows: auto 60vh auto; } aside { border-left: 0; border-top: 1px solid var(--linea); } }
  @media (prefers-reduced-motion: reduce) { .nodo circle { transition: none; } }
</style>
</head>
<body>
<header>
  <h1>Mapa del arnés<small>${fecha}</small></h1>
  <div class="filtros" id="filtros"></div>
  <input type="search" id="buscar" placeholder="Buscar proyecto o capacidad…" aria-label="Buscar">
</header>
<svg id="lienzo" role="img" aria-label="Mapa de proyectos"></svg>
<aside id="panel" aria-live="polite"></aside>
<script>
const P = ${datos};
const COLORES = ['produccion','staging','desarrollo','idea','pausado','archivado','desconocido'];
const NOMBRES = { produccion:'Producción', staging:'Staging', desarrollo:'Desarrollo', idea:'Idea', pausado:'Pausado', archivado:'Archivado', desconocido:'Sin estado' };
const css = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
const svg = document.getElementById('lienzo'), panel = document.getElementById('panel');
const NS = 'http://www.w3.org/2000/svg';
const el = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

const visibles = new Set(COLORES.filter(e => e !== 'archivado'));
let seleccionado = null, consulta = '';

// Filtros por estado
const filtros = document.getElementById('filtros');
for (const e of COLORES) {
  const n = P.filter(p => p.estado === e).length;
  if (!n) continue;
  const b = document.createElement('button');
  b.className = 'chip'; b.setAttribute('aria-pressed', visibles.has(e));
  b.innerHTML = '<i style="background:var(--' + e + ')"></i>' + NOMBRES[e] + ' ' + n;
  b.onclick = () => { visibles.has(e) ? visibles.delete(e) : visibles.add(e); b.setAttribute('aria-pressed', visibles.has(e)); pintar(); };
  filtros.append(b);
}
document.getElementById('buscar').oninput = ev => { consulta = ev.target.value.toLowerCase().trim(); pintar(); };

// Disposición: cada grupo es una "constelación" alrededor del centro.
const grupos = [...new Set(P.map(p => p.grupo))].sort();
const nodos = P.map(p => ({ ...p, x: 0, y: 0, vx: 0, vy: 0 }));
const porSlug = Object.fromEntries(nodos.map(n => [n.slug, n]));
const aristas = [];
for (const n of nodos) for (const o of n.conecta_con) if (porSlug[o] && n.slug < o || (porSlug[o] && !porSlug[o].conecta_con.includes(n.slug))) aristas.push([n, porSlug[o]]);
const grado = {}; for (const [a, b] of aristas) { grado[a.slug] = (grado[a.slug] || 0) + 1; grado[b.slug] = (grado[b.slug] || 0) + 1; }
const radio = n => 7 + Math.min(10, (grado[n.slug] || 0) * 2.2) + (n.capacidades.length > 3 ? 2 : 0);

let W = 0, H = 0, centros = {};
function medir() {
  const r = svg.getBoundingClientRect(); W = r.width; H = r.height;
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  const R = grupos.length > 1 ? Math.min(W, H) * 0.32 : 0;
  grupos.forEach((g, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / grupos.length; centros[g] = { x: W / 2 + R * Math.cos(a), y: H / 2 + R * Math.sin(a) }; });
}
medir();
nodos.forEach((n, i) => { const c = centros[n.grupo]; n.x = c.x + Math.cos(i * 2.4) * 40; n.y = c.y + Math.sin(i * 2.4) * 40; });

function simular(pasos) {
  for (let t = 0; t < pasos; t++) {
    const alfa = 0.3 * (1 - t / pasos) + 0.02;
    for (let i = 0; i < nodos.length; i++) for (let j = i + 1; j < nodos.length; j++) {
      const a = nodos[i], b = nodos[j]; let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy || 1;
      // Distancia mínima: tamaño de los nodos + ancho de sus etiquetas (para que los nombres no se pisen).
      const min = Math.max(radio(a) + radio(b) + 40, (a.nombre.length + b.nombre.length) * 3.4 + 16);
      const f = (a.grupo === b.grupo ? 2200 : 3000) / d2;
      const d = Math.sqrt(d2); dx /= d; dy /= d;
      const empuje = d < min ? (min - d) * 0.5 : f;
      a.vx -= dx * empuje; a.vy -= dy * empuje; b.vx += dx * empuje; b.vy += dy * empuje;
    }
    for (const [a, b] of aristas) {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - 120) * 0.01;
      const f = a.grupo === b.grupo ? 0.05 : 0.008; // las conexiones entre grupos tiran poco: cada grupo se mantiene unido
      a.vx += dx / d * k * d * f; a.vy += dy / d * k * d * f; b.vx -= dx / d * k * d * f; b.vy -= dy / d * k * d * f;
    }
    for (const n of nodos) {
      const c = centros[n.grupo]; n.vx += (c.x - n.x) * 0.04; n.vy += (c.y - n.y) * 0.04;
      n.x += n.vx * alfa; n.y += n.vy * alfa; n.vx *= 0.6; n.vy *= 0.6;
      n.x = Math.max(30, Math.min(W - 30, n.x)); n.y = Math.max(30, Math.min(H - 30, n.y));
    }
  }
}
simular(400);

function coincide(n) {
  if (!consulta) return true;
  return [n.slug, n.nombre, n.hace, n.cliente, ...n.capacidades, ...n.stack].join(' ').toLowerCase().includes(consulta);
}

function pintar() {
  svg.textContent = '';
  const capaG = el('g'), capaA = el('g'), capaN = el('g');
  svg.append(capaG, capaA, capaN);
  for (const g of grupos) {
    const miembros = nodos.filter(n => n.grupo === g && visibles.has(n.estado));
    if (!miembros.length) continue;
    const top = Math.min(...miembros.map(n => n.y - radio(n))) - 18;
    const cx = miembros.reduce((s, n) => s + n.x, 0) / miembros.length;
    const t = el('text', { x: cx, y: Math.max(16, top), 'text-anchor': 'middle', class: 'grupo-etq' }); t.textContent = g + ' · ' + miembros.length; capaG.append(t);
  }
  const vecinos = new Set();
  if (seleccionado) for (const [a, b] of aristas) { if (a === seleccionado) vecinos.add(b); if (b === seleccionado) vecinos.add(a); }
  for (const [a, b] of aristas) {
    if (!visibles.has(a.estado) || !visibles.has(b.estado)) continue;
    const activa = seleccionado && (a === seleccionado || b === seleccionado);
    const l = el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'arista' + (activa ? ' activa' : '') + (seleccionado && !activa ? ' tenue' : '') });
    capaA.append(l);
  }
  for (const n of nodos) {
    if (!visibles.has(n.estado)) continue;
    const tenue = (seleccionado && n !== seleccionado && !vecinos.has(n)) || !coincide(n);
    const g = el('g', { class: 'nodo' + (n === seleccionado ? ' sel' : '') + (tenue ? ' tenue' : ''), tabindex: 0, role: 'button', 'aria-label': n.nombre + ', ' + NOMBRES[n.estado] });
    const c = el('circle', { cx: n.x, cy: n.y, r: radio(n), fill: css(n.estado) || css('desconocido') });
    if (!n.tieneFicha) { c.setAttribute('stroke', css('desconocido')); c.setAttribute('stroke-dasharray', '3 2'); }
    const t = el('text', { x: n.x, y: n.y + radio(n) + 14, 'text-anchor': 'middle' }); t.textContent = n.nombre;
    g.append(c, t);
    g.onclick = ev => { ev.stopPropagation(); seleccionado = n === seleccionado ? null : n; pintar(); detalle(); };
    g.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); g.onclick(ev); } };
    capaN.append(g);
  }
}
svg.onclick = () => { seleccionado = null; pintar(); detalle(); };

function detalle() {
  const n = seleccionado;
  if (!n) {
    const sinFicha = P.filter(p => !p.tieneFicha).length, sucios = P.filter(p => p.cambios > 0).length;
    panel.innerHTML = '<div class="resumen"><h2>Tu universo</h2><p class="sub">Haz clic en un proyecto para ver su ficha y con qué se conecta.</p>'
      + '<div class="grid-num">'
      + '<div><span class="num">' + P.filter(p => p.estado !== 'archivado').length + '</span>proyectos activos</div>'
      + '<div><span class="num">' + P.filter(p => p.estado === 'produccion').length + '</span>en producción</div>'
      + '<div><span class="num">' + aristas.length + '</span>conexiones</div>'
      + '<div><span class="num">' + grupos.length + '</span>grupos</div></div>'
      + (sinFicha ? '<p class="aviso">⚠ ' + sinFicha + ' proyecto(s) sin FICHA.md (borde discontinuo).</p>' : '')
      + (sucios ? '<p class="aviso">⚠ ' + sucios + ' proyecto(s) con cambios sin commit.</p>' : '') + '</div>';
    return;
  }
  const etqs = a => a.length ? a.map(x => '<span class="etiqueta">' + esc(x) + '</span>').join('') : '<span style="color:var(--tenue)">—</span>';
  const enlace = u => u ? (/^https?:\\/\\//.test(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a>' : esc(u)) : '—';
  panel.innerHTML = '<h2>' + esc(n.nombre) + '</h2><p class="sub">' + esc(n.hace || (n.tieneFicha ? '' : 'Sin FICHA.md: pide a Claude que la cree.')) + '</p>'
    + '<dl>'
    + '<dt>Estado</dt><dd><span class="etiqueta" style="border-color:var(--' + n.estado + ')">' + NOMBRES[n.estado] + '</span></dd>'
    + '<dt>Carpeta</dt><dd>proyectos/' + esc(n.slug) + '</dd>'
    + '<dt>Grupo</dt><dd>' + esc(n.grupo) + '</dd>'
    + (n.cliente ? '<dt>Cliente</dt><dd>' + esc(n.cliente) + '</dd>' : '')
    + '<dt>Corre en</dt><dd>' + esc(n.donde_corre || '—') + '</dd>'
    + '<dt>URL</dt><dd>' + enlace(n.url) + '</dd>'
    + '<dt>Repo</dt><dd>' + enlace(n.repo) + '</dd>'
    + '<dt>Stack</dt><dd>' + etqs(n.stack) + '</dd>'
    + '<dt>Sabe hacer</dt><dd>' + etqs(n.capacidades) + '</dd>'
    + '<dt>Conecta con</dt><dd>' + etqs(n.conecta_con) + '</dd>'
    + '<dt>Actividad</dt><dd>' + esc(n.ultimaActividad || '—') + (n.cambios ? ' <span class="aviso">· ' + n.cambios + ' cambios sin commit</span>' : '') + '</dd>'
    + '<dt>Ficha</dt><dd>' + esc(n.actualizado || '—') + '</dd>'
    + '</dl>';
}

addEventListener('resize', () => { medir(); simular(120); pintar(); });
pintar(); detalle();
</script>
</body>
</html>
`;
}
