// Modelo 3D de Peque Lolazo MK3 para la simulación.
// El casco (robot-casco.json) sale del CAD real del robot: solo la forma exterior, redondeada a medio milímetro.
// Lo que el CAD no trae (tarjeta, motores, rines, llantas, batería, cables, sensor y cuchilla) está hecho aquí, colocado
// según los postes y huecos del modelo y las fotos del Torneo Nacional 2026.
// Milímetros: x al frente, y a la izquierda, z hacia arriba (0 = pista).
import casco from './robot-casco.json';

type V3 = readonly [number, number, number];
type RGB = readonly [number, number, number];
export interface Cara {
  /** Contorno (antihorario visto desde afuera) y, si tiene, sus huecos. */
  v: readonly (readonly V3[])[];
  n: V3;
  /** Centro, para ordenar por distancia. */
  m: V3;
  color: RGB;
  /** Se ilumina según lo que hace el robot. */
  led?: boolean;
}

/** Radio de la llanta y altura del eje sobre la base del CAD: juntos dicen a qué altura queda la base sobre la pista. */
const [LLANTA, RIN, EJE] = [13.5, 9.6, 9.9];
const SUBE = LLANTA - EJE;

const NEGRO: RGB = [46, 51, 58];
const HULE: RGB = [30, 33, 37];
const METAL: RGB = [186, 197, 208];
const PLATA: RGB = [168, 176, 184];

