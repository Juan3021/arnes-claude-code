// Enlaza al arnés un proyecto que vive en otra carpeta, SIN moverlo ni copiarlo.
// Uso:  node motor/enlazar.mjs "<ruta del proyecto>" [slug]
//       node motor/enlazar.mjs --quitar <slug>      (quita solo el enlace; el proyecto no se toca)
// Crea proyectos/<slug> como junction (Windows) o symlink (macOS/Linux) y una ficha vacía en
// fichas/<slug>.md, para no escribir nada dentro del proyecto original.
import fs from 'node:fs';
import path from 'node:path';
import { FICHAS, PROYECTOS, RAIZ, asegurarDir, esEnlazado, hoy } from './lib.mjs';
import { indexar } from './indexar.mjs';

const args = process.argv.slice(2);
const slugDe = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

if (args[0] === '--quitar') {
  const slug = args[1];
  if (!slug || !esEnlazado(slug)) { console.error(`"${slug}" no es un proyecto enlazado.`); process.exit(1); }
  fs.unlinkSync(path.join(PROYECTOS, slug)); // borra el enlace, nunca el contenido
  console.log(`Enlace "${slug}" quitado. El proyecto original sigue intacto. Su ficha sigue en fichas/${slug}.md.`);
  indexar();
  process.exit(0);
}

const origen = args[0] && path.resolve(args[0]);
if (!origen || !fs.existsSync(origen) || !fs.statSync(origen).isDirectory()) {
  console.error('Uso: node motor/enlazar.mjs "<ruta del proyecto>" [slug]');
  process.exit(1);
}
if (path.relative(RAIZ, origen) === '' || !path.relative(RAIZ, origen).startsWith('..')) {
  console.error('Esa carpeta ya está dentro del arnés.');
  process.exit(1);
}
const slug = slugDe(args[1] || path.basename(origen));
const destino = path.join(asegurarDir(PROYECTOS), slug);
if (fs.existsSync(destino) || esEnlazado(slug)) { console.error(`Ya existe proyectos/${slug}. Elige otro nombre: node motor/enlazar.mjs "${args[0]}" otro-nombre`); process.exit(1); }

fs.symlinkSync(origen, destino, 'junction');
const ficha = path.join(asegurarDir(FICHAS), `${slug}.md`);
if (!fs.existsSync(ficha)) {
  const plantilla = fs.readFileSync(path.join(PROYECTOS, '_plantilla', 'FICHA.md'), 'utf8')
    .replace(/^nombre: .*$/m, `nombre: ${path.basename(origen)}`)
    .replace(/^actualizado: .*$/m, `actualizado: ${hoy()}`);
  fs.writeFileSync(ficha, plantilla);
}
indexar();
console.log(`Enlazado: proyectos/${slug} → ${origen}`);
console.log(`Ficha: fichas/${slug}.md (pide a Claude: "crea la ficha de ${slug}")`);
