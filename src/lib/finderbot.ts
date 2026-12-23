// Motor de la simulación de FinderBot: solo física y comportamiento, sin dibujo ni navegador.
// Unidades: milímetros, segundos y radianes. Origen en el centro de la pista; z = 0 es la superficie.
// Reglas (UTT 2026 y SRC): pista blanca de 1 × 1 m, 14 vasos, 2 minutos, robot autónomo de 15 × 15 cm.

export const PISTA = 500; // media pista
export const LINEA = 24; // línea negra de la orilla
export const PISO = -170; // el piso, debajo de la plataforma
export const VASOS = 14;
export const LIMITE = 120;
export const VASO = { boca: 41, base: 28, alto: 104 };

const TAU = Math.PI * 2;
const G = 7200;
const RAPIDO = 680;

export interface Vaso {
  x: number;
  y: number;
  z: number; // centro del vaso
  vx: number;
  vy: number;
  vz: number;
  /** Inclinación desde la vertical, hacia `rumbo`. */
  giro: number;
  vgiro: number;
  rumbo: number;
  estado: 'pista' | 'cae' | 'piso';
  rebotes: number;
}
export type Fase = 'busca' | 'ataca' | 'frena' | 'retrocede' | 'rodea' | 'fin';

/** Contorno del robot visto desde arriba (x al frente): las aletas de la cuchilla se adelantan y forman un embudo. */
export const CONTORNO: readonly (readonly [number, number])[] = [
  [-70, -70],
  [38, -70],
  [74, -74],
  [60, -50],
  [60, 50],
  [74, 74],
  [38, 70],
  [-70, 70],
];
const SENSORES: readonly (readonly [number, number])[] = [
  [48, -42],
  [48, 42],
];
const TRASEROS: typeof SENSORES = [
  [-40, -42],
  [-40, 42],
];

const norma = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const limitar = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Altura del centro del vaso cuando descansa en una superficie con cierta inclinación. */
export const apoyo = (giro: number) => {
  const [c, s] = [Math.cos(giro), Math.abs(Math.sin(giro))];
  return Math.max((VASO.alto / 2) * c + VASO.boca * s, -(VASO.alto / 2) * c + VASO.base * s);
};
// Acostado, el vaso descansa sobre la boca y la base a la vez.
const ACOSTADO = Math.PI / 2 + Math.asin((VASO.boca - VASO.base) / VASO.alto);

export class Corrida {
  robot = { x: 0, y: 0, a: 0, v: 0, w: 0 };
  vasos: Vaso[] = [];
  fase: Fase = 'busca';
  tiempo = 0;
  /** Distancia a la que el sensor ve un vaso (o el alcance libre). */
  alcance = 0;
  private objetivo: Vaso | null = null;
  private reversa = 0;
  private festejo = 0;
  /** Punto desde donde volver a intentar un vaso que quedó en la orilla. */
  private rodeo: { x: number; y: number; hasta: number } | null = null;
  private sentido = 1;
  private azar: () => number;

  constructor(azar: () => number = Math.random) {
    this.azar = azar;
    this.robot.a = azar() * TAU;
    this.sentido = azar() < 0.5 ? -1 : 1;
    for (let hueco = 150; this.vasos.length < VASOS; hueco -= 6) {
      for (let i = 0; i < 160 && this.vasos.length < VASOS; i++) {
        const [x, y] = [(azar() * 2 - 1) * 410, (azar() * 2 - 1) * 410];
        if (Math.hypot(x, y) > 170 && this.vasos.every((v) => Math.hypot(v.x - x, v.y - y) > hueco)) this.vasos.push(this.nuevo(x, y));
      }
    }
  }

  private nuevo(x: number, y: number, z = VASO.alto / 2): Vaso {
    return { x, y, z, vx: 0, vy: 0, vz: 0, giro: 0, vgiro: 0, rumbo: 0, estado: 'pista', rebotes: 0 };
  }

  get fuera() {
    return this.vasos.filter((v) => v.estado !== 'pista').length;
  }
  get limpia() {
    return this.fuera === this.vasos.length;
  }

