// Motor de los combates de sumo (minisumo y 3 kg): dos robots autónomos en un dohyo. Milímetros y segundos, a escala de
// minisumo (ring de 77 cm, robots de 10 × 10 cm); el de 3 kg es el doble de grande y guarda la misma proporción.
import { limitar, norma, TAU, type Pose } from './3d.ts';

export const RING = 385; // radio con el borde blanco
export const NEGRO = 360; // radio de la superficie negra
export const ALTO = 25;
const MEDIO = 49; // medio robot

/** Una pelea grabada: x, y (mm) y rumbo (grados) de cada robot, seguidos, cada `paso` segundos. */
export interface GuionSumo {
  paso: number;
  src: readonly number[];
  rival: readonly number[];
}
type Plan = 'busca' | 'ataca' | 'flanquea' | 'zafa' | 'orilla';
export interface Luchador extends Pose {
  z: number;
  v: number;
  w: number;
  cabeceo: number;
  alabeo: number;
  fuerza: number;
  giro: number;
  plan: Plan;
  /** Segundos que le quedan al plan. */
  reloj: number;
  lado: number;
  /** Le metieron la cuña por debajo: casi no tracciona. */
  levantado: boolean;
  opacidad: number;
  /** Altura extra mientras lo colocan a mano. */
  mano: number;
  marcas: [number, number, number, number][];
}
export type FaseSumo = 'entra' | 'espera' | 'pelea' | 'gana' | 'retira';

const suave = (t: number) => t * t * (3 - 2 * t);

export class Combate {
  src: Luchador;
  rival: Luchador;
  marcador = { src: 0, rival: 0 };
  fase: FaseSumo = 'espera';
  ganador: 'src' | 'rival' | null = null;
  /** Último choque, para las chispas y la sacudida: el dibujo lo consume. */
  golpe: { x: number; y: number; fuerza: number } | null = null;
  private reloj = 0;
  private guion: GuionSumo | null;
  private contacto = 0; // segundos seguidos en contacto
  private forcejeo = 0; // cuánto aguantan de frente antes de que una cuña entre
  private suelto = 1; // segundos desde el último contacto
  private azar: () => number;

  constructor(azar: () => number = Math.random, guion: GuionSumo | null = null) {
    this.azar = azar;
    this.guion = guion;
    this.src = this.nuevo(1, 9.5);
    this.rival = this.nuevo(0.84, 7);
    this.colocar();
    this.fase = 'espera';
    for (const l of [this.src, this.rival]) [l.mano, l.opacidad] = [0, 1];
  }

  private nuevo(fuerza: number, giro: number): Luchador {
    return { x: 0, y: 0, z: 0, a: 0, v: 0, w: 0, cabeceo: 0, alabeo: 0, fuerza, giro, plan: 'busca', reloj: 0, lado: 1, levantado: false, opacidad: 1, mano: 0, marcas: [] };
  }
  get grabada() {
    return this.guion !== null;
  }
  private get dos() {
    return [this.src, this.rival] as const;
  }

  /** Pone a los dos en sus marcas. */
  private colocar(rival?: { x: number; y: number }) {
    const { src, rival: r } = this;
    if (this.guion) {
      this.leer(0, 0);
    } else if (rival) {
      Object.assign(r, rival, { a: this.azar() * TAU });
      if (Math.hypot(src.x - r.x, src.y - r.y) < 190) {
        const a = Math.atan2(-r.y, -r.x);
        Object.assign(src, { x: Math.cos(a) * 170, y: Math.sin(a) * 170 });
      }
    } else {
      // Como en los torneos: lado a lado, de espaldas o en cuadrantes opuestos.
      const giro = this.azar() * TAU;
      const d = [58, 62, 175][Math.floor(this.azar() * 3)]!;
      const mira = d === 58 ? 0 : d === 62 ? Math.PI / 2 : this.azar() * TAU;
      for (const [l, s] of [[src, 1], [r, -1]] as const) {
        Object.assign(l, { x: -Math.sin(giro) * d * s, y: Math.cos(giro) * d * s, a: norma(giro + (d === 62 ? mira * s : mira + (d === 175 ? this.azar() * 3 : 0))) });
      }
    }
    for (const l of this.dos) Object.assign(l, { z: 0, v: 0, w: 0, cabeceo: 0, alabeo: 0, levantado: false, plan: 'busca', reloj: 0, marcas: [] });
    this.contacto = 0;
    this.suelto = 1;
    this.ganador = null;
  }

