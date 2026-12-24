// Seguidor de línea como los de MECAMEX: tarjeta roja atrás con dos motores, un brazo largo y la barra de sensores al
// frente. El origen es el eje de las llantas.
import type { Modelo, RGB } from '../escenas/3d';
import { barra, caja, cilindro, par } from './piezas';

const ROJO: RGB = [196, 40, 52];
const NEGRO: RGB = [34, 37, 42];
export const LARGO_BRAZO = 150;
export const SEGUIDOR: Modelo = [
  par([...cilindro(0, 17, 44, 64, 17, [40, 43, 48], [226, 178, 40]), ...cilindro(0, 17, 12, 44, 7, [168, 176, 184])]),
  [...barra([26, 16, 13], [LARGO_BRAZO - 4, 10, 9], 3, NEGRO), ...barra([26, -16, 13], [LARGO_BRAZO - 4, -10, 9], 3, NEGRO)],
  [...caja(-46, 34, -36, 36, 22, 26, ROJO, [214, 52, 64])],
  [...caja(LARGO_BRAZO - 8, LARGO_BRAZO + 12, -56, 56, 5, 10, ROJO, [214, 52, 64])],
  [
    ...caja(-42, -4, -20, 20, 26, 42, [44, 92, 170], [70, 124, 206]),
    ...caja(4, 24, -14, 14, 26, 32, [24, 26, 30], [44, 48, 54]),
    ...caja(4, 24, 20, 32, 26, 31, [220, 224, 228]),
    ...[-44, -26, -9, 9, 26, 44].flatMap((y) => caja(LARGO_BRAZO - 2, LARGO_BRAZO + 6, y - 4, y + 4, 10, 13, NEGRO, [255, 197, 46])),
  ],
];
