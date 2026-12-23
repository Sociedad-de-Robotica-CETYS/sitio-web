// Motor de la simulación de FinderBot: solo física y comportamiento, sin dibujo ni navegador.
// Unidades: milímetros, segundos y radianes. Origen en el centro de la pista; z = 0 es la superficie.
// Pista del reglamento de la SRC: blanca de 1 × 1 m con línea negra de 3/4" en la orilla y dos líneas perpendiculares
// al centro que el robot tampoco puede atravesar; 14 vasos en posiciones fijas, 2 minutos, robot de 15 × 15 cm.

export const PISTA = 500; // media pista
export const LINEA = 19; // línea negra de 3/4"
/** Las líneas perpendiculares van sobre x = 0, de cada orilla hasta aquí. */
export const PASO_LIBRE = 225;
export const PISO = -166; // el piso: la plataforma de la UTT mide 16.6 cm de alto
export const VASOS = 14;
export const LIMITE = 120;
export const VASO = { boca: 41, base: 28, alto: 114 };

/** Posición de los vasos en el diagrama del reglamento, en fracciones de media pista. */
const POSICIONES: readonly (readonly [number, number])[] = [
  [-0.596, 0.764],
  [0.504, 0.764],
  [-0.275, 0.625],
  [0.137, 0.625],
  [-0.864, 0.429],
  [0.82, 0.429],
  [0, 0.237],
  [0, -0.158],
  [-0.864, -0.276],
  [0.82, -0.276],
  [-0.275, -0.566],
  [0.137, -0.566],
  [-0.596, -0.665],
  [0.504, -0.665],
];

const TAU = Math.PI * 2;
const G = 7200;
const RAPIDO = 780;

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
/** Una corrida grabada: el robot sigue la ruta y la física solo mueve los vasos. */
export interface Guion {
  /** Segundos entre puntos. */
  paso: number;
  /** x, y (mm) y rumbo (grados) de cada punto, seguidos. */
  ruta: readonly number[];
  vasos: readonly (readonly [number, number])[];
}
export type Fase = 'busca' | 'ataca' | 'frena' | 'retrocede' | 'rodea' | 'fin';