  /** Alguien puso al rival en otro lugar: empieza una pelea nueva desde ahí. */
  retar(x: number, y: number) {
    const d = Math.hypot(x, y);
    if (d > 300) [x, y] = [(x * 300) / d, (y * 300) / d];
    this.guion = null;
    if (this.fase === 'gana' || this.fase === 'retira') Object.assign(this.src, { opacidad: 1, mano: 0 });
    this.colocar({ x, y });
    Object.assign(this.src, { opacidad: 1, mano: 0 });
    Object.assign(this.rival, { opacidad: 0, mano: 1 });
    [this.fase, this.reloj] = ['entra', 0];
  }
  /** Vuelve a empezar, con una pelea grabada o al azar. */
  reiniciar(guion: GuionSumo | null = null) {
    this.guion = guion;
    this.colocar();
    for (const l of this.dos) [l.opacidad, l.mano] = [0, 1];
    [this.fase, this.reloj] = ['entra', 0];
  }

  private leer(t: number, dt: number): boolean {
    const g = this.guion!;
    const n = g.src.length / 3 - 1;
    const u = t / g.paso;
    if (u >= n) return false;
    const i = Math.floor(u);
    const f = u - i;
    for (const [l, datos] of [[this.src, g.src], [this.rival, g.rival]] as const) {
      const en = (k: number) => {
        const p = (j: number) => datos[Math.max(0, Math.min(n, j)) * 3 + k]!;
        const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
        return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
      };
      const [x, y, a] = [en(0), en(1), norma((en(2) * Math.PI) / 180)];
      if (dt > 0) l.v = ((x - l.x) * Math.cos(a) + (y - l.y) * Math.sin(a)) / dt;
      [l.x, l.y, l.a] = [x, y, a];
    }
    return true;
  }

  paso(dt: number) {
    this.reloj += dt;
    if (this.fase === 'entra') {
      const t = Math.min(1, this.reloj / 0.45);
      for (const l of this.dos) if (l.mano > 0 || l.opacidad < 1) [l.mano, l.opacidad] = [1 - suave(t), Math.min(1, t * 2)];
      if (t === 1) [this.fase, this.reloj] = ['espera', 0];
    } else if (this.fase === 'espera') {
      if (this.reloj > 0.8) [this.fase, this.reloj] = ['pelea', 0];
    } else if (this.fase === 'pelea') {
      if (this.guion) {
        if (!this.leer(this.reloj, dt)) this.gana('src');
        else this.orillas(dt);
      } else {
        this.pensar(this.src, this.rival, dt);
        this.pensar(this.rival, this.src, dt);
        this.rodar(dt);
        this.chocar(dt);
        this.orillas(dt);
        for (const [l, otro] of [[this.src, 'rival'], [this.rival, 'src']] as const) if (Math.hypot(l.x, l.y) > RING + 14) this.gana(otro);
      }
    } else if (this.fase === 'gana') {
      // El que gana retrocede un poco y da vueltas; el otro termina de caer.
      const g = this.ganador === 'src' ? this.src : this.rival;
      const p = g === this.src ? this.rival : this.src;
      g.levantado = p.levantado = false;
      const meta = this.reloj < 0.3 ? [-420, 0] : this.reloj < 1.7 ? [0, 8.5 * g.lado] : [0, 0];
      g.v += (meta[0]! - g.v) * Math.min(1, 14 * dt);
      g.w += (meta[1]! - g.w) * Math.min(1, 12 * dt);
      const d = Math.hypot(p.x, p.y) || 1;
      const sale = Math.max(0, 1 - this.reloj * 2.2) * 420;
      p.x += (p.x / d) * sale * dt;
      p.y += (p.y / d) * sale * dt;
      p.v = p.w = 0;
      this.rodar(dt, g);
      this.orillas(dt);
      if (this.reloj > 2) [this.fase, this.reloj] = ['retira', 0];
    } else {
      const t = Math.min(1, this.reloj / 0.4);
      for (const l of this.dos) [l.mano, l.opacidad] = [suave(t) * 0.8, 1 - t];
      if (t === 1) this.reiniciar();
    }
    for (const l of this.dos) {
      const ult = l.marcas[l.marcas.length - 1];
      if (l.mano === 0 && l.z > -2 && (!ult || Math.hypot(ult[0] - l.x, ult[1] - l.y) > 16)) {
        l.marcas.push([l.x, l.y, l.a, ult ? 1 : 0]);
        if (l.marcas.length > 34) l.marcas.shift();
      }
    }
  }

