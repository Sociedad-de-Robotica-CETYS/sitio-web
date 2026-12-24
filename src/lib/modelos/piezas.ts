// Piezas para armar modelos: caras, cajas, cilindros y barras. Milímetros: x al frente, y a la izquierda, z arriba.
import type { Cara, RGB, V3 } from '../escenas/3d';

export const centro = (v: readonly V3[]): V3 => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i]!, 0) / v.length) as unknown as V3;
/** Cara plana a partir de sus vértices; la normal sale del sentido en que se listan. */
export const cara = (v: readonly V3[], color: RGB, extra: Partial<Cara> = {}): Cara => {
  const n = [0, 0, 0];
  v.forEach((a, i) => {
    const b = v[(i + 1) % v.length]!;
    n[0]! += (a[1] - b[1]) * (a[2] + b[2]);
    n[1]! += (a[2] - b[2]) * (a[0] + b[0]);
    n[2]! += (a[0] - b[0]) * (a[1] + b[1]);
  });
  const l = Math.hypot(...n) || 1;
  return { v: [v], n: [n[0]! / l, n[1]! / l, n[2]! / l], m: centro(v), color, ...extra };
};
/** Igual, con los vértices al revés: para paredes que se ven por dentro. */
export const caraInterior = (v: readonly V3[], color: RGB) => cara([...v].reverse(), color);
export const placa = (x0: number, x1: number, y0: number, y1: number, z: number, color: RGB, extra?: Partial<Cara>) =>
  cara([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color, extra);
export const caja = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: RGB, tapa: RGB = color): Cara[] => [
  placa(x0, x1, y0, y1, z1, tapa),
  cara([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], color),
  cara([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], color),
  cara([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], color),
  cara([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], color),
];
/** Cilindro con eje a lo ancho del robot: llantas, rines y motores. Las dos últimas caras son sus tapas (y1 y y0). */
export const cilindro = (x: number, z: number, y0: number, y1: number, r: number, color: RGB, tapa: RGB = color, lados = 18): Cara[] => {
  const en = (i: number, y: number): V3 => [x + r * Math.cos((i / lados) * 2 * Math.PI), y, z + r * Math.sin((i / lados) * 2 * Math.PI)];
  const giro = Array.from({ length: lados }, (_, i) => i);
  return [
    ...giro.map((i) => cara([en(i, y0), en(i, y1), en(i + 1, y1), en(i + 1, y0)], color)),
    cara(giro.map((i) => en(-i, y1)), tapa),
    cara(giro.map((i) => en(i, y0)), tapa),
  ];
};
/** Cilindro parado. */
export const disco = (x: number, y: number, z0: number, z1: number, r: number, color: RGB, tapa: RGB = color, lados = 20): Cara[] => {
  const en = (i: number, z: number): V3 => [x + r * Math.cos((i / lados) * 2 * Math.PI), y + r * Math.sin((i / lados) * 2 * Math.PI), z];
  const giro = Array.from({ length: lados }, (_, i) => i);
  return [...giro.map((i) => cara([en(i, z0), en(i + 1, z0), en(i + 1, z1), en(i, z1)], color)), cara(giro.map((i) => en(i, z1)), tapa)];
};
/** Barra cuadrada entre dos puntos: postes, banderas, cables gruesos. */
export const barra = (a: V3, b: V3, r: number, color: RGB): Cara[] => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const e: V3 = [d[0]! / l, d[1]! / l, d[2]! / l];
  const g: V3 = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const c = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const u0 = c(e, g);
  const lu = Math.hypot(...u0);
  const u: V3 = [u0[0] / lu, u0[1] / lu, u0[2] / lu];
  const w = c(e, u);
  const en = (p: V3, i: number): V3 => {
    const [s, t] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4]!;
    return [0, 1, 2].map((k) => p[k]! + (u[k]! * s! + w[k]! * t!) * r) as unknown as V3;
  };
  return [...[0, 1, 2, 3].map((i) => cara([en(a, i), en(a, i + 1), en(b, i + 1), en(b, i)], color)), cara([0, 1, 2, 3].map((i) => en(b, i)), color)];
};
/** Prisma parado a partir de un contorno antihorario visto desde arriba. */
export const prisma = (contorno: readonly (readonly [number, number])[], z0: number, z1: number, color: RGB, tapa: RGB = color): Cara[] => [
  cara(contorno.map(([x, y]) => [x, y, z1] as const), tapa),
  ...contorno.map(([x, y], i) => {
    const [x2, y2] = contorno[(i + 1) % contorno.length]!;
    return cara([[x, y, z0], [x2, y2, z0], [x2, y2, z1], [x, y, z1]], color);
  }),
];
export const mover = (c: Cara, dx: number, dy: number, dz: number): Cara => {
  const s = (p: V3): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];
  return { ...c, v: c.v.map((l) => l.map(s)), m: s(c.m) };
};
/** Copia del otro lado del robot. */
export const espejo = (c: Cara): Cara => {
  const s = (p: V3): V3 => [p[0], -p[1], p[2]];
  return { ...c, v: c.v.map((l) => [...l].reverse().map(s)), n: s(c.n), m: s(c.m) };
};
export const par = (cs: readonly Cara[]): Cara[] => [...cs, ...cs.map(espejo)];