  /** Regresa a la pista el vaso que lleva más tiempo en el piso. Devuelve si se pudo. */
  regresar(x?: number, y?: number): boolean {
    const vaso = this.vasos.find((v) => v.estado === 'piso');
    if (!vaso) return false;
    const libre = (px: number, py: number) =>
      Math.max(Math.abs(px), Math.abs(py)) <= 425 &&
      Math.hypot(px - this.robot.x, py - this.robot.y) > 145 &&
      this.vasos.every((v) => v.estado !== 'pista' || Math.hypot(v.x - px, v.y - py) > 2 * VASO.boca + 4);
    if (x === undefined || y === undefined) {
      let intentos = 0;
      do {
        [x, y] = [(this.azar() * 2 - 1) * 400, (this.azar() * 2 - 1) * 400];
      } while (!libre(x, y) && ++intentos < 300);
    }
    if (!libre(x, y)) return false;
    // El vaso regresado pasa al final de la lista: el siguiente será otro.
    this.vasos = [...this.vasos.filter((v) => v !== vaso), this.nuevo(x, y, VASO.alto / 2 + 220)];
    if (this.fase === 'fin') {
      if (this.tiempo >= LIMITE) this.tiempo = 0;
      this.fase = 'busca';
    }
    return true;
  }

  private aMundo(px: number, py: number) {
    const { x, y, a } = this.robot;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [x + px * c - py * s, y + px * s + py * c] as const;
  }

  /** Vaso más cercano dentro del haz del sensor. */
  private ver(apertura: number) {
    const { x, y, a } = this.robot;
    let mejor: Vaso | null = null;
    let d = Infinity;
    for (const v of this.vasos) {
      if (v.estado !== 'pista' || v.z > VASO.alto) continue;
      const dv = Math.hypot(v.x - x, v.y - y);
      if (dv < d && Math.abs(norma(Math.atan2(v.y - y, v.x - x) - a)) < apertura) [mejor, d] = [v, dv];
    }
    return { vaso: mejor, d };
  }

  /** Un sensor de piso ve la línea negra (o el vacío). */
  private linea(sensores = SENSORES) {
    return sensores.some(([px, py]) => {
      const [x, y] = this.aMundo(px, py);
      return Math.max(Math.abs(x), Math.abs(y)) > PISTA - LINEA / 2;
    });
  }