const centro = (v: readonly V3[]): V3 => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i]!, 0) / v.length) as unknown as V3;
/** Cara plana a partir de sus vértices; la normal sale del sentido en que se listan. */
const cara = (v: V3[], color: RGB, extra: Partial<Cara> = {}): Cara => {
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
const caraInterior = (v: V3[], color: RGB) => cara([...v].reverse(), color);
const placa = (x0: number, x1: number, y0: number, y1: number, z: number, color: RGB, extra?: Partial<Cara>) =>
  cara([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color, extra);
const caja = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: RGB, tapa: RGB = color): Cara[] => [
  placa(x0, x1, y0, y1, z1, tapa),
  cara([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], color),
  cara([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], color),
  cara([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], color),
  cara([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], color),
];
/** Cilindro con eje a lo ancho del robot: llantas, rines y motores. */
const cilindro = (x: number, z: number, y0: number, y1: number, r: number, color: RGB, tapa: RGB = color, lados = 18): Cara[] => {
  const en = (i: number, y: number, rr = r): V3 => [x + rr * Math.cos((i / lados) * 2 * Math.PI), y, z + rr * Math.sin((i / lados) * 2 * Math.PI)];
  const giro = Array.from({ length: lados }, (_, i) => i);
  return [
    ...giro.map((i) => cara([en(i, y0), en(i, y1), en(i + 1, y1), en(i + 1, y0)], color)),
    cara(giro.map((i) => en(-i, y1)), tapa),
    cara(giro.map((i) => en(i, y0)), tapa),
  ];
};
const sube = (c: Cara): Cara => {
  const s = (p: V3): V3 => [p[0], p[1], p[2] + SUBE];
  return { ...c, v: c.v.map((l) => l.map(s)), m: s(c.m) };
};
const espejo = (c: Cara): Cara => {
  const s = (p: V3): V3 => [p[0], -p[1], p[2]];
  return { ...c, v: c.v.map((l) => [...l].reverse().map(s)), n: s(c.n), m: s(c.m) };
};

// --- Lo que sale del CAD
const delCad = (c: { n: number[]; v: number[][][] }, color: RGB): Cara => {
  const v = c.v as unknown as V3[][];
  return { v, n: c.n as unknown as V3, m: centro(v[0]!), color };
};
const cubierta = casco.caras.map((c) => delCad(c, NEGRO));
const letras = casco.letras.map((c) => delCad(c, [118, 128, 140]));
// Base: placa de 4 mm con el mismo contorno que la cubierta
const base = [
  cara([[-20, -70, 0], [70, -70, 0], [70, -70, 4], [-20, -70, 4]], NEGRO),
  cara([[70, 70, 0], [-20, 70, 0], [-20, 70, 4], [70, 70, 4]], NEGRO),
  cara([[57.1, -47.5, 0], [57.1, 47.5, 0], [57.1, 47.5, 4], [57.1, -47.5, 4]], NEGRO),
  cara([[70, -70, 0], [57.5, -49, 0], [57.5, -49, 4], [70, -70, 4]], NEGRO),
  cara([[57.5, 49, 0], [70, 70, 0], [70, 70, 4], [57.5, 49, 4]], NEGRO),
];

// --- Lo que se agrega
const filo = cara([[57.1, -48.5, 2.5], [63.5, -51.5, -SUBE], [63.5, 51.5, -SUBE], [57.1, 48.5, 2.5]], METAL);
const filoAleta = cara([[57.1, 48.5, 2.5], [63.5, 51.5, -SUBE], [75, 70.5, -SUBE], [70, 70, 2.5]], METAL);
const rueda = [
  ...cilindro(-48, EJE, 29, 60, LLANTA, HULE, [38, 42, 47]),
  // Rin de aluminio con cinco huecos. Va por los dos lados: por dentro es por donde se alcanza a ver.
  ...[1, 0].flatMap((afuera) => {
    const [y0, y1] = afuera ? [59, 60.6] : [28.4, 30];
    const tapa = (r: number, cx: number, cz: number, extra: number, color: RGB, lados: number) =>
      cilindro(cx, cz, y0 - (afuera ? 0 : extra), y1 + (afuera ? extra : 0), r, color, color, lados).at(afuera ? -2 : -1)!;
    return [
      tapa(RIN, -48, EJE, 0, METAL, 18),
      ...Array.from({ length: 5 }, (_, i) => tapa(2, -48 + 5.6 * Math.cos((i * 2 * Math.PI) / 5), EJE + 5.6 * Math.sin((i * 2 * Math.PI) / 5), 0.2, HULE, 8)),
    ];
  }),
];
const VERDE: RGB = [20, 74, 62];
const tarjeta = [
  ...caja(-26.5, 9.5, -50, 50, 11, 12.6, [14, 48, 42], VERDE),
];
const componentes = [
  ...caja(-20, 0, -14, 14, 12.6, 15.8, [140, 148, 156], [196, 203, 210]), // microcontrolador con blindaje
  ...caja(-24, -12, -38, -26, 12.6, 14.4, [18, 20, 23]), // puentes H
  ...caja(-24, -12, 26, 38, 12.6, 14.4, [18, 20, 23]),
  ...caja(-6, 1, -36, -28, 12.6, 18.5, [120, 128, 136], [205, 211, 217]), // capacitores
  ...caja(-6, 1, 28, 36, 12.6, 18.5, [120, 128, 136], [205, 211, 217]),
  ...caja(2, 8, -24, -10, 12.6, 19, [214, 219, 224], [238, 241, 244]), // conectores JST
  ...caja(2, 8, 10, 24, 12.6, 19, [214, 219, 224], [238, 241, 244]),
  ...caja(3, 8, -4, 4, 12.6, 16, [190, 40, 44], [214, 62, 62]), // botón
  ...[-46, 43].flatMap((y) => [placa(-22, -18, y, y + 3, 12.7, [214, 178, 92]), placa(1, 5, y, y + 3, 12.7, [214, 178, 92])]), // tornillos
  placa(-10, -6, 19, 23, 12.8, [255, 197, 46], { led: true }),
];
// Sensor de distancia en la ventana del frente
const sensor = [
  cara([[57, -10, 7], [57, 10, 7], [57, 10, 16], [57, -10, 16]], [16, 18, 21]),
  ...[-5, 5].map((y) => cara(Array.from({ length: 12 }, (_, i): V3 => [57.05, y + 3.2 * Math.cos((i * Math.PI) / 6), 11.5 + 3.2 * Math.sin((i * Math.PI) / 6)]), [120, 34, 48])),
];
// Marco de la ventana de la tapa: 3 mm de grueso con un escalón para la mica
const [W, H] = [[-26.9, 12.3, 52.5], [-29.9, 15.3, 55.5]] as const;
const muro = (x0: number, x1: number, y: number, z0: number, z1: number): Cara[] => [
  caraInterior([[x0, y, z0], [x0, -y, z0], [x0, -y, z1], [x0, y, z1]], NEGRO),
  caraInterior([[x1, -y, z0], [x1, y, z0], [x1, y, z1], [x1, -y, z1]], NEGRO),
  caraInterior([[x0, -y, z0], [x1, -y, z0], [x1, -y, z1], [x0, -y, z1]], NEGRO),
  caraInterior([[x1, y, z0], [x0, y, z0], [x0, y, z1], [x1, y, z1]], NEGRO),
];
const escalon: Cara = {
  ...placa(H[0], H[1], -H[2], H[2], 37, [38, 42, 48]),
  v: [
    [[H[0], -55.5, 37], [-14.8, -55.5, 37], [-14.8, -60, 37], [0.2, -60, 37], [0.2, -55.5, 37], [H[1], -55.5, 37], [H[1], 55.5, 37], [H[0], 55.5, 37]],
    [[W[0], -W[2], 37], [W[1], -W[2], 37], [W[1], W[2], 37], [W[0], W[2], 37]],
  ],
};
const T = 39;
const encima = [
  ...caja(-59, -34, -26, 43, T, T + 17, [27, 30, 35], [40, 45, 51]), // batería LiPo
  ...caja(-56, -52, -53, -42, T, T + 5, [206, 212, 218], [232, 236, 240]), // conector de balanceo
  ...caja(-31, -20, -62, -52, T, T + 7, [222, 164, 40], [246, 190, 66]), // conector amarillo
];
/** Cables planos sobre la tapa: siempre miran hacia arriba, sin importar el orden de los vértices. */
const haciaArriba = (v: V3[], color: RGB): Cara => ({ ...cara(v, color), n: [0, 0, 1] });
const planoEncima = [
  haciaArriba([[-46, -26, T + 0.3], [-46, -58, T + 0.3], [-30, -58, T + 0.3], [-30, -55, T + 0.3], [-43, -55, T + 0.3], [-43, -26, T + 0.3]], [186, 36, 42]),
  haciaArriba([[-41, -26, T + 0.3], [-41, -52, T + 0.3], [-31, -52, T + 0.3], [-31, -49.5, T + 0.3], [-38.5, -49.5, T + 0.3], [-38.5, -26, T + 0.3]], [16, 18, 21]),
];
const etiqueta = [placa(-57, -43, -22, 40, T + 17.1, [208, 215, 220]), placa(-41, -36, 22, 38, T + 17.1, [120, 130, 140])];

/** Grupos en orden de dibujo: cada uno tapa a los anteriores; dentro de un grupo se ordena por distancia. */
export const ROBOT: Cara[][] = [
  base,
  [filo, filoAleta, espejo(filoAleta)],
  [placa(-67, 56, -67, 67, 3.9, [24, 27, 31])], // piso de la base, visto por la ventana
  muro(-67, 56, 67, 4, 36),
  [...rueda, ...rueda.map(espejo), ...cilindro(-48, EJE, -27, 27, 6.4, PLATA)],
  tarjeta,
  componentes,
  muro(W[0], W[1], W[2], 36, 37),
  [escalon],
  muro(H[0], H[1], H[2], 37, 39),
  sensor.slice(0, 1),
  sensor.slice(1),
  cubierta,
  letras,
  planoEncima,
  encima,
  etiqueta,
].map((g) => g.map(sube));
