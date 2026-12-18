// Programa al guardián para que revise el arnés cada día.
// Uso:  node motor/programar.mjs [HH:MM]      → programa (por defecto 09:00)
//       node motor/programar.mjs --quitar     → elimina la tarea
// Windows: Programador de tareas (schtasks). macOS/Linux: crontab del usuario.
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAIZ } from './lib.mjs';

const NOMBRE = 'Arnes-Guardian';
const MARCA = '# arnes-guardian';
const guardian = path.join(RAIZ, 'motor', 'guardian.mjs');
const node = process.execPath;
const quitar = process.argv.includes('--quitar');
const hora = process.argv.slice(2).find(a => /^\d{1,2}:\d{2}$/.test(a)) || '09:00';
const [hh, mm] = hora.split(':').map(Number);
const hora24 = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

function run(cmd, args, input) {
  return execFileSync(cmd, args, { encoding: 'utf8', input, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
}

try {
  if (process.platform === 'win32') {
    if (quitar) {
      run('schtasks', ['/Delete', '/TN', NOMBRE, '/F']);
      console.log(`Tarea "${NOMBRE}" eliminada.`);
    } else {
      run('schtasks', ['/Create', '/SC', 'DAILY', '/TN', NOMBRE, '/ST', hora24, '/F',
        '/TR', `"${node}" "${guardian}" --silencioso`]);
      console.log(`Listo: el guardián revisará el arnés cada día a las ${hora24} (tarea "${NOMBRE}").`);
      console.log('Si el ordenador está apagado a esa hora, se salta ese día. Verlo: schtasks /Query /TN ' + NOMBRE);
    }
  } else {
    let actual = '';
    try { actual = run('crontab', ['-l']); } catch { /* sin crontab todavía */ }
    const sin = actual.split('\n').filter(l => l && !l.includes(MARCA));
    if (!quitar) sin.push(`${mm} ${hh} * * * "${node}" "${guardian}" --silencioso ${MARCA}`);
    run('crontab', ['-'], sin.join('\n') + '\n');
    console.log(quitar ? 'Tarea del guardián eliminada del crontab.' : `Listo: el guardián revisará el arnés cada día a las ${hora24} (crontab).`);
  }
} catch (e) {
  console.error('No se pudo programar la tarea:', (e.stderr || e.message || '').toString().trim());
  process.exit(1);
}
