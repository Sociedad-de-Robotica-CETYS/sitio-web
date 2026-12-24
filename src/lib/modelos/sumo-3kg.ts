// Sumos de 3 kg (20 × 20 cm), dibujados a la mitad de su tamaño para usar el mismo ring del minisumo: bajos, de metal
// grueso y con una cuchilla que va pegada al piso.
import type { Cara, Modelo, RGB } from '../escenas/3d';
import { barra, caja, cara, cilindro, par } from './piezas';

const robot = (cuerpo: RGB, tapa: RGB, cuna: RGB, detalle: RGB): Modelo => {
  const costado = (y: number): Cara => cara([[-48, y, 3], [-48, y, 26], [8, y, 26], [40, y, 5], [40, y, 3]], cuerpo);
  return [
    par([...cilindro(-26, 11, 36, 49.4, 11, [34, 37, 42], [120, 128, 136]), ...cilindro(2, 11, 36, 49.4, 11, [34, 37, 42], [120, 128, 136])]),
    [
      ...par([costado(44)]),
      cara([[-48, 44, 3], [-48, -44, 3], [-48, -44, 26], [-48, 44, 26]], cuerpo),
      cara([[-48, -44, 26], [8, -44, 26], [8, 44, 26], [-48, 44, 26]], tapa),
      cara([[50, -50, 0], [50, 50, 0], [8, 47, 27], [8, -47, 27]], cuna),
      cara([[8, 47, 27], [8, -47, 27], [6, -47, 20], [6, 47, 20]], cuerpo),
      ...par([cara([[50, 50, 0], [8, 47, 10], [8, 47, 27]], cuna)]),
    ],
    // Tornillos de la cuchilla, tapa atornillada y batería
    [-34, -12, 12, 34].map((y) => cara([[24, y - 2.4, 17.2], [28, y - 2.4, 14.6], [28, y + 2.4, 14.6], [24, y + 2.4, 17.2]], [70, 76, 84])),
    [
      ...caja(-44, -22, -34, 34, 26, 31, detalle),
      ...caja(-16, 2, -30, -8, 26, 30, [24, 26, 30], [38, 42, 48]),
      ...caja(-16, 2, 8, 30, 26, 30, [24, 26, 30], [38, 42, 48]),
    ],
    [...barra([-20, -24, 31], [-8, -20, 33], 2, [196, 44, 50]), ...barra([-20, 24, 31], [-8, 20, 33], 2, [30, 33, 38])],
  ];
};
export const SUMO_3KG: Modelo = robot([30, 78, 132], [38, 96, 160], [196, 206, 216], [236, 178, 40]);
export const RIVAL_3KG: Modelo = robot([92, 28, 34], [118, 36, 42], [132, 140, 150], [58, 63, 70]);
