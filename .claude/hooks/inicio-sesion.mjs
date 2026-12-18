// Hook SessionStart: da a Claude el contexto de TODO el negocio al empezar cada sesión.
// - Regenera el índice y el mapa.
// - Inyecta el índice compacto, lo último de la bitácora y el último informe del guardián.
// - Registra la sesión y avisa si hay otra abierta en el mismo proyecto.
import fs from 'node:fs';
import path from 'node:path';
import { ESTADO, asegurarDir, leer, leerEntradaHook, proyectoDe } from '../../motor/lib.mjs';
import { indexar, textoIndice } from '../../motor/indexar.mjs';

const HORAS_SESION_VIVA = 8;
// Presupuesto del índice que se inyecta (≈ 4 caracteres por token). Por encima, se resume:
// así el arnés cuesta lo mismo con 5 proyectos que con 100.
const PRESUPUESTO_INDICE = 6000;
const MAX_ENTRADA_BITACORA = 500;

function ultimasEntradasBitacora(slug, max = 3) {
  const dir = path.join(ESTADO, 'bitacora');
  if (!fs.existsSync(dir)) return [];
  const meses = fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort().reverse().slice(0, 3);
  const entradas = [];
  for (const m of meses) {
    const bloques = (leer(path.join(dir, m)) || '').split(/\n(?=### )/).filter(b => b.startsWith('### '));
    entradas.push(...bloques.reverse());
  }
  const filtradas = (slug ? entradas.filter(e => e.split('\n')[0].includes(`· ${slug} ·`)) : entradas)
    .filter(e => !e.includes('Sin cambios en archivos.')); // las sesiones sin cambios no aportan contexto
  return filtradas.slice(0, max).map(e => { e = e.trim(); return e.length > MAX_ENTRADA_BITACORA ? e.slice(0, MAX_ENTRADA_BITACORA) + '…' : e; });
}

function registrarSesion(entrada, slug) {
  const dir = asegurarDir(path.join(ESTADO, 'sesiones'));
  const ahora = Date.now();
  const otras = [];
  for (const f of fs.readdirSync(dir)) {
    const ruta = path.join(dir, f);
    let s; try { s = JSON.parse(fs.readFileSync(ruta, 'utf8')); } catch { continue; }
    if (ahora - s.inicio > HORAS_SESION_VIVA * 3600000) { fs.rmSync(ruta, { force: true }); continue; }
    if (s.id !== entrada.session_id && s.proyecto === slug) otras.push(s);
  }
  if (entrada.session_id) {
    fs.writeFileSync(path.join(dir, `${entrada.session_id}.json`),
      JSON.stringify({ id: entrada.session_id, proyecto: slug, cwd: entrada.cwd, inicio: ahora }));
  }
  return otras;
}

const entrada = await leerEntradaHook();
try {
  const slug = proyectoDe(entrada.cwd);
  const proyectos = indexar();
  const otras = registrarSesion(entrada, slug);

  const partes = ['# Contexto del arnés (generado al iniciar la sesión)', ''];
  if (slug) {
    const p = proyectos.find(x => x.slug === slug);
    partes.push(`Estás trabajando en el proyecto **${slug}**` + (p?.hace ? `: ${p.hace.replace(/[.!?]?$/, '.')}` : '.') +
      (p?.conecta_con?.length ? ` Se conecta con: ${p.conecta_con.join(', ')}.` : ''), '');
  }
  if (otras.length) {
    partes.push(`⚠ AVISO: hay ${otras.length} otra(s) sesión(es) de Claude abiertas en ${slug ? `el proyecto ${slug}` : 'la raíz del arnés'} (desde las ` +
      otras.map(s => new Date(s.inicio).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })).join(', ') +
      '). Díselo al usuario antes de editar archivos, para que no os piséis.', '');
  }
  const foco = slug ? [slug, ...(proyectos.find(x => x.slug === slug)?.conecta_con || [])] : [];
  let indice = textoIndice(proyectos, { compacto: true });
  if (indice.length > PRESUPUESTO_INDICE) indice = textoIndice(proyectos, { mini: true, foco });
  if (indice.length > PRESUPUESTO_INDICE) indice = indice.slice(0, PRESUPUESTO_INDICE).replace(/\n[^\n]*$/, '') + '\n- …';
  if (indice.length > PRESUPUESTO_INDICE - 1000 || indice.endsWith('…')) indice += '\n(Resumido. Detalle completo en estado/INDICE.md: léelo solo con Grep o por partes.)';
  partes.push('## Proyectos', indice);

  const bit = ultimasEntradasBitacora(slug);
  if (bit.length) partes.push('## Últimas sesiones' + (slug ? ` en ${slug}` : ''), ...bit, '');

  const informe = leer(path.join(ESTADO, 'ULTIMO-INFORME.md'));
  if (informe) {
    const urgente = informe.match(/## 🔴 Urgente\n\n([\s\S]*?)\n## /)?.[1]?.trim();
    if (urgente && !urgente.startsWith('_')) partes.push('## Urgente según el guardián', urgente, '');
  }

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: partes.join('\n') },
  }));
} catch (e) {
  // Un fallo del arnés nunca debe impedir trabajar.
  process.stderr.write(`arnés: no se pudo preparar el contexto (${e.message})\n`);
}
process.exit(0);
