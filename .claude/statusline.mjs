// Barra de estado del arnés: modelo, contexto usado, coste estimado y un consejo cuando toca.
// Claude Code la ejecuta y le pasa por stdin un JSON con los datos de la sesión.
// Ejemplo:  Sonnet · ctx ▓▓▓▓░░░░░░ 42% · $0.31 · 5h 18%  → /compact pronto
let entrada = '';
process.stdin.on('data', c => (entrada += c));
process.stdin.on('end', () => {
  let d = {};
  try { d = JSON.parse(entrada || '{}'); } catch { /* sin datos: barra mínima */ }
  const pct = Math.round(d.context_window?.used_percentage ?? 0);
  const llenos = Math.min(10, Math.floor(pct / 10));
  const barra = '▓'.repeat(llenos) + '░'.repeat(10 - llenos);
  const partes = [d.model?.display_name || 'Claude', `ctx ${barra} ${pct}%`];
  const coste = d.cost?.total_cost_usd;
  if (typeof coste === 'number') partes.push(`$${coste.toFixed(2)}`);
  const cinco = d.rate_limits?.five_hour?.used_percentage;
  if (typeof cinco === 'number') partes.push(`5h ${Math.round(cinco)}%`);
  let consejo = '';
  if (pct >= 80) consejo = '  → /clear si cambias de tarea, o /compact';
  else if (pct >= 60) consejo = '  → /compact pronto';
  process.stdout.write(partes.join(' · ') + consejo);
});
