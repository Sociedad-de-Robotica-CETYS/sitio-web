// Los dos minisumos del combate del inicio (10 × 10 cm). Mini Lolazo sale de sus renders y videos: cuña de metal con tres
// ventanas para los sensores, aletas arriba, tarjeta atrás, llantas grandes y dos banderas. El rival es el de la pelea de
// la UTT: cuña negra, cuerpo rojo, llantas azules y cables naranjas.
import type { Cara, Modelo, RGB, V3 } from '../escenas/3d';
import { barra, caja, cara, cilindro, disco, par } from './piezas';

const NEGRO: RGB = [48, 53, 60];
const METAL: RGB = [172, 183, 194];
const SILICON: RGB = [186, 194, 202];
const RIN: RGB = [96, 104, 112];

// Perfil del costado, de la punta de la cuña hacia atrás
const costado = (y: number, color: RGB): Cara => cara([[-28, y, 5], [-28, y, 50], [6, y, 50], [10, y, 40], [36, y, 6]], color);
const ventana = (y: number): Cara => {
  // Sobre el plano inclinado de la cuña, que va de (36, 6) a (10, 40)
  const en = (t: number, dy: number): V3 => [36 - 26 * t + 0.5, y + dy, 6 + 34 * t + 0.4];
  return cara([en(0.42, -6), en(0.42, 6), en(0.68, 6), en(0.68, -6)], [22, 25, 29]);
};
export const MINI_LOLAZO: Modelo = [
  par([...cilindro(-34, 15, 6, 48, 15, SILICON, RIN), ...cilindro(-34, 15, 47, 48.6, 4, [40, 44, 50])]),
  [
    ...par([costado(47, NEGRO)]),
    cara([[-28, 47, 5], [-28, -47, 5], [-28, -47, 50], [-28, 47, 50]], NEGRO),
    cara([[-28, -47, 50], [6, -47, 50], [6, 47, 50], [-28, 47, 50]], NEGRO),
    cara([[50, -50, 0], [50, 50, 0], [36, 48, 6], [36, -48, 6]], METAL),
    cara([[36, -48, 6], [36, 48, 6], [10, 48, 40], [10, -48, 40]], METAL),
    cara([[10, -48, 40], [10, 48, 40], [7, 48, 56], [7, -48, 56]], METAL),
    cara([[6, 48, 56], [6, -48, 56], [6, -48, 50], [6, 48, 50]], NEGRO),
  ],
  [ventana(-27), ventana(0), ventana(27), ...par([cara([[-8, 47.4, 16], [-8, 47.4, 32], [10, 47.4, 32], [18, 47.4, 16]], [24, 27, 31])])],
  // Aletas de la cuña
  par([cara([[7, 34, 56], [7, 48, 56], [5, 46, 66], [5, 40, 66]], METAL), cara([[6, 48, 56], [6, 34, 56], [4, 40, 66], [4, 46, 66]], NEGRO)]),
  [
    ...caja(-40, 0, -34, 34, 50, 53, [20, 46, 40], [24, 78, 66]),
    ...caja(-38, -28, -30, -4, 53, 64, [24, 26, 30]),
    ...caja(-20, -10, 8, 28, 53, 62, [24, 26, 30]),
    ...caja(-24, -6, -24, -6, 53, 59, [186, 60, 186], [214, 78, 214]),
    ...caja(-38, -30, 6, 14, 53, 58, [190, 40, 44]),
  ],
  par([...barra([-20, 14, 54], [-34, 40, 104], 3, [226, 232, 238])]),
];

const ROJO: RGB = [196, 44, 52];
const AZUL: RGB = [30, 112, 196];
export const RIVAL_MINISUMO: Modelo = [
  par([...cilindro(-26, 17, 22, 49, 17, AZUL, [150, 190, 226]), ...cilindro(-26, 17, 48, 49.6, 5, [70, 76, 84])]),
  [
    ...caja(-42, 12, -22, 22, 6, 40, ROJO, [214, 60, 66]),
    cara([[50, -49, 0], [50, 49, 0], [14, 46, 44], [14, -46, 44]], NEGRO),
    cara([[12, 46, 4], [12, -46, 4], [14, -46, 44], [14, 46, 44]], NEGRO),
    ...par([cara([[50, 49, 0], [12, 46, 0], [14, 46, 44]], NEGRO)]),
  ],
  [...caja(-38, -6, -18, 18, 40, 48, [30, 60, 120], [44, 84, 160])],
  [
    ...barra([-34, -10, 48], [-22, -16, 62], 2.6, [228, 120, 30]),
    ...barra([-22, -16, 62], [-4, 0, 60], 2.6, [228, 120, 30]),
    ...barra([-4, 0, 60], [2, 14, 46], 2.6, [228, 120, 30]),
    ...barra([-36, 8, 48], [-28, 14, 58], 2.2, [230, 190, 40]),
    ...barra([-28, 14, 58], [-10, 12, 50], 2.2, [230, 190, 40]),
    ...disco(-20, 0, 48, 54, 5, [30, 33, 38]),
  ],
];