/** Contorno del robot visto desde arriba (x al frente), del CAD más la cuchilla: las aletas forman un embudo. */
export const CONTORNO: readonly (readonly [number, number])[] = [
  [-70, -70],
  [70, -70],
  [75, -70],
  [63, -51],
  [63, 51],
  [75, 70],
  [70, 70],
  [-70, 70],
];
// Sensores de línea: los de adelante van en los dos huecos de la base; los de atrás, junto a las llantas.
const SENSORES: readonly (readonly [number, number])[] = [
  [51, -35],
  [51, 35],
];
const TRASEROS: typeof SENSORES = [
  [-58, -42],
  [-58, 42],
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
  /** Puntos por los que pasa para acomodarse antes de volver a intentar. */
  private ruta: (readonly [number, number])[] = [];
  private plazo = 0;
  /** Intentos seguidos con el mismo vaso: cada uno vuelve menos predecible el siguiente acomodo. */
  private terco = { vaso: null as Vaso | null, veces: 0 };
  /** Cuánto ha girado sin encontrar un vaso al que pueda llegar. */
  private vuelta = 0;
  private sentido = 1;
  private azar: () => number;

  private guion: Guion | null = null;

  constructor(azar: () => number = Math.random, guion?: Guion) {
    this.azar = azar;
    if (guion) {
      this.guion = guion;
      this.seguirGuion(0);
      this.vasos = guion.vasos.map(([x, y]) => this.nuevo(x, y));
      return;
    }
    // Sale de una de las dos mitades, viendo hacia el centro.
    const lado = azar() < 0.5 ? -1 : 1;
    this.robot.x = lado * 250;
    this.robot.a = (lado < 0 ? 0 : Math.PI) + (azar() - 0.5) * 2.4;
    this.sentido = azar() < 0.5 ? -1 : 1;
    // Colocados a mano: unos milímetros de diferencia en cada corrida.
    this.vasos = POSICIONES.map(([x, y]) => this.nuevo(x * PISTA + (azar() - 0.5) * 12, y * PISTA + (azar() - 0.5) * 12));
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

  /** ¿Está repitiendo una corrida grabada? */
  get grabada() {
    return this.guion !== null;
  }

  /** Pone al robot donde iba en ese momento de la grabación. Devuelve falso cuando se acaba. */
  private seguirGuion(dt: number): boolean {
    const { paso, ruta } = this.guion!;
    const n = ruta.length / 3 - 1;
    const u = this.tiempo / paso;
    if (u >= n) return false;
    const i = Math.floor(u);
    const f = u - i;
    // Curva suave (Catmull-Rom) entre los puntos grabados
    const en = (k: number) => {
      const p = (j: number) => ruta[Math.max(0, Math.min(n, j)) * 3 + k]!;
      const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    };
    const r = this.robot;
    const [x, y, a] = [en(0), en(1), (en(2) * Math.PI) / 180];
    if (dt > 0) {
      r.v = ((x - r.x) * Math.cos(a) + (y - r.y) * Math.sin(a)) / dt;
      r.w = norma(a - r.a) / dt;
    }
    [r.x, r.y, r.a] = [x, y, norma(a)];
    this.fase = r.v > 120 ? 'ataca' : r.v < -120 ? 'retrocede' : 'busca';
    this.alcance = this.fase === 'busca' ? 0 : Math.min(this.ver(0.12).d, 900);
    return true;
  }

  private aMundo(px: number, py: number) {
    const { x, y, a } = this.robot;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [x + px * c - py * s, y + px * s + py * c] as const;
  }

  /** ¿Ir derecho de un punto a otro atraviesa una de las líneas del centro? `margen` ensancha el cuerpo del robot. */
  private cruza(ax: number, ay: number, bx: number, by: number, margen = 0) {
    if (ax * bx > 0 || ax === bx) return false;
    return Math.abs(ay + ((by - ay) * ax) / (ax - bx)) > PASO_LIBRE - margen;
  }

  /** El vaso está parado sobre una de las líneas del centro: hay que quitarlo empujando de lado. */
  private enLinea(o: Vaso) {
    return Math.abs(o.x) < 46 && Math.abs(o.y) > PASO_LIBRE - 35;
  }

  /** Vaso más cercano dentro del haz del sensor al que se puede llegar sin atravesar una línea. */
  private ver(apertura: number) {
    const { x, y, a } = this.robot;
    let mejor: Vaso | null = null;
    let d = Infinity;
    for (const v of this.vasos) {
      if (v.estado !== 'pista' || v.z > VASO.alto) continue;
      const dv = Math.hypot(v.x - x, v.y - y);
      if (dv >= d || Math.abs(norma(Math.atan2(v.y - y, v.x - x) - a)) > apertura) continue;
      const llega = this.enLinea(v) ? Math.abs(v.x - x) > 1.4 * Math.abs(v.y - y) : !this.cruza(x, y, v.x, v.y, 70);
      if (llega) [mejor, d] = [v, dv];
    }
    return { vaso: mejor, d };
  }

  /** Un sensor de piso ve la línea negra (o el vacío). */
  private linea(sensores = SENSORES) {
    return sensores.some(([px, py]) => {
      const [x, y] = this.aMundo(px, py);
      if (Math.max(Math.abs(x), Math.abs(y)) > PISTA - LINEA / 2) return true;
      return Math.abs(y) > PASO_LIBRE && (Math.abs(x) < LINEA / 2 || this.cruza(this.robot.x, this.robot.y, x, y));
    });
  }

  /** Lleva al robot a un punto sin atravesar las líneas: si hace falta, por el hueco del centro. */
  private ir(x: number, y: number) {
    const [x0, y0] = [this.robot.x, this.robot.y];
    const lado = (v: number) => (v < 0 ? -170 : 170);
    this.ruta = this.cruza(x0, y0, x, y, 95) ? [[lado(x0), 0], [lado(x), 0], [x, y]] : [[x, y]];
    // Si está montado en una línea, primero se sale por donde entró.
    if (this.ruta.length < 3 && Math.abs(x0) < 85 && Math.abs(y0) > PASO_LIBRE - 80) this.ruta.unshift([Math.sign(x0 || 1) * 110, 0]);
    this.plazo = this.tiempo + 1.3 * this.ruta.length + 0.6;
    this.vuelta = 0;
  }

  /** Se acomoda detrás del vaso para sacarlo por la orilla más cercana, sin líneas de por medio. */
  private rodear(o: Vaso) {
    let mejor = { costo: Infinity, x: 0, y: 0 };
    const enLinea = this.enLinea(o);
    this.terco = { vaso: o, veces: this.terco.vaso === o ? this.terco.veces + 1 : 0 };
    const duda = 60 + 260 * Math.max(0, this.terco.veces - 2);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.71, 0.71], [0.71, -0.71], [-0.71, 0.71], [-0.71, -0.71]] as const) {
      const diagonal = dx !== 0 && dy !== 0;
      // En diagonal solo conviene para los de esquina.
      if (diagonal && Math.min(o.x * dx, o.y * dy) < 270) continue;
      const lejos = diagonal ? 230 : 210;
      const tope = enLinea ? 425 : 390;
      const [x, y] = [limitar(o.x - dx * lejos, -390, 390), limitar(o.y - dy * lejos, -tope, tope)];
      const salida = PISTA - Math.max(o.x * Math.sign(dx), o.y * Math.sign(dy), diagonal ? 0 : -PISTA);
      let costo = salida + 0.35 * Math.hypot(x - this.robot.x, y - this.robot.y);
      const [fx, fy] = [o.x + dx * salida, o.y + dy * salida];
      if (enLinea) costo = (dy ? 900 : 0) + 0.35 * Math.hypot(x - this.robot.x, y - this.robot.y);
      else if (this.cruza(x, y, fx, fy, 75)) costo += 900;
      if (Math.hypot(x - o.x, y - o.y) < 130) costo += 900;
      costo += this.azar() * duda;
      if (costo < mejor.costo) mejor = { costo, x, y };
    }
    this.ir(mejor.x, mejor.y);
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
    if (this.guion && this.fase !== 'fin') {
      // Si se acaba la grabación y alguien regresó un vaso, sigue por su cuenta.
      if (this.seguirGuion(dt)) return this.fisica(dt);
      this.guion = null;
      this.fase = 'busca';
    }
    let [v, w] = [0, 0];
    if (this.fase === 'fin' && this.festejo > 0) {
      // Pista limpia: da una vuelta en su lugar.
      this.festejo -= dt;
      w = 6 * this.sentido;
    }
    if (this.fase === 'busca') {
      w = 5.6 * this.sentido;
      this.vuelta += Math.abs(r.w) * dt;
      const { vaso, d } = this.ver(0.07);
      this.alcance = Math.min(d, 900);
      if (vaso && Math.abs(r.v) < 60) {
        this.objetivo = vaso;
        this.vuelta = 0;
        this.fase = 'ataca';
      } else if (this.vuelta > TAU * 1.05) {
        // Dio la vuelta completa y no hay ninguno al que llegue derecho: se acomoda para el más cercano.
        const quedan = this.vasos.filter((o) => o.estado === 'pista');
        const cerca = quedan.sort((p, q) => Math.hypot(p.x - r.x, p.y - r.y) - Math.hypot(q.x - r.x, q.y - r.y))[0];
        this.vuelta = 0;
        if (cerca) {
          this.objetivo = cerca;
          this.rodear(cerca);
          this.fase = 'rodea';
        }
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
        if (this.objetivo?.estado === 'pista') this.rodear(this.objetivo);
      }
    } else if (this.fase === 'retrocede') {
      v = -720;
      this.reversa += r.v * dt;
      if (this.reversa <= 0 || this.linea(TRASEROS)) this.fase = this.ruta.length ? 'rodea' : 'busca';
    } else if (this.fase === 'rodea') {
      const [px, py] = this.ruta[0]!;
      const falta = norma(Math.atan2(py - r.y, px - r.x) - r.a);
      w = limitar(falta * 12, -7, 7);
      v = Math.abs(falta) < 0.5 ? 640 : 0;
      this.alcance = 0;
      if (Math.hypot(px - r.x, py - r.y) < 34) this.ruta.shift();
      // Rumbo al hueco del centro no hay línea que cuidar: se está saliendo de ella.
      const linea = this.linea() && (Math.max(Math.abs(r.x), Math.abs(r.y)) > 390 || r.y * Math.sin(r.a) > 0) && r.v > 0;
      if (!this.ruta.length || this.tiempo > this.plazo || linea) {
        const o = this.objetivo;
        if (o) this.sentido = norma(Math.atan2(o.y - r.y, o.x - r.x) - r.a) >= 0 ? 1 : -1;
        this.ruta = [];
        this.objetivo = null;
        this.fase = linea ? 'frena' : 'busca';
      }
    }
    const freno = this.fase === 'frena' || v === 0 || v * r.v < 0 ? 14000 : 5200;
    r.v += limitar(v - r.v, -freno * dt, freno * dt);
    r.w += limitar(w - r.w, -60 * dt, 60 * dt);
    r.a = norma(r.a + r.w * dt);
    r.x += Math.cos(r.a) * r.v * dt;
    r.y += Math.sin(r.a) * r.v * dt;
    this.fisica(dt);
  }

  private fisica(dt: number) {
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
      // Con el centro casi en la orilla ya no se sostiene.
      if (Math.max(Math.abs(o.x), Math.abs(o.y)) > PISTA - 8) this.tirar(o);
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
