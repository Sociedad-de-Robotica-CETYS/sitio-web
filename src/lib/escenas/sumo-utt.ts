// Una pelea real de minisumo del Torneo Nacional 2026 (UTT), leída del video cada 0.2 s: esperan lado a lado, Mini Lolazo
// gira, mete la cuña por el costado y saca al rival en dos segundos. Es la primera pelea del inicio.
import type { GuionSumo } from './sumo';

export const PELEA_UTT: GuionSumo = {
  paso: 0.2,
  // prettier-ignore
  src: [-50, -105, 0, -42, -89, -15, -28, -97, -30, 22, -61, 62, -105, -14, 100, -100, 61, 82, -69, 172, 92, -94, 285, 95, -91, 288, 98, -33, 255, 30, 0, 235, -40],
  // prettier-ignore
  rival: [-42, 8, 0, -42, 8, 0, -47, 14, 2, -97, 61, 6, -116, 138, 8, -133, 210, 8, -125, 285, 6, -122, 377, 0, -119, 415, -12, -147, 426, -30, -166, 443, -35],
};