  private gana(quien: 'src' | 'rival') {
    this.ganador = quien;
    this.marcador[quien]++;
    this.guion = null;
    (quien === 'src' ? this.src : this.rival).lado = this.azar() < 0.5 ? -1 : 1;
    [this.fase, this.reloj] = ['gana', 0];
  }

  private pensar(l: Luchador, otro: Luchador, dt: number) {
    const hacia = Math.atan2(otro.y - l.y, otro.x - l.x);
    const falta = norma(hacia - l.a);
    const tocando = this.contacto > 0;
    l.reloj -= dt;
    // Sensores de línea: si llega solo a la orilla, se regresa.
    const [nx, ny] = [l.x + Math.cos(l.a) * 46, l.y + Math.sin(l.a) * 46];
    if (!tocando && l.v > 0 && Math.hypot(nx, ny) > NEGRO - 6 && l.plan !== 'orilla') [l.plan, l.reloj] = ['orilla', 0.28];
    if (l.plan !== 'busca' && l.plan !== 'ataca' && l.reloj <= 0) l.plan = 'busca';
    if (l.plan === 'ataca' && Math.abs(falta) > 0.9 && !tocando) l.plan = 'busca';
    if (l.plan === 'busca' && Math.abs(falta) < 0.14) {
      l.plan = 'ataca';
      if (!tocando && this.azar() < (l === this.src ? 0.22 : 0.3)) [l.plan, l.reloj, l.lado] = ['flanquea', 0.25 + this.azar() * 0.3, this.azar() < 0.5 ? -1 : 1];
    }
    // Atorado o levantado: intenta zafarse.
    if (tocando && l.plan === 'ataca' && this.azar() < dt * (l.levantado ? (l === this.src ? 2.6 : 1.5) : this.contacto > 1.1 ? 0.9 : 0)) {
      [l.plan, l.reloj, l.lado] = ['zafa', 0.34, this.azar() < 0.5 ? -1 : 1];
    }
    let [v, w] = [0, 0];
    if (l.plan === 'busca') w = limitar(falta * 16, -l.giro, l.giro);
    else if (l.plan === 'ataca') [v, w] = [tocando ? 560 : 800, limitar(falta * 9, -5, 5)];
    else if (l.plan === 'flanquea') [v, w] = [700, 3.4 * l.lado];
    else if (l.plan === 'zafa') [v, w] = [-640, 5.5 * l.lado];
    else [v, w] = [-560, limitar(norma(Math.atan2(-l.y, -l.x) - l.a) * 3, -4, 4)];
    const traccion = l.levantado ? 0.35 : 1;
    l.v += limitar(v - l.v, -5200 * traccion * dt, 4200 * traccion * dt);
    l.w += limitar(w * (l.levantado ? 0.5 : 1) - l.w, -70 * dt, 70 * dt);
  }

  private rodar(dt: number, solo?: Luchador) {
    for (const l of solo ? [solo] : this.dos) {
      l.a = norma(l.a + l.w * dt);
      l.x += Math.cos(l.a) * l.v * dt;
      l.y += Math.sin(l.a) * l.v * dt;
    }
  }

