// Prueba el motor de hockey con partidos al azar: npm run probar-hockey
import { ANCHO, LARGO, Partido } from '../src/lib/escenas/hockey.ts';
const azar = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const n = Number(process.argv[2] ?? 40);
const fallas = [];
let [g1, g2, sin] = [0, 0, 0];
for (let i = 1; i <= n; i++) {
  const p = new Partido(azar(i));
  let ultimo = 0;
  let peor = 0;
  let goles = 0;
  for (let k = 0; k < 120 * 120; k++) {
    p.paso(1 / 120);
    const { x, y } = p.disco;
    if (!Number.isFinite(x + y) || Math.abs(x) > LARGO + 1 || Math.abs(y) > ANCHO + 1) { fallas.push(`${i}: el disco sale de la cancha`); break; }
    if (p.jugadores.some((j) => !Number.isFinite(j.x + j.y + j.a))) { fallas.push(`${i}: posición inválida`); break; }
    const g = p.marcador.src + p.marcador.rival;
    if (g !== goles) [goles, ultimo] = [g, k];
    peor = Math.max(peor, k - ultimo);
  }
  g1 += p.marcador.src;
  g2 += p.marcador.rival;
  sin = Math.max(sin, peor / 120);
}
console.log(`${n} partidos de 2 min · goles por minuto ${((g1 + g2) / n / 2).toFixed(1)} · SRC ${g1}, rival ${g2} · mayor espera sin gol ${sin.toFixed(0)} s`);
if ((g1 + g2) / n / 2 < 2) fallas.push('casi no hay goles');
if (fallas.length) {
  console.error(`✗ ${fallas.length} fallas:\n${fallas.slice(0, 10).join('\n')}`);
  process.exit(1);
}
console.log('✓ Sin fallas');