  paso(dt: number) {
    const r = this.robot;
    if (this.fase !== 'fin') {
      this.tiempo += dt;
      if (this.limpia || this.tiempo >= LIMITE) {
        this.tiempo = Math.min(this.tiempo, LIMITE);
        this.fase = 'fin';
        this.festejo = this.limpia ? 1.1 : 0;
      }
    }
    let [v, w] = [0, 0];
    if (this.fase === 'fin' && this.festejo > 0) {
      // Pista limpia: da una vuelta en su lugar.
      this.festejo -= dt;
      w = 6 * this.sentido;
    }
    if (this.fase === 'busca') {
      w = 4.1 * this.sentido;
      const { vaso, d } = this.ver(0.07);
      this.alcance = Math.min(d, 900);
      if (vaso && Math.abs(r.v) < 60) {
        this.objetivo = vaso;
        this.fase = 'ataca';
      }
    } else if (this.fase === 'ataca') {
      v = RAPIDO;
      const o = this.objetivo;
      const d = o ? Math.hypot(o.x - r.x, o.y - r.y) : 0;
      this.alcance = Math.min(d, 900);
      // Corrige el rumbo hasta tocar el vaso; después empuja derecho.
      if (o && o.estado === 'pista' && d > 112) w = limitar(norma(Math.atan2(o.y - r.y, o.x - r.x) - r.a) * 14, -4, 4);
      if (this.linea()) this.fase = 'frena';
    } else if (this.fase === 'frena') {
      if (r.v < 20) {
        this.fase = 'retrocede';
        this.reversa = 150 + this.azar() * 170;
        // Gira hacia el lado donde queda más pista.
        this.sentido = Math.sin(Math.atan2(-r.y, -r.x) - r.a) >= 0 ? 1 : -1;
        // Si el vaso sigue en la orilla, llegó muy de lado: se acomoda para empujarlo de frente.
        const o = this.objetivo;
        if (o?.estado === 'pista') {
          const [mx, my] = [Math.abs(o.x), Math.abs(o.y)];
          // A los de esquina les entra en diagonal.
          const [ex, ey] = [mx >= my || mx > 400 ? 1 : 0, my > mx || my > 400 ? 1 : 0];
          const lejos = ex && ey ? 200 : 260;
          this.rodeo = { x: limitar(o.x - ex * Math.sign(o.x) * lejos, -370, 370), y: limitar(o.y - ey * Math.sign(o.y) * lejos, -370, 370), hasta: this.tiempo + 1.6 };
        }
      }
    } else if (this.fase === 'retrocede') {
      v = -560;
      this.reversa += r.v * dt;
      if (this.reversa <= 0 || this.linea(TRASEROS)) this.fase = this.rodeo ? 'rodea' : 'busca';
    } else if (this.fase === 'rodea') {
      const p = this.rodeo!;
      const falta = norma(Math.atan2(p.y - r.y, p.x - r.x) - r.a);
      w = limitar(falta * 12, -5, 5);
      v = Math.abs(falta) < 0.5 ? 460 : 0;
      if (Math.hypot(p.x - r.x, p.y - r.y) < 30 || this.tiempo > p.hasta || this.linea()) {
        const o = this.objetivo!;
        this.sentido = norma(Math.atan2(o.y - r.y, o.x - r.x) - r.a) >= 0 ? 1 : -1;
        this.rodeo = null;
        this.fase = 'busca';
      }
    }
    const freno = this.fase === 'frena' || v === 0 ? 9000 : 3600;
    r.v += limitar(v - r.v, -freno * dt, freno * dt);
    r.w += limitar(w - r.w, -60 * dt, 60 * dt);
    r.a = norma(r.a + r.w * dt);
    r.x += Math.cos(r.a) * r.v * dt;
    r.y += Math.sin(r.a) * r.v * dt;

    const antes = this.vasos.map((o) => [o.x, o.y] as const);
    for (const o of this.vasos) this.mover(o, dt);
    for (let i = 0; i < 5; i++) this.chocar();
    // En la pista, la velocidad del vaso sale de cuánto lo movieron los choques.
    this.vasos.forEach((o, i) => {
      if (o.estado !== 'pista') return;
      const [ax, ay] = antes[i]!;
      const [vx, vy] = [(o.x - ax) / dt, (o.y - ay) / dt];
      const k = Math.min(1, (RAPIDO * 1.05) / (Math.hypot(vx, vy) || 1));
      [o.vx, o.vy] = [vx * k, vy * k];
      if (Math.max(Math.abs(o.x), Math.abs(o.y)) > PISTA) this.tirar(o);
    });
  }

  private tirar(o: Vaso) {
    o.estado = 'cae';
    const [nx, ny] = Math.abs(o.x) > Math.abs(o.y) ? [Math.sign(o.x), 0] : [0, Math.sign(o.y)];
    const salida = o.vx * nx + o.vy * ny;
    if (salida < 210) {
      o.vx += nx * (210 - salida);
      o.vy += ny * (210 - salida);
    }
    o.rumbo = Math.atan2(o.vy, o.vx);
    o.vgiro = 1.5 + Math.hypot(o.vx, o.vy) / 260;
  }

