// Motor 3D de las escenas del sitio, sobre un canvas 2D y sin librerías: cámara en perspectiva, caras planas con luz
// y dibujo de atrás hacia adelante. Unidades: milímetros. x y y sobre el piso, z hacia arriba.
export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];
export type RGB = readonly [number, number, number];

export const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unir = (a: V3): V3 => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
export const TAU = Math.PI * 2;
/** Ángulo entre -π y π. */
export const norma = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
export const limitar = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
export const LUZ = unir([-0.55, -0.35, 1.1]);

/** Una cara de un modelo: su contorno (antihorario visto desde afuera), sus huecos, su normal y su color. */
export interface Cara {
  v: readonly (readonly V3[])[];
  n: V3;
  /** Centro, para ordenar por distancia. */
  m: V3;
  color: RGB;
  /** Se ilumina: toma el color que indique la escena. */
  led?: boolean;
}
/** Grupos en orden de dibujo: cada uno tapa a los anteriores; dentro de un grupo se ordena por distancia. */
export type Modelo = readonly (readonly Cara[])[];

export interface Pose {
  x: number;
  y: number;
  z?: number;
  /** Rumbo. */
  a: number;
  /** Cuánto levanta la nariz. */
  cabeceo?: number;
  alabeo?: number;
}

/** Envolvente convexa (cadena monótona de Andrew). */
export function envolvente(ps: V2[]): V2[] {
  const o = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const giro = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const media = (lista: V2[]) => {
    const h: V2[] = [];
    for (const p of lista) {
      while (h.length > 1 && giro(h[h.length - 2]!, h[h.length - 1]!, p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return [...media(o), ...media(o.reverse())];
}

export const circulo = (x: number, y: number, r: number, z: number, lados = 48): V3[] =>
  Array.from({ length: lados }, (_, i) => [x + r * Math.cos((i / lados) * TAU), y + r * Math.sin((i / lados) * TAU), z] as const);

export class Lienzo3D {
  readonly ctx: CanvasRenderingContext2D;
  readonly lienzo: HTMLCanvasElement;
  ojo: V3 = [0, 0, 0];
  protected der: V3 = [1, 0, 0];
  protected arr: V3 = [0, 0, 1];
  protected fre: V3 = [0, 1, 0];
  protected f = 1;
  protected cx = 0;
  protected cy = 0;
  ancho = 1;
  alto = 1;
  dpr = 1;

  constructor(lienzo: HTMLCanvasElement) {
    this.lienzo = lienzo;
    this.ctx = lienzo.getContext('2d')!;
  }

  /** Toma el tamaño del elemento en la página. */
  medirLienzo() {
    const caja = this.lienzo.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    [this.ancho, this.alto] = [caja.width || 1, caja.height || 1];
    this.lienzo.width = Math.round(this.ancho * this.dpr);
    this.lienzo.height = Math.round(this.alto * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /** Cámara que ve hacia `mira` desde un azimut, una elevación y una distancia. */
  orbita(az: number, el: number, r: number, mira: V3 = [0, 0, 0]) {
    this.ojo = [mira[0] + Math.cos(az) * Math.cos(el) * r, mira[1] + Math.sin(az) * Math.cos(el) * r, mira[2] + Math.sin(el) * r];
    this.fre = unir(resta(mira, this.ojo));
    this.der = unir(cruz(this.fre, [0, 0, 1]));
    this.arr = cruz(this.der, this.fre);
  }
  /** Escala y centro del cuadro. */
  lente(f: number, cx: number, cy: number) {
    [this.f, this.cx, this.cy] = [f, cx, cy];
  }
  /** Escala y centro para que quepan esos puntos, vistos con la cámara actual. */
  encuadre(puntos: readonly V3[], margen = 0): [number, number, number] {
    const antes = [this.f, this.cx, this.cy] as const;
    this.lente(1, 0, 0);
    const ps = puntos.map((p) => this.pro(p));
    this.lente(...antes);
    const [x0, x1] = [Math.min(...ps.map((p) => p[0])), Math.max(...ps.map((p) => p[0]))];
    const [y0, y1] = [Math.min(...ps.map((p) => p[1])), Math.max(...ps.map((p) => p[1]))];
    const f = Math.min((this.ancho - 2 * margen) / (x1 - x0), (this.alto - 2 * margen) / (y1 - y0));
    return [f, this.ancho / 2 - (f * (x0 + x1)) / 2, this.alto / 2 - (f * (y0 + y1)) / 2];
  }

  pro(p: V3): V2 {
    const d = resta(p, this.ojo);
    const k = this.f / punto(d, this.fre);
    return [this.cx + punto(d, this.der) * k, this.cy - punto(d, this.arr) * k];
  }
  /** Distancia a la cámara, hacia el frente. */
  lejos(p: V3) {
    return punto(resta(p, this.ojo), this.fre);
  }
  /** Punto del plano z bajo una coordenada del canvas (píxeles CSS). */
  aPlano(sx: number, sy: number, z = 0): V2 {
    const [a, b] = [(sx - this.cx) / this.f, -(sy - this.cy) / this.f];
    const rayo = [0, 1, 2].map((i) => this.fre[i]! + this.der[i]! * a + this.arr[i]! * b) as unknown as V3;
    const t = (z - this.ojo[2]) / rayo[2];
    return [this.ojo[0] + rayo[0] * t, this.ojo[1] + rayo[1] * t];
  }

  limpiar() {
    this.ctx.clearRect(0, 0, this.ancho, this.alto);
  }
  trazo(ps: readonly V2[], cerrado = true) {
    const c = this.ctx;
    c.beginPath();
    ps.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    if (cerrado) c.closePath();
  }
  poli(ps: readonly V3[], relleno: string | CanvasGradient) {
    this.trazo(ps.map((p) => this.pro(p)));
    this.ctx.fillStyle = relleno;
    this.ctx.fill();
  }
  /** Tira plana sobre el piso, de cierto ancho, a lo largo de una línea. */
  tira(ps: readonly V2[], ancho: number, z: number, relleno: string, cerrada = false) {
    const n = ps.length;
    const lado = (s: number) =>
      ps.map((p, i): V3 => {
        const a = ps[cerrada ? (i + n - 1) % n : Math.max(0, i - 1)]!;
        const b = ps[cerrada ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [p[0] - ((b[1] - a[1]) / l) * s, p[1] + ((b[0] - a[0]) / l) * s, z];
      });
    const [izq, der] = [lado(ancho / 2), lado(-ancho / 2)];
    const c = this.ctx;
    if (!cerrada) return this.poli([...izq, ...der.reverse()], relleno);
    c.beginPath();
    for (const l of [izq, der]) {
      l.forEach((p, i) => {
        const q = this.pro(p);
        if (i) c.lineTo(q[0], q[1]);
        else c.moveTo(q[0], q[1]);
      });
      c.closePath();
    }
    c.fillStyle = relleno;
    c.fill('evenodd');
  }
  /** Dibuja en 2D sobre un plano: `o` es el origen y `u`, `v` a dónde llegan 100 unidades de cada eje. */
  enPlano(o: V3, u: V3, v: V3, pinta: (c: CanvasRenderingContext2D) => void) {
    const [a, b, d] = [this.pro(o), this.pro(u), this.pro(v)];
    const c = this.ctx;
    c.save();
    c.transform((b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (d[0] - a[0]) / 100, (d[1] - a[1]) / 100, a[0], a[1]);
    pinta(c);
    c.restore();
  }
  /** ¿La cámara y el punto quedan del mismo lado de alguna cara de una caja centrada? Entonces va delante de ella. */
  delante(x: number, y: number, ox: number, oy: number, sx: number, sy: number) {
    return (x > sx && ox > sx) || (x < -sx && ox < -sx) || (y > sy && oy > sy) || (y < -sy && oy < -sy);
  }

  /** Dibuja un modelo en una pose. `led` es el color de sus luces y `s` su escala. */
  modelo(modelo: Modelo, pose: Pose, led = 'rgb(255 197 46)', s = 1) {
    const { x, y, z = 0, a, cabeceo = 0, alabeo = 0 } = pose;
    const [ca, sa, cp, sp, cr, sr] = [Math.cos(a), Math.sin(a), Math.cos(cabeceo), Math.sin(cabeceo), Math.cos(alabeo), Math.sin(alabeo)];
    // Columnas de la rotación: frente, izquierda y arriba del modelo, vistas desde el mundo.
    const X: V3 = [ca * cp, sa * cp, sp];
    const Y: V3 = [-sa * cr + ca * sp * sr, ca * cr + sa * sp * sr, -cp * sr];
    const Z: V3 = [-sa * sr - ca * sp * cr, ca * sr - sa * sp * cr, cp * cr];
    const gira = (p: V3): V3 => [p[0] * X[0] + p[1] * Y[0] + p[2] * Z[0], p[0] * X[1] + p[1] * Y[1] + p[2] * Z[1], p[0] * X[2] + p[1] * Y[2] + p[2] * Z[2]];
    const o = resta(this.ojo, [x, y, z]);
    const ojo: V3 = [punto(o, X) / s, punto(o, Y) / s, punto(o, Z) / s];
    const luz: V3 = [punto(LUZ, X), punto(LUZ, Y), punto(LUZ, Z)];
    const c = this.ctx;
    c.lineJoin = 'round';
    c.lineWidth = 0.6;
    for (const grupo of modelo) {
      const caras: { cara: Cara; d: number }[] = [];
      for (const cara of grupo) {
        const h = resta(ojo, cara.m);
        if (punto(cara.n, h) > 0) caras.push({ cara, d: Math.hypot(...h) });
      }
      caras.sort((p, q) => q.d - p.d);
      for (const { cara } of caras) {
        const k = 0.5 + 0.75 * Math.max(0, punto(cara.n, luz));
        const color = cara.led ? led : `rgb(${cara.color.map((v) => Math.min(255, Math.round(v * k))).join(' ')})`;
        c.beginPath();
        for (const lazo of cara.v) {
          lazo.forEach((p, i) => {
            const g = gira(p);
            const q = this.pro([g[0] * s + x, g[1] * s + y, g[2] * s + z]);
            if (i) c.lineTo(q[0], q[1]);
            else c.moveTo(q[0], q[1]);
          });
          c.closePath();
        }
        c.fillStyle = color;
        c.fill('evenodd');
        // Un trazo del mismo color tapa las rendijas entre caras.
        c.strokeStyle = color;
        c.stroke();
      }
    }
  }
}