  /** Separa a los robots (dos cuadrados) y decide quién empuja a quién. */
  private chocar(dt: number) {
    const { src: s, rival: r } = this;
    let [mejor, nx, ny] = [Infinity, 0, 0];
    for (const l of [s, r]) {
      for (const q of [0, Math.PI / 2]) {
        const [ex, ey] = [Math.cos(l.a + q), Math.sin(l.a + q)];
        const ancho = (m: Luchador) => MEDIO * (Math.abs(Math.cos(m.a) * ex + Math.sin(m.a) * ey) + Math.abs(-Math.sin(m.a) * ex + Math.cos(m.a) * ey));
        const d = (r.x - s.x) * ex + (r.y - s.y) * ey;
        const encima = ancho(s) + ancho(r) - Math.abs(d);
        if (encima < mejor) [mejor, nx, ny] = [encima, ex * Math.sign(d || 1), ey * Math.sign(d || 1)];
      }
    }
    if (mejor < -3) {
      this.suelto += dt;
      if (this.suelto > 0.12) {
        this.contacto = 0;
        s.levantado = r.levantado = false;
      }
      return;
    }
    const de = [Math.cos(s.a) * nx + Math.sin(s.a) * ny, -(Math.cos(r.a) * nx + Math.sin(r.a) * ny)] as const;
    if (this.contacto === 0) {
      const rapidez = Math.max(0, s.v * de[0]) + Math.max(0, r.v * de[1]);
      this.golpe = { x: (s.x + r.x) / 2, y: (s.y + r.y) / 2, fuerza: Math.min(1, rapidez / 1500) };
      this.forcejeo = 0.3 + this.azar() * 0.9;
    }
    // De frente forcejean hasta que una cuña entra más abajo; si a uno lo agarran de lado, pierde tracción de inmediato.
    if (!s.levantado && !r.levantado) {
      if (de[0] > 0.7 && de[1] > 0.7) {
        if (this.contacto > this.forcejeo) (this.azar() < 0.78 ? r : s).levantado = true;
      } else if (de[0] > 0.7) r.levantado = true;
      else if (de[1] > 0.7) s.levantado = true;
    }
    this.contacto += dt;
    this.suelto = 0;
    if (mejor <= 0) return;
    const emp = [s, r].map((l, i) => l.fuerza * Math.max(0, de[i]!) * (l.levantado ? 0.22 : 1) * limitar(l.v / 300, 0.05, 1)) as [number, number];
    const total = emp[0] + emp[1] + 0.16;
    const [ps, pr] = [(emp[1] + 0.08) / total, (emp[0] + 0.08) / total];
    s.x -= nx * mejor * ps;
    s.y -= ny * mejor * ps;
    r.x += nx * mejor * pr;
    r.y += ny * mejor * pr;
    // El empuje fuera de centro los hace girar.
    const [cx, cy] = [(r.x - s.x) / 2, (r.y - s.y) / 2];
    const par = cx * ny - cy * nx;
    s.a = norma(s.a + par * emp[1] * 0.16 * dt);
    r.a = norma(r.a + par * emp[0] * 0.16 * dt);
  }

  /** Inclinación por la cuña y por la orilla del ring, y altura al caer. */
  private orillas(dt: number) {
    const t = Math.min(1, 14 * dt);
    for (const [l, otro] of [[this.src, this.rival], [this.rival, this.src]] as const) {
      const d = Math.hypot(l.x, l.y);
      const cae = limitar((d - (RING - 18)) / 74, 0, 1);
      const fuera = norma(Math.atan2(l.y, l.x) - l.a);
      const rel = norma(Math.atan2(otro.y - l.y, otro.x - l.x) - l.a);
      const cuna = l.levantado ? 0.17 : 0;
      const borde = -0.42 * Math.sin(Math.PI * cae);
      const [c, a] = [cuna * Math.cos(rel) + borde * Math.cos(fuera), -cuna * Math.sin(rel) - borde * Math.sin(fuera)];
      l.cabeceo += (c - l.cabeceo) * t;
      l.alabeo += (a - l.alabeo) * t;
      l.z = -ALTO * suave(cae) + (l.levantado ? 5 : 0);
    }
  }
}