  private mover(o: Vaso, dt: number) {
    const rapidez = Math.hypot(o.vx, o.vy);
    if (o.estado === 'pista') {
      const k = Math.max(0, 1 - (2300 * dt) / (rapidez || 1));
      [o.vx, o.vy] = [o.vx * k, o.vy * k];
      if (o.z > VASO.alto / 2) {
        // Vaso recién regresado: cae a la pista y rebota apenas.
        o.vz -= G * dt;
        o.z += o.vz * dt;
        if (o.z < VASO.alto / 2) [o.z, o.vz] = [VASO.alto / 2, Math.abs(o.vz) > 300 ? -o.vz * 0.22 : 0];
      }
    } else if (o.estado === 'cae') {
      const libre = Math.max(Math.abs(o.x), Math.abs(o.y)) - PISTA;
      o.vgiro += 42 * Math.sin(Math.min(o.giro + 0.05, Math.PI / 2)) * dt;
      o.vz -= G * limitar(libre / VASO.boca, 0, 1) * dt;
      o.giro += o.vgiro * dt;
      o.z += o.vz * dt;
      const suelo = PISO + apoyo(o.giro);
      if (o.z <= suelo) {
        o.z = suelo;
        o.vz = Math.abs(o.vz) * 0.26;
        o.vgiro *= 0.35;
        if (++o.rebotes >= 2) {
          o.estado = 'piso';
          o.giro = Math.min(o.giro, Math.PI);
          // Acostado, un cono no resbala: rueda en arco.
          const lado = this.azar() < 0.5 ? -1 : 1;
          const rueda = lado * (50 + this.azar() * 130);
          [o.vx, o.vy] = [o.vx * 0.2 - Math.sin(o.rumbo) * rueda, o.vy * 0.2 + Math.cos(o.rumbo) * rueda];
        } else {
          o.vx *= 0.42;
          o.vy *= 0.42;
        }
      }
    } else {
      o.giro += (ACOSTADO - o.giro) * Math.min(1, 14 * dt);
      o.vz -= G * dt;
      o.z = Math.max(PISO + apoyo(o.giro), o.z + o.vz * dt);
      const avance = -o.vx * Math.sin(o.rumbo) + o.vy * Math.cos(o.rumbo);
      const curva = (avance / 330) * dt;
      o.rumbo += curva;
      const [c, s] = [Math.cos(curva), Math.sin(curva)];
      const k = Math.max(0, 1 - (230 * dt) / (rapidez || 1));
      [o.vx, o.vy] = [(o.vx * c - o.vy * s) * k, (o.vx * s + o.vy * c) * k];
    }
    o.x += o.vx * dt;
    o.y += o.vy * dt;
  }

  private chocar() {
    const n = this.vasos.length;
    for (let i = 0; i < n; i++) {
      const a = this.vasos[i]!;
      if (a.estado === 'pista') this.empujar(a);
      if (a.estado === 'piso') {
        // Que no se meta debajo de la plataforma.
        const [mx, my] = [Math.abs(a.x), Math.abs(a.y)];
        if (mx < PISTA + 58 && my < PISTA + 58) {
          if (mx > my) a.x = Math.sign(a.x) * (PISTA + 58);
          else a.y = Math.sign(a.y) * (PISTA + 58);
        }
      }
      for (let j = i + 1; j < n; j++) {
        const b = this.vasos[j]!;
        if (a.estado !== b.estado || a.estado === 'cae') continue;
        const minimo = a.estado === 'pista' ? 2 * VASO.boca : 104;
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= minimo) continue;
        // En el piso se separan poco a poco; en la pista, de inmediato.
        const m = ((minimo - d) / 2 / d) * (a.estado === 'pista' ? 1 : 0.05);
        a.x -= dx * m;
        a.y -= dy * m;
        b.x += dx * m;
        b.y += dy * m;
      }
    }
  }

  /** Saca al vaso del contorno del robot por el camino más corto. */
  private empujar(o: Vaso) {
    if (o.z > VASO.alto) return;
    const r = this.robot;
    const [c, s] = [Math.cos(r.a), Math.sin(r.a)];
    const [lx, ly] = [(o.x - r.x) * c + (o.y - r.y) * s, -(o.x - r.x) * s + (o.y - r.y) * c];
    if (Math.hypot(lx, ly) > 150) return;
    let [mejor, px, py, dentro] = [Infinity, 0, 0, false];
    for (let i = 0, j = CONTORNO.length - 1; i < CONTORNO.length; j = i++) {
      const [ax, ay] = CONTORNO[j]!;
      const [bx, by] = CONTORNO[i]!;
      const [ex, ey] = [bx - ax, by - ay];
      const u = limitar(((lx - ax) * ex + (ly - ay) * ey) / (ex * ex + ey * ey), 0, 1);
      const [qx, qy] = [ax + ex * u, ay + ey * u];
      const d = Math.hypot(lx - qx, ly - qy);
      if (d < mejor) [mejor, px, py] = [d, qx, qy];
      if (by > ly !== ay > ly && lx < ((ax - bx) * (ly - by)) / (ay - by) + bx) dentro = !dentro;
    }
    if (!dentro && mejor >= VASO.boca) return;
    const signo = dentro ? -1 : 1;
    const [nx, ny] = [((lx - px) / (mejor || 1)) * signo, ((ly - py) / (mejor || 1)) * signo];
    const m = dentro ? VASO.boca + mejor : VASO.boca - mejor;
    o.x += (nx * c - ny * s) * m;
    o.y += (nx * s + ny * c) * m;
  }
}
