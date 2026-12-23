// Modelo 3D de Peque Lolazo MK3 para la simulación, medido sobre sus fotos del Torneo Nacional 2026.
// Milímetros: x al frente, y a la izquierda, z hacia arriba (0 = pista). Para usar otro robot basta cambiar esta lista
// y, si cambia la cuchilla, CONTORNO en finderbot.ts.

export interface Cara {
  /** Vértices en sentido antihorario vistos desde afuera. */
  v: readonly (readonly [number, number, number])[];
  color: readonly [number, number, number];
  /** Orden de dibujo dentro del robot: 0 cuerpo, 1 detalles sobre la tapa, 2 piezas encima. */
  capa?: 0 | 1 | 2;
  /** Se ilumina según lo que está haciendo el robot. */
  led?: boolean;
}
type RGB = Cara['color'];
const NEGRO: RGB = [44, 49, 56];
const METAL: RGB = [178, 190, 202];
const T = 46; // altura de la tapa

const espejo = (c: Cara): Cara => ({ ...c, v: [...c.v].reverse().map(([x, y, z]) => [x, -y, z] as const) });
const placa = (x0: number, x1: number, y0: number, y1: number, z: number, color: RGB, capa: 1 | 2 = 1): Cara => ({
  v: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]],
  color,
  capa,
});
const caja = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: RGB, tapa: RGB = color): Cara[] => [
  placa(x0, x1, y0, y1, z1, tapa, 2),
  { v: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], color, capa: 2 },
  { v: [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], color, capa: 2 },
  { v: [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], color, capa: 2 },
  { v: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], color, capa: 2 },
];

const costado: Cara = { v: [[72, 73, 3], [-70, 70, 4], [-70, 70, T], [28, 70, T]], color: NEGRO };
const aleta: Cara = { v: [[20, 48, T], [58, 50, 3], [72, 73, 3], [28, 70, T]], color: NEGRO };
const filoAleta: Cara = { v: [[58, 50, 3], [66, 51, 0], [80, 75, 0], [72, 73, 3]], color: METAL };

export const ROBOT: Cara[] = [
  { v: [[-70, -70, T], [28, -70, T], [20, -48, T], [20, 48, T], [28, 70, T], [-70, 70, T]], color: NEGRO },
  { v: [[-70, 70, 4], [-70, -70, 4], [-70, -70, T], [-70, 70, T]], color: NEGRO },
  costado,
  espejo(costado),
  { v: [[20, -48, T], [58, -50, 3], [58, 50, 3], [20, 48, T]], color: NEGRO },
  aleta,
  espejo(aleta),
  { v: [[58, -50, 3], [66, -51, 0], [66, 51, 0], [58, 50, 3]], color: METAL },
  filoAleta,
  espejo(filoAleta),
  // Ranura de la tapa: motores y tarjeta
  placa(-29, 6, -56, 56, T, [8, 10, 12]),
  placa(-27, -14, -44, -6, T, [150, 158, 166]),
  placa(-27, -14, 6, 44, T, [150, 158, 166]),
  placa(-11, 4, -52, 52, T, [22, 40, 58]),
  placa(-7, 0, -34, -18, T, [120, 130, 140]),
  placa(-8, 1, -8, 8, T, [10, 12, 15]),
  placa(-7, 0, 20, 30, T, [120, 130, 140]),
  placa(-8, 2, 40, 51, T, [236, 240, 244]),
  { ...placa(-7, 0, -49, -42, T, [255, 197, 46]), led: true },
  // Cables, conector blanco y conector amarillo
  placa(-50, -46, -60, -42, T, [176, 32, 38]),
  placa(-46, -30, -62, -58, T, [176, 32, 38]),
  ...caja(-58, -47, -64, -52, T, T + 5, [225, 230, 235]),
  ...caja(-30, -17, -66, -55, T, T + 7, [226, 168, 44], [246, 190, 66]),
  // Batería
  ...caja(-65, -35, -42, 40, T, T + 19, [26, 29, 34], [40, 45, 51]),
  placa(-63, -46, -38, 36, T + 19, [206, 214, 218], 2),
];
