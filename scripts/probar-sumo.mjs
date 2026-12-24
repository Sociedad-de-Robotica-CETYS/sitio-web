// Prueba el motor de sumo con cientos de peleas al azar: npm run probar-sumo
import { Combate, RING } from '../src/lib/escenas/sumo.ts';
import { PELEA_UTT } from '../src/lib/escenas/sumo-utt.ts';
const azar = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const n = Number(process.argv[2] ?? 400);
const fallas = [];
const duran = [];
let src = 0;
let solo = 0;
for (let i = 1; i <= n; i++) {
  const c = new Combate(azar(i));
  let t = 0;
  let pelea = 0;
  let toco = false;
  while (c.fase !== 'gana' && t < 60) {
    c.paso(1 / 120);
    t += 1 / 120;
    if (c.fase === 'pelea') pelea += 1 / 120;
    toco ||= !!c.golpe;
    for (const l of [c.src, c.rival]) if (!Number.isFinite(l.x + l.y + l.a + l.z + l.cabeceo)) fallas.push(`${i}: posición inválida`);
  }
  if (t >= 60) fallas.push(`${i}: nadie gana en un minuto`);
  if (!toco) solo++;
  duran.push(pelea);
  if (c.ganador === 'src') src++;
  // Debe encadenar otra pelea sin quedarse atorado.
  let otra = false;
  for (let k = 0; k < 480; k++) {
    c.paso(1 / 120);
    otra ||= c.fase === 'pelea';
  }
  if (!otra) fallas.push(`${i}: no empieza otra pelea`);
}
duran.sort((a, b) => a - b);
const p = (q) => duran[Math.floor((n - 1) * q)].toFixed(1);
console.log(`${n} peleas · duran ${p(0.05)} a ${p(0.95)} s, mediana ${p(0.5)}, máximo ${p(1)} · la SRC gana ${Math.round((src / n) * 100)}% · ${solo} terminan sin tocarse`);
const u = new Combate(azar(1), PELEA_UTT);
let t = 0;
while (u.fase !== 'gana' && t < 9) { u.paso(1 / 120); t += 1 / 120; }
console.log(`Pelea de la UTT: gana ${u.ganador} a los ${(t - 0.8).toFixed(1)} s, rival a ${Math.round(Math.hypot(u.rival.x, u.rival.y))} mm (orilla ${RING})`);
if (u.ganador !== 'src' || Math.hypot(u.rival.x, u.rival.y) < RING) fallas.push('la pelea de la UTT no termina como en el video');
if (solo > n * 0.05) fallas.push('demasiadas peleas sin contacto');
if (fallas.length) {
  console.error(`✗ ${fallas.length} fallas:\n${fallas.slice(0, 10).join('\n')}`);
  process.exit(1);
}
console.log('✓ Sin fallas');
