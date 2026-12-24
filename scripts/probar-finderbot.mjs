// Prueba la simulación de FinderBot con cientos de corridas al azar: npm run probar-finderbot
import { CORRIDA_UTT } from '../src/lib/escenas/finderbot-utt.ts';
import { Corrida, CONTORNO, LIMITE, PASO_LIBRE, PISTA, VASOS } from '../src/lib/escenas/finderbot.ts';

const corridas = Number(process.argv[2] ?? 500);
const desde = Number(process.argv[3] ?? 1);
const azar = (semilla) => () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const tiempos = [];
const fallas = [];
let lejos = 0;
for (let n = desde; n < desde + corridas; n++) {
  const c = new Corrida(azar(n));
  if (c.vasos.length !== VASOS) fallas.push(`${n}: ${c.vasos.length} vasos`);
  while (c.fase !== 'fin') {
    const antes = c.robot.x;
    c.paso(1 / 120);
    const { x, y, a } = c.robot;
    // Reglamento 6.12: no puede atravesar las líneas del centro, solo pasar por el hueco. Los sensores van a 35 mm
    // del centro: hasta ahí, la punta de la línea queda entre los dos y el robot no la atraviesa completa.
    if (antes * x < 0 && Math.abs(y) > PASO_LIBRE + 35) { fallas.push(`${n}: atraviesa una línea en y = ${Math.round(y)} a los ${c.tiempo.toFixed(1)} s`); break; }
    const esquinas = CONTORNO.map(([px, py]) => Math.max(Math.abs(x + px * Math.cos(a) - py * Math.sin(a)), Math.abs(y + px * Math.sin(a) + py * Math.cos(a))));
    // Reglamento: el robot no puede salir. Tampoco puede quedar su centro cerca de la orilla.
    if (Math.max(Math.abs(x), Math.abs(y)) > PISTA - 25) { fallas.push(`${n}: el robot se cae a los ${c.tiempo.toFixed(1)} s`); break; }
    if (c.vasos.some((v) => !Number.isFinite(v.x + v.y + v.z + v.giro))) { fallas.push(`${n}: posición inválida`); break; }
    lejos = Math.max(lejos, ...esquinas);
  }
  if (!c.limpia) fallas.push(`${n}: ${c.fuera}/${VASOS} vasos en ${LIMITE} s`);
  // Los vasos terminan quietos, en el piso y cerca de la pista.
  for (let i = 0; i < 600; i++) c.paso(1 / 120);
  for (const v of c.vasos) {
    if (v.estado !== 'piso' && c.limpia) fallas.push(`${n}: un vaso no llegó al piso`);
    if (Math.max(Math.abs(v.x), Math.abs(v.y)) > 960) fallas.push(`${n}: un vaso quedó a ${Math.round(Math.max(Math.abs(v.x), Math.abs(v.y)))} mm`);
  }
  tiempos.push(c.tiempo);
  if (!c.regresar() || c.fuera !== VASOS - 1 || c.fase === 'fin') fallas.push(`${n}: no regresa el vaso`);
}
// La corrida grabada en la UTT: 14 vasos en 18 segundos, sin caerse.
const utt = new Corrida(azar(1), CORRIDA_UTT);
while (utt.fase !== 'fin' && utt.grabada) utt.paso(1 / 120);
console.log(`Corrida de la UTT: ${utt.fuera} vasos en ${utt.tiempo.toFixed(1)} s`);
if (!utt.limpia || Math.abs(utt.tiempo - 18) > 0.6) fallas.push('la corrida de la UTT no coincide con el video');

tiempos.sort((a, b) => a - b);
const p = (q) => tiempos[Math.floor((tiempos.length - 1) * q)].toFixed(1);
console.log(`${corridas} corridas · tiempo mínimo ${p(0)} s, mediana ${p(0.5)} s, p95 ${p(0.95)} s, máximo ${p(1)} s · el robot asoma ${Math.round(lejos - PISTA)} mm como máximo`);
if (fallas.length) {
  console.error(`✗ ${fallas.length} fallas:\n${fallas.slice(0, 15).join('\n')}`);
  process.exit(1);
}
console.log('✓ Sin fallas');
