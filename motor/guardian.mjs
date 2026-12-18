// El guardián: revisa todo el arnés y escribe un informe en estado/informes/.
// Uso: node motor/guardian.mjs [--silencioso]
// Pensado para ejecutarse cada mañana (ver motor/programar.mjs). No necesita a Claude.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESTADO, PROYECTOS, RAIZ, archivos, asegurarDir, buscarSecretos, esArchivoDeSecretos, git, hoy, leer } from './lib.mjs';
import { indexar } from './indexar.mjs';

const DIAS_INACTIVO = 60;
const NOMBRE_CREDENCIAL = /(clave|contrase(ñ|n)a|password|passwd|secret|token(?!s)|credencial|credential|api[-_]?key)/i;
const EXT_DATOS = /(\.(txt|json|key|pem|csv|ini|cfg|conf|ya?ml|xml|p12|pfx|kdbx)|^[^.]+)$/i;
const EXT_TEXTO = /\.(m?[jt]sx?|cjs|py|rb|go|php|java|cs|rs|json|ya?ml|toml|ini|cfg|conf|sh|ps1|html|vue|svelte|astro|sql|md|txt|env\..*|properties|xml|tf)$/i;

function dias(desde) {
  if (!desde) return null;
  return Math.floor((Date.now() - new Date(desde).getTime()) / 86400000);
}

function secretosEnProyecto(slug) {
  const dir = path.join(PROYECTOS, slug);
  const hallazgos = [];
  const esGit = fs.existsSync(path.join(dir, '.git'));
  const ignorado = rel => git(dir, ['check-ignore', '-q', rel]) !== null;
  for (const f of archivos(dir, 3000)) {
    const base = path.basename(f);
    const rel = path.relative(dir, f).split(path.sep).join('/');
    // Un archivo cuyo NOMBRE dice que guarda una credencial, dentro de git y sin ignorar.
    if (esGit && NOMBRE_CREDENCIAL.test(base) && EXT_DATOS.test(base) && !esArchivoDeSecretos(rel) && !ignorado(rel)) {
      hallazgos.push({ archivo: rel, tipo: 'nombre-credencial' });
      continue;
    }
    if (!EXT_TEXTO.test(base) && !base.startsWith('.env')) continue;
    if (esArchivoDeSecretos(rel)) {
      // Un .env (o secrets/) está bien… siempre que git lo ignore.
      if (esGit && !ignorado(rel)) hallazgos.push({ archivo: rel, tipo: '.env NO ignorado por git' });
      continue;
    }
    try { if (fs.statSync(f).size > 512 * 1024) continue; } catch { continue; }
    for (const h of buscarSecretos(leer(f))) hallazgos.push({ archivo: rel, tipo: h.tipo });
  }
  return hallazgos;
}

