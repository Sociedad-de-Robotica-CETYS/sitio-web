// Dibuja la simulación de FinderBot en 3D sobre un canvas, sin librerías: proyección en perspectiva
// y orden de atrás hacia adelante. Los colores salen de la identidad de la SRC (tokens.css).
import { CONTORNO, LINEA, PASO_LIBRE, PISO, PISTA, VASO, type Corrida, type Vaso } from './finderbot';
import { ROBOT } from './robot-finderbot';

type V3 = readonly [number, number, number];
type V2 = readonly [number, number];
const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unir = (a: V3): V3 => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const LUZ = unir([-0.55, -0.35, 1.1]);
const SOMBRA: V2 = [0.34, 0.2]; // desplazamiento de la sombra por milímetro de altura
/** Cuánto se mece la cámara a cada lado, en radianes. */
export const VAIVEN = 0.1;
const LADOS = 22;
const CIRCULO = Array.from({ length: LADOS }, (_, i) => [Math.cos((i / LADOS) * Math.PI * 2), Math.sin((i / LADOS) * Math.PI * 2)] as const);

/** Envolvente convexa (cadena monótona de Andrew). */
function envolvente(ps: V2[]): V2[] {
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

export class Escena {
  private ctx: CanvasRenderingContext2D;
  private ojo: V3 = [0, 0, 0];
  private der: V3 = [1, 0, 0];
  private arr: V3 = [0, 0, 1];
  private fre: V3 = [0, 1, 0];
  private f = 1;
  private cx = 0;
  private cy = 0;
  /** Encuadre de toda la pista. */
  private f0 = 1;
  private cx0 = 0;
  private cy0 = 0;
  private ancho = 1;
  private alto = 1;
  private lienzo: HTMLCanvasElement;

  constructor(lienzo: HTMLCanvasElement) {
    this.lienzo = lienzo;
    this.ctx = lienzo.getContext('2d')!;
  }

  /** Ajusta el tamaño y encuadra la pista con el piso alrededor. */
  medir() {
    const caja = this.lienzo.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    [this.ancho, this.alto] = [caja.width, caja.height];
    this.lienzo.width = Math.round(caja.width * dpr);
    this.lienzo.height = Math.round(caja.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    [this.f0, this.cx0, this.cy0] = [1, 0, 0];
    // Hasta aquí llegan los vasos al rodar (medido en miles de caídas), en los dos extremos del vaivén.
    const [largo, corto] = [745, 520];
    const ps = [-VAIVEN, VAIVEN].flatMap((v) => {
      this.camara(v);
      return [-1, 1].flatMap((i) =>
        [-1, 1].flatMap((j) => [this.pro([i * largo, j * corto, PISO]), this.pro([i * corto, j * largo, PISO]), this.pro([i * PISTA, j * PISTA, 90])]),
      );
    });
    const [x0, x1] = [Math.min(...ps.map((p) => p[0])), Math.max(...ps.map((p) => p[0]))];
    const [y0, y1] = [Math.min(...ps.map((p) => p[1])), Math.max(...ps.map((p) => p[1]))];
    this.f0 = Math.min(this.ancho / (x1 - x0), this.alto / (y1 - y0));
    this.cx0 = this.ancho / 2 - (this.f0 * (x0 + x1)) / 2;
    this.cy0 = this.alto / 2 - (this.f0 * (y0 + y1)) / 2;
    this.camara(0);
  }

  /**
   * Cámara a la altura de alguien de pie junto a la pista; `vaiven` la mece un poco.
   * `cerca` va de 0 (toda la pista) a 1 (siguiendo al robot, más abajo y con más acercamiento).
   */
  camara(vaiven: number, cerca = 0, x = 0, y = 0) {
    const mezcla = (a: number, b: number) => a + (b - a) * cerca;
    const [az, el, r] = [-1.02 + vaiven, mezcla(0.72, 0.5), mezcla(2700, 1550)];
    const mira: V3 = [x * cerca, y * cerca, mezcla(-40, 20)];
    this.ojo = [mira[0] + Math.cos(az) * Math.cos(el) * r, mira[1] + Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r];
    // El centro del cuadro pasa del encuadre de la pista al del robot.
    [this.f, this.cx, this.cy] = [this.f0 * mezcla(1, 1.75), mezcla(this.cx0, this.ancho / 2), mezcla(this.cy0, this.alto * 0.56)];
    this.fre = unir(resta(mira, this.ojo));
    this.der = unir(cruz(this.fre, [0, 0, 1]));
    this.arr = cruz(this.der, this.fre);
  }

  private pro(p: V3): V2 {
    const d = resta(p, this.ojo);
    const k = this.f / punto(d, this.fre);
    return [this.cx + punto(d, this.der) * k, this.cy - punto(d, this.arr) * k];
  }

  /** Punto de la pista bajo una coordenada del canvas (en píxeles CSS). */
  aPista(sx: number, sy: number): V2 {
    const [a, b] = [(sx - this.cx) / this.f, -(sy - this.cy) / this.f];
    const rayo: V3 = [0, 1, 2].map((i) => this.fre[i]! + this.der[i]! * a + this.arr[i]! * b) as unknown as V3;
    const t = -this.ojo[2] / rayo[2];
    return [this.ojo[0] + rayo[0] * t, this.ojo[1] + rayo[1] * t];
  }

  private trazo(ps: readonly V2[]) {
    const c = this.ctx;
    c.beginPath();
    ps.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
  }
  private poli(ps: readonly V3[], relleno: string) {
    this.trazo(ps.map((p) => this.pro(p)));
    this.ctx.fillStyle = relleno;
    this.ctx.fill();
  }

  /** ¿La cámara y el objeto quedan del mismo lado de una cara de la caja? Entonces va delante de ella. */
  private delante(x: number, y: number, ox: number, oy: number, sx: number, sy: number) {
    return (x > sx && ox > sx) || (x < -sx && ox < -sx) || (y > sy && oy > sy) || (y < -sy && oy < -sy);
  }

  dibujar(corrida: Corrida, haz: boolean) {
    const c = this.ctx;
    const r = corrida.robot;
    c.clearRect(0, 0, this.ancho, this.alto);
    const lejos = (o: Vaso) => punto(resta([o.x, o.y, o.z], this.ojo), this.fre);
    const orden = [...corrida.vasos].sort((a, b) => lejos(b) - lejos(a));
    const caidos = orden.filter((o) => o.estado === 'piso' || (o.estado === 'cae' && o.z < 20));
    const atras = caidos.filter((o) => !this.delante(o.x, o.y, this.ojo[0], this.ojo[1], PISTA, PISTA));
    const arriba = orden.filter((o) => !caidos.includes(o));
    const [ca, sa] = [Math.cos(r.a), Math.sin(r.a)];
    const local = (x: number, y: number): V2 => [(x - r.x) * ca + (y - r.y) * sa, -(x - r.x) * sa + (y - r.y) * ca];
    const ojoLocal = local(this.ojo[0], this.ojo[1]);

    // Piso: sombra de la plataforma y de los vasos caídos
    const s = PISTA + 34;
    this.poli([[-s + 40, -s, PISO], [s + 70, -s, PISO], [s + 70, s + 40, PISO], [-s + 40, s + 40, PISO]], 'rgb(0 18 38 / 0.42)');
    for (const o of caidos) this.sombra(o, PISO, 'rgb(0 18 38 / 0.38)');
    atras.forEach((o) => this.vaso(o));

    this.plataforma();

    // Superficie: haz del sensor y sombras
    if (haz && (corrida.fase === 'busca' || corrida.fase === 'ataca')) this.haz(corrida);
    for (const o of arriba) if (o.estado === 'pista') this.sombra(o, 0, 'rgb(0 31 63 / 0.2)');
    this.poli(CONTORNO.map(([x, y]) => [r.x + x * ca - y * sa + 12, r.y + x * sa + y * ca + 7, 0] as const), 'rgb(0 31 63 / 0.3)');

    const frente: Vaso[] = [];
    for (const o of arriba) {
      const [lx, ly] = local(o.x, o.y);
      if (this.delante(lx, ly, ojoLocal[0], ojoLocal[1], 68, 68)) frente.push(o);
      else this.vaso(o);
    }
    this.robot(corrida, ca, sa);
    for (const o of [...frente, ...caidos.filter((o) => !atras.includes(o))]) this.vaso(o);
  }

  private plataforma() {
    const p = PISTA;
    const lados: [V3, V3, V2][] = [
      [[-p, -p, 0], [p, -p, 0], [0, -1]],
      [[p, -p, 0], [p, p, 0], [1, 0]],
      [[p, p, 0], [-p, p, 0], [0, 1]],
      [[-p, p, 0], [-p, -p, 0], [-1, 0]],
    ];
    for (const [a, b, n] of lados) {
      if ((this.ojo[0] - a[0]) * n[0] + (this.ojo[1] - a[1]) * n[1] <= 0) continue;
      const luz = 0.5 + 0.5 * Math.max(0, n[0] * LUZ[0] + n[1] * LUZ[1] + 0.35);
      this.poli([a, b, [b[0], b[1], PISO], [a[0], a[1], PISO]], `rgb(${Math.round(232 * luz + 14)} ${Math.round(226 * luz + 26)} ${Math.round(214 * luz + 44)})`);
      this.letrero(a, b);
      this.muesca(a, b);
    }
    this.poli([[-p, -p, 0], [p, -p, 0], [p, p, 0], [-p, p, 0]], '#15181b');
    const q = p - LINEA;
    this.poli([[-q, -q, 0], [q, -q, 0], [q, q, 0], [-q, q, 0]], '#f6f8fb');
    // Las dos líneas perpendiculares del reglamento
    for (const s of [-1, 1]) this.poli([[-LINEA / 2, s * PASO_LIBRE, 0], [LINEA / 2, s * PASO_LIBRE, 0], [LINEA / 2, s * q, 0], [-LINEA / 2, s * q, 0]], '#15181b');
  }

  /** «SRC» en el costado de la plataforma, donde la UTT pone su letrero. */
  private letrero(a: V3, b: V3) {
    const c = this.ctx;
    const en = (u: number, z: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z];
    const [o, x, y] = [this.pro(en(0.5, -98)), this.pro(en(0.6, -98)), this.pro(en(0.5, -198))];
    c.save();
    c.transform((x[0] - o[0]) / 100, (x[1] - o[1]) / 100, (y[0] - o[0]) / 100, (y[1] - o[1]) / 100, o[0], o[1]);
    c.font = "800 86px Archivo, system-ui, sans-serif";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#003363';
    c.fillText('SRC', 0, 4);
    c.restore();
  }

  /** La muesca para el cable al centro de cada costado, como en la pista de la UTT. */
  private muesca(a: V3, b: V3) {
    const ps = Array.from({ length: 13 }, (_, i): V3 => {
      const [u, z] = [0.5 - 0.026 * Math.cos((i * Math.PI) / 12), -12 - 26 * Math.sin((i * Math.PI) / 12)];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z];
    });
    const orilla = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0];
    this.poli([orilla(0.474), ...ps, orilla(0.526)], '#0b1a2b');
  }

  private haz(corrida: Corrida) {
    const { x, y, a } = corrida.robot;
    const c = this.ctx;
    c.save();
    const p = PISTA;
    this.trazo([[-p, -p, 0], [p, -p, 0], [p, p, 0], [-p, p, 0]].map((v) => this.pro(v as unknown as V3)));
    c.clip();
    const abre = 0.11;
    const largo = corrida.alcance;
    const [n1, n2] = [this.pro([x, y, 0]), this.pro([x + Math.cos(a) * largo, y + Math.sin(a) * largo, 0])];
    const g = c.createLinearGradient(n1[0], n1[1], n2[0], n2[1]);
    g.addColorStop(0, 'rgb(255 190 20 / 0.75)');
    g.addColorStop(1, corrida.fase === 'ataca' ? 'rgb(255 190 20 / 0.6)' : 'rgb(255 190 20 / 0.12)');
    const arco = [-1, -0.5, 0, 0.5, 1].map((k) => [x + Math.cos(a + abre * k) * largo, y + Math.sin(a + abre * k) * largo, 0] as const);
    this.poli([[x, y, 0], ...arco], '#0000');
    c.fillStyle = g;
    c.fill();
    c.restore();
  }

  private ejes(o: Vaso) {
    const [sg, cg, cr, sr] = [Math.sin(o.giro), Math.cos(o.giro), Math.cos(o.rumbo), Math.sin(o.rumbo)];
    const e: V3 = [sg * cr, sg * sr, cg]; // de la boca a la base
    const u: V3 = [-sr, cr, 0];
    const w: V3 = [cg * cr, cg * sr, -sg];
    return { e, u, w };
  }
  private aro(o: Vaso, { e, u, w }: { e: V3; u: V3; w: V3 }, t: number, radio: number): V3[] {
    const h = VASO.alto / 2;
    return CIRCULO.map(([c, s]) => [0, 1, 2].map((i) => [o.x, o.y, o.z][i]! + e[i]! * h * t + (u[i]! * c + w[i]! * s) * radio) as unknown as V3);
  }

  private sombra(o: Vaso, z: number, color: string) {
    const ej = this.ejes(o);
    const cae = (p: V3): V2 => this.pro([p[0] + (p[2] - z) * SOMBRA[0], p[1] + (p[2] - z) * SOMBRA[1], z]);
    this.trazo(envolvente([...this.aro(o, ej, -1, VASO.boca), ...this.aro(o, ej, 1, VASO.base)].map(cae)));
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  private vaso(o: Vaso) {
    const c = this.ctx;
    const ej = this.ejes(o);
    const h = VASO.alto / 2;
    const [boca, base] = [this.aro(o, ej, -1, VASO.boca), this.aro(o, ej, 1, VASO.base)];
    const [pBoca, pBase] = [boca.map((p) => this.pro(p)), base.map((p) => this.pro(p))];
    this.trazo(envolvente([...pBoca, ...pBase]));
    // Sombreado de lado a lado del cono, perpendicular a su eje en pantalla
    const centro = this.pro([o.x, o.y, o.z]);
    const punta = this.pro([o.x + ej.e[0] * h, o.y + ej.e[1] * h, o.z + ej.e[2] * h]);
    let [nx, ny] = [-(punta[1] - centro[1]), punta[0] - centro[0]];
    const n = Math.hypot(nx, ny);
    if (n < 1) [nx, ny] = [1, 0];
    else [nx, ny] = [nx / n, ny / n];
    if (nx < 0 || (Math.abs(nx) < 0.05 && ny < 0)) [nx, ny] = [-nx, -ny];
    const radio = Math.max(...pBoca.map((p) => Math.abs((p[0] - centro[0]) * nx + (p[1] - centro[1]) * ny)));
    const g = c.createLinearGradient(centro[0] - nx * radio, centro[1] - ny * radio, centro[0] + nx * radio, centro[1] + ny * radio);
    g.addColorStop(0, '#dfe7ef');
    g.addColorStop(0.32, '#ffffff');
    g.addColorStop(0.62, '#dbe3ec');
    g.addColorStop(1, '#9fb0c2');
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgb(0 51 99 / 0.35)';
    c.lineWidth = Math.max(0.6, this.f / 5200);
    c.stroke();
    // Reborde de la boca: solo el tramo que mira a la cámara
    const reborde = this.aro(o, ej, -0.84, VASO.boca - 1);
    const visible = reborde.map((p) => {
      const eje: V3 = [o.x - ej.e[0] * h * 0.84, o.y - ej.e[1] * h * 0.84, o.z - ej.e[2] * h * 0.84];
      return punto(resta(p, eje), resta(this.ojo, p)) > 0;
    });
    const inicio = visible.findIndex((v, i) => v && !visible[(i + LADOS - 1) % LADOS]);
    if (inicio >= 0) {
      c.beginPath();
      for (let i = 0; i < LADOS && visible[(inicio + i) % LADOS]; i++) {
        const p = this.pro(reborde[(inicio + i) % LADOS]!);
        if (i) c.lineTo(p[0], p[1]);
        else c.moveTo(p[0], p[1]);
      }
      c.stroke();
    }
    // Base cerrada o boca abierta, la que quede hacia la cámara
    const lado = (t: number) => punto(ej.e, resta(this.ojo, [o.x + ej.e[0] * h * t, o.y + ej.e[1] * h * t, o.z + ej.e[2] * h * t])) * t > 0;
    if (lado(1)) {
      this.trazo(pBase);
      c.fillStyle = ej.e[2] > 0.5 ? '#ffffff' : '#e8eef4';
      c.fill();
      c.stroke();
    } else if (lado(-1)) {
      this.trazo(pBoca);
      c.fillStyle = '#8fa2b6';
      c.fill();
      c.stroke();
      // El fondo del vaso solo se ve a través de la boca.
      c.save();
      c.clip();
      this.trazo(this.aro(o, ej, 0.4, VASO.base + 3).map((p) => this.pro(p)));
      c.fillStyle = '#74889d';
      c.fill();
      c.restore();
    }
  }

  private robot(corrida: Corrida, ca: number, sa: number) {
    const { x, y } = corrida.robot;
    const c = this.ctx;
    const led = corrida.fase === 'ataca' ? 'rgb(90 235 140)' : 'rgb(255 197 46)';
    const gira = (p: V3): V3 => [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca, p[2]];
    // La cámara y la luz vistas desde el robot: así las normales del modelo no se recalculan.
    const o = resta(this.ojo, [x, y, 0]);
    const ojo: V3 = [o[0] * ca + o[1] * sa, -o[0] * sa + o[1] * ca, o[2]];
    c.lineJoin = 'round';
    for (const grupo of ROBOT) {
      const caras = grupo
        .map((cara) => ({ cara, d: Math.hypot(...resta(ojo, cara.m)) }))
        .filter(({ cara }) => punto(cara.n, resta(ojo, cara.m)) > 0)
        .sort((a, b) => b.d - a.d);
      for (const { cara } of caras) {
        const luz = 0.5 + 0.75 * Math.max(0, punto(gira(cara.n), LUZ));
        const color = cara.led ? led : `rgb(${cara.color.map((k) => Math.min(255, Math.round(k * luz))).join(' ')})`;
        c.beginPath();
        for (const lazo of cara.v) {
          lazo.forEach((p, i) => {
            const g = gira(p);
            const q = this.pro([g[0] + x, g[1] + y, g[2]]);
            if (i) c.lineTo(q[0], q[1]);
            else c.moveTo(q[0], q[1]);
          });
          c.closePath();
        }
        c.fillStyle = color;
        c.fill('evenodd');
        // Un trazo del mismo color tapa las rendijas entre caras.
        c.strokeStyle = color;
        c.lineWidth = 0.6;
        c.stroke();
      }
    }
  }
}
