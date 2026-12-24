// Dibujo 3D de los combates de sumo.
import type { Modelo } from './3d';
import { circulo, limitar, Lienzo3D, mezcla, type V3 } from './3d';
import { ALTO, NEGRO, RING, type Combate, type Luchador } from './sumo';

interface Chispa {
  p: [number, number, number];
  v: [number, number, number];
  vida: number;
}
export interface EstiloSumo {
  src: Modelo;
  rival: Modelo;
  /** 3 kg: choques con chispas y sacudida. */
  pesado?: boolean;
}

export class EscenaSumo extends Lienzo3D {
  private lente0: [number, number, number] = [1, 0, 0];
  private chispas: Chispa[] = [];
  private sacudida = 0;
  private foco = { x: 0, y: 0, cerca: 0 };
  private estilo: EstiloSumo;
  /** Vaivén de la cámara, en radianes. */
  vaiven = 0;

  constructor(lienzo: HTMLCanvasElement, estilo: EstiloSumo) {
    super(lienzo);
    this.estilo = estilo;
  }

  medir() {
    this.medirLienzo();
    this.camara(0);
    this.lente0 = this.encuadre([...circulo(0, 0, RING + 30, -ALTO, 24), ...circulo(0, 0, RING - 60, 70, 24)], 10);
  }

  /** Sigue un poco el centro de la acción y se acerca cuando se traban. */
  private camara(cerca: number) {
    this.orbita(-1.05 + this.vaiven, mezcla(0.74, 0.62, cerca), 2100, [this.foco.x * 0.12 * cerca, this.foco.y * 0.12 * cerca, 0]);
  }

  /** Efectos que no cambian la pelea: cámara, chispas y sacudida. */
  animar(c: Combate, dt: number) {
    const [mx, my] = [(c.src.x + c.rival.x) / 2, (c.src.y + c.rival.y) / 2];
    const cerca = c.fase === 'pelea' && Math.hypot(c.src.x - c.rival.x, c.src.y - c.rival.y) < 150 ? 1 : 0;
    const k = 1 - Math.exp(-2.4 * dt);
    this.foco.x += (mx - this.foco.x) * k;
    this.foco.y += (my - this.foco.y) * k;
    this.foco.cerca += (cerca - this.foco.cerca) * k;
    if (c.golpe) {
      const { x, y, fuerza } = c.golpe;
      if (this.estilo.pesado) {
        this.sacudida = 5 * fuerza;
        for (let i = 0; i < 6 + 16 * fuerza; i++) {
          const [a, r] = [Math.random() * Math.PI * 2, 200 + Math.random() * 700 * fuerza];
          this.chispas.push({ p: [x, y, 8], v: [Math.cos(a) * r, Math.sin(a) * r, 120 + Math.random() * 420], vida: 0.25 + Math.random() * 0.3 });
        }
      }
      c.golpe = null;
    }
    this.sacudida *= Math.exp(-9 * dt);
    for (const q of this.chispas) {
      q.vida -= dt;
      q.v[2] -= 1900 * dt;
      for (const i of [0, 1, 2] as const) q.p[i] += q.v[i] * dt;
      if (q.p[2] < 1 && Math.hypot(q.p[0], q.p[1]) < RING) [q.p[2], q.v[2]] = [1, -q.v[2] * 0.4];
    }
    this.chispas = this.chispas.filter((q) => q.vida > 0);
  }

