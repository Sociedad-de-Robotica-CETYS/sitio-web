// Robots de hockey: base redonda, faldón metálico y un frente cóncavo para llevar el disco.
import type { Modelo, RGB } from '../escenas/3d';
import { barra, caja, cara, disco, par, prisma } from './piezas';

const equipo = (casco: RGB, tapa: RGB, detalle: RGB): Modelo => {
  const c: [number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    const a = 0.62 + (i / 14) * (2 * Math.PI - 1.24);
    c.push([Math.cos(a) * 92, Math.sin(a) * 92]);
  }
  const frente: [number, number][] = [[92, -56], [70, -40], [64, 0], [70, 40], [92, 56]];
  const contorno = [...c.slice(0, -1), ...frente];
  return [
    prisma(contorno, 8, 52, casco, tapa),
    [
      cara([[92, -56, 6], [70, -40, 6], [70, -40, 34], [92, -56, 34]], [196, 206, 216]),
      cara([[70, -40, 6], [64, 0, 6], [64, 0, 34], [70, -40, 34]], [196, 206, 216]),
      ...par([cara([[64, 0, 6], [70, 40, 6], [70, 40, 34], [64, 0, 34]], [196, 206, 216])]).slice(0, 1),
      cara([[70, 40, 6], [92, 56, 6], [92, 56, 34], [70, 40, 34]], [196, 206, 216]),
    ],
    [...disco(-14, 0, 52, 66, 46, detalle), ...caja(24, 48, -20, 20, 52, 58, [28, 31, 36], [52, 57, 64])],
    [...barra([-60, 30, 52], [-60, 30, 130], 2.6, [230, 235, 240])],
    [cara([[-60, 27, 130], [-60, 27, 100], [-100, 27, 115]], detalle), cara([[-60, 27.4, 100], [-60, 27.4, 130], [-100, 27.4, 115]], detalle)],
  ];
};
export const HOCKEY_SRC: Modelo = equipo([22, 66, 118], [34, 88, 150], [255, 197, 46]);
export const HOCKEY_RIVAL: Modelo = equipo([112, 34, 42], [142, 46, 54], [206, 212, 218]);
