// Motor del seguidor de línea: un robot de dos llantas con barra de sensores y control PD sobre la pista de MECAMEX.
// Si va más rápido de lo que agarran sus llantas, se sale en la curva. Milímetros y segundos.
import { limitar, norma } from './3d.ts';

const BRAZO = 150;
const BARRA = 56; // medio ancho de la barra de sensores
const KP = 0.3; // control: proporcional y derivativo
const KD = 0.016;
const AGARRE = 24000; // aceleración lateral que aguantan las llantas, mm/s²

export class Vuelta {
  robot = { x: 0, y: 0, a: 0, v: 0, w: 0 };
  /** Rapidez que pide la persona, mm/s. */
  rapidez = 1300;
  estado: 'corre' | 'perdido' | 'vuelve' = 'corre';
  /** 0 en la pista, 1 en la mano de quien lo regresa a la meta. */
  mano = 0;
  tiempo = 0;
  ultima: number | null = null;
  mejor: number | null = null;
  vueltas = 0;
  /** Dónde ve la línea la barra: -1 a 1. */
  error = 0;
  private xs: number[] = [];
  private ys: number[] = [];
  private i = 0; // punto de la línea más cercano a la barra
  private antes = 0;
  private reloj = 0;
  private avance = 0;

  constructor(puntos: readonly number[]) {
    for (let k = 0; k < puntos.length; k += 2) {
      this.xs.push(puntos[k]!);
      this.ys.push(puntos[k + 1]!);
    }
    this.aMeta();
  }
  get n() {
    return this.xs.length;
  }
  private aMeta() {
    const n = this.n;
    const a = Math.atan2(this.ys[2]! - this.ys[0]!, this.xs[2]! - this.xs[0]!);
    Object.assign(this.robot, { x: this.xs[0]! - Math.cos(a) * BRAZO, y: this.ys[0]! - Math.sin(a) * BRAZO, a, v: 0, w: 0 });
    [this.i, this.antes, this.tiempo, this.avance, this.error] = [n > 0 ? 0 : 0, 0, 0, 0, 0];
  }

  /** Distancia con signo de la barra de sensores a la línea. */
  private leer() {
    const r = this.robot;
    const [sx, sy] = [r.x + Math.cos(r.a) * BRAZO, r.y + Math.sin(r.a) * BRAZO];
    let [mejor, k] = [Infinity, this.i];
    for (let d = -3; d <= 9; d++) {
      const j = (this.i + d + this.n) % this.n;
      const q = Math.hypot(this.xs[j]! - sx, this.ys[j]! - sy);
      if (q < mejor) [mejor, k] = [q, j];
    }
    const j = (k + 1) % this.n;
    const h = (k + this.n - 1) % this.n;
    const [tx, ty] = [this.xs[j]! - this.xs[h]!, this.ys[j]! - this.ys[h]!];
    const l = Math.hypot(tx, ty) || 1;
    // Positivo: la línea queda a la izquierda de la barra.
    const lado = -((sx - this.xs[k]!) * -ty + (sy - this.ys[k]!) * tx) / l;
    this.avance += ((k - this.i + this.n + 20) % this.n) - 20;
    this.i = k;
    return lado;
  }

  paso(dt: number) {
    const r = this.robot;
    if (this.estado === 'vuelve') {
      this.reloj += dt;
      const t = Math.min(1, this.reloj / 0.9);
      this.mano = Math.sin(Math.PI * Math.min(1, t));
      if (t >= 0.5 && this.antes !== -1) {
        this.aMeta();
        this.antes = -1;
      }
      if (t === 1) [this.estado, this.mano, this.antes] = ['corre', 0, 0];
      return;
    }
    const lado = this.leer();
    if (this.estado === 'perdido') {
      this.reloj += dt;
      r.v *= Math.exp(-2.6 * dt);
      r.w *= Math.exp(-2 * dt);
      if (this.reloj > 0.9) [this.estado, this.reloj] = ['vuelve', 0];
    } else {
      this.tiempo += dt;
      this.error = limitar(lado / BARRA, -1, 1);
      const d = (lado - this.antes) / dt;
      this.antes = lado;
      // Frena un poco cuando la línea se le va hacia un lado.
      const v = this.rapidez * (1 - 0.5 * Math.min(1, Math.abs(this.error)));
      r.v += limitar(v - r.v, -9000 * dt, 3600 * dt);
      const pide = (lado * KP + d * KD) * (0.3 + r.v / 1900);
      const tope = AGARRE / Math.max(260, r.v);
      r.w += limitar(limitar(pide, -tope, tope) - r.w, -420 * dt, 420 * dt);
      if (Math.abs(lado) > BARRA + 12) [this.estado, this.reloj] = ['perdido', 0];
      if (this.avance >= this.n) {
        this.avance -= this.n;
        this.ultima = this.tiempo;
        this.mejor = Math.min(this.mejor ?? Infinity, this.tiempo);
        this.tiempo = 0;
        this.vueltas++;
      }
    }
    r.a = norma(r.a + r.w * dt);
    r.x += Math.cos(r.a) * r.v * dt;
    r.y += Math.sin(r.a) * r.v * dt;
  }
}