export function revisar() {
  const proyectos = indexar();
  const slugs = new Set(proyectos.map(p => p.slug));
  const urgente = [], decidir = [], mantenimiento = [];

  for (const p of proyectos) {
    if (p.estado === 'archivado') continue;
    const sec = secretosEnProyecto(p.slug);
    for (const s of sec) {
      urgente.push(s.tipo === 'nombre-credencial'
        ? `**${p.slug}**: \`${s.archivo}\` parece guardar una credencial y git no lo ignora: el próximo \`git add\` lo subiría. Añádelo a .gitignore (o guárdalo fuera del proyecto).`
        : s.tipo.startsWith('.env')
        ?`**${p.slug}**: \`${s.archivo}\` no está en .gitignore. Añádelo antes del próximo commit (si ya se subió: \`git rm --cached ${s.archivo}\` y rota las claves).`
        : `**${p.slug}**: ${s.tipo} en \`${s.archivo}\`. Muévelo a \`.env\` y rota la clave si ya se subió a GitHub.`);
    }

    if (!p.tieneFicha) mantenimiento.push(`**${p.slug}**: no tiene ficha (\`${p.rutaFicha}\`). Pide a Claude: "crea la ficha de ${p.slug}".`);
    else {
      const faltan = ['hace', 'estado'].filter(k => !p[k] || p[k] === 'desconocido');
      if (faltan.length) mantenimiento.push(`**${p.slug}**: a la ficha le falta ${faltan.join(' y ')}.`);
      if (p.actualizado && p.ultimaActividad && p.ultimaActividad > p.actualizado && dias(p.actualizado) > 14) {
        mantenimiento.push(`**${p.slug}**: ha tenido actividad (${p.ultimaActividad}) desde que se actualizó la ficha (${p.actualizado}). Revisa la ficha.`);
      }
    }
    for (const c of p.conecta_con) if (!slugs.has(c)) mantenimiento.push(`**${p.slug}**: conecta con "${c}", que no existe en proyectos/.`);

    if (p.git?.cambiosSinCommit) {
      const d = dias(p.ultimaActividad);
      const txt = `**${p.slug}**: ${p.git.cambiosSinCommit} archivo(s) sin commit en la rama \`${p.git.rama}\``;
      (d !== null && d > 3 ? decidir : mantenimiento).push(txt + (d !== null && d > 3 ? ` desde hace ${d} días. ¿Commit o descartar?` : '.'));
    }
    if (p.git && !p.git.remoto && ['produccion', 'staging'].includes(p.estado)) {
      urgente.push(`**${p.slug}**: está en ${p.estado} pero no tiene repositorio remoto. Si se rompe el ordenador, se pierde.`);
    }
    if (['produccion', 'staging'].includes(p.estado) && !p.url) mantenimiento.push(`**${p.slug}**: está en ${p.estado} pero la ficha no tiene URL.`);
    if (!p.git && ['desarrollo', 'staging', 'produccion'].includes(p.estado)) mantenimiento.push(`**${p.slug}**: no usa git. Ejecuta \`git init\` para no perder cambios.`);

    const d = dias(p.ultimaActividad);
    if (d !== null && d > DIAS_INACTIVO && !['produccion', 'pausado'].includes(p.estado)) {
      decidir.push(`**${p.slug}**: sin actividad desde hace ${d} días (estado: ${p.estado}). ¿Pausar o archivar?`);
    }
  }

  const porCap = {};
  for (const p of proyectos.filter(x => x.estado !== 'archivado')) for (const c of p.capacidades) (porCap[c.toLowerCase()] ||= []).push(p.slug);
  for (const [c, s] of Object.entries(porCap)) if (s.length > 1) decidir.push(`"${c}" está en ${s.join(', ')}. ¿Extraerlo a un módulo compartido?`);

  return { proyectos, urgente, decidir, mantenimiento };
}

export function informe({ proyectos, urgente, decidir, mantenimiento }) {
  const conteo = {};
  for (const p of proyectos) conteo[p.estado] = (conteo[p.estado] || 0) + 1;
  const sec = (titulo, arr, vacio) => [`## ${titulo}`, '', ...(arr.length ? arr.map(x => `- ${x}`) : [`_${vacio}_`]), ''];
  return [
    `# Informe del guardián — ${hoy()}`, '',
    `${proyectos.length} proyectos: ` + Object.entries(conteo).map(([k, v]) => `${v} ${k}`).join(', ') + '.', '',
    ...sec('🔴 Urgente', urgente, 'Nada urgente.'),
    ...sec('🟡 Necesita tu decisión', decidir, 'Nada que decidir.'),
    ...sec('🔧 Mantenimiento (Claude lo puede hacer solo)', mantenimiento, 'Todo en orden.'),
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = revisar();
  const texto = informe(r);
  const dir = asegurarDir(path.join(ESTADO, 'informes'));
  const archivo = path.join(dir, `guardian-${hoy()}.md`);
  fs.writeFileSync(archivo, texto);
  fs.writeFileSync(path.join(ESTADO, 'ULTIMO-INFORME.md'), texto);
  if (!process.argv.includes('--silencioso')) console.log(texto);
  console.log(`\nInforme guardado en ${path.relative(RAIZ, archivo)}`);
}