  dibujar(c: Combate) {
    const cerca = this.foco.cerca;
    this.camara(cerca);
    const [f, cx, cy] = this.lente0;
    const s = this.sacudida;
    this.lente(f * mezcla(1, 1.05, cerca), cx + (Math.random() - 0.5) * s * 2, cy + (Math.random() - 0.5) * s * 2);
    this.limpiar();
    const g = this.ctx;

    this.poli(circulo(34, 24, RING + 14, -ALTO), 'rgb(0 14 32 / 0.45)');
    const orden = [c.src, c.rival].sort((a, b) => this.lejos([b.x, b.y, b.z]) - this.lejos([a.x, a.y, a.z]));
    // Los que ya cayeron por el lado de allá van detrás del ring.
    const detras = orden.filter((l) => l.z < -8 && l.x * this.ojo[0] + l.y * this.ojo[1] < 0);
    detras.forEach((l) => this.robot(c, l));

    this.poli(circulo(0, 0, RING, -ALTO), '#a9b7c6');
    this.canto();
    this.poli(circulo(0, 0, RING, 0), '#ffffff');
    this.poli(circulo(0, 0, NEGRO, 0), '#1b1f23');
    for (const x of [-55, 55]) this.poli([[x - 5, -50, 0], [x + 5, -50, 0], [x + 5, 50, 0], [x - 5, 50, 0]], '#7d5233');
    for (const l of orden) this.huellas(l);
    for (const l of orden) {
      if (detras.includes(l)) continue;
      this.sombra(l);
      this.robot(c, l);
    }
    g.lineCap = 'round';
    for (const q of this.chispas) {
      const a = this.pro(q.p);
      const b = this.pro([q.p[0] - q.v[0] * 0.022, q.p[1] - q.v[1] * 0.022, q.p[2] - q.v[2] * 0.022]);
      g.strokeStyle = `rgb(255 ${Math.round(170 + 80 * limitar(q.vida * 3, 0, 1))} 90 / ${limitar(q.vida * 4, 0, 1)})`;
      g.lineWidth = 1.6;
      this.trazo([a, b], false);
      g.stroke();
    }
  }

  /** Canto del ring, con la luz del lado izquierdo. */
  private canto() {
    const n = 48;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2 + 0.004];
      const m = (a + b) / 2;
      if (Math.cos(m) * (this.ojo[0] - RING * Math.cos(m)) + Math.sin(m) * (this.ojo[1] - RING * Math.sin(m)) < 0) continue;
      const l = Math.round(150 + 70 * Math.max(0, -Math.cos(m) * 0.7 - Math.sin(m) * 0.5));
      const p = (t: number, z: number): V3 => [RING * Math.cos(t), RING * Math.sin(t), z];
      this.poli([p(a, 0), p(b, 0), p(b, -ALTO), p(a, -ALTO)], `rgb(${l - 14} ${l} ${l + 14})`);
    }
  }

  private huellas(l: Luchador) {
    const m = l.marcas;
    for (let i = 1; i < m.length; i++) {
      if (!m[i]![3]) continue;
      const alfa = (0.16 * i) / m.length;
      for (const s of [-30, 30]) {
        const [a, b] = [m[i - 1]!, m[i]!];
        const q = (p: typeof a, d: number): V3 => [p[0] - Math.sin(p[2]) * (s + d), p[1] + Math.cos(p[2]) * (s + d), 0];
        this.poli([q(a, -10), q(b, -10), q(b, 10), q(a, 10)], `rgb(255 255 255 / ${alfa})`);
      }
    }
  }

  private sombra(l: Luchador) {
    const [c, s] = [Math.cos(l.a), Math.sin(l.a)];
    const alto = l.mano * 150;
    const z = l.z < -8 ? -ALTO : 0;
    const ps = [[-50, -50], [50, -50], [50, 50], [-50, 50]].map(([x, y]): V3 => [l.x + x! * c - y! * s + 9 + alto * 0.35, l.y + x! * s + y! * c + 6 + alto * 0.2, z]);
    this.poli(ps, `rgb(0 0 0 / ${0.42 * l.opacidad * (1 - 0.6 * l.mano)})`);
  }

  private robot(c: Combate, l: Luchador) {
    if (l.opacidad <= 0.01) return;
    const g = this.ctx;
    g.save();
    g.globalAlpha = l.opacidad;
    const m = l === c.src ? this.estilo.src : this.estilo.rival;
    this.modelo(m, { x: l.x, y: l.y, z: l.z + l.mano * 150, a: l.a, cabeceo: l.cabeceo, alabeo: l.alabeo });
    g.restore();
  }
}
