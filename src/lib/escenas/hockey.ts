// Motor de hockeybot: tres contra tres, con portero, en una cancha con esquinas redondas. Milímetros y segundos.
import { limitar, norma } from './3d.ts';

export const LARGO = 1500; // media cancha
export const ANCHO = 800;
export const ESQUINA = 340;
export const META = 1290; // línea de gol
export const PORTERIA = 255; // media portería
const [RR, RD] = [92, 40]; // radio de robot y de disco

export interface Jugador {
  x: number;
  y: number;
  a: number;
  v: number;
  w: number;
  equipo: 1 | -1; // 1 ataca hacia +x
  papel: 'portero' | 'ataque' | 'apoyo';
  px: number;
  py: number;
  atorado: number;
}
export class Partido {
  jugadores: Jugador[] = [];
  disco = { x: 0, y: 0, vx: 0, vy: 0 };
  marcador = { src: 0, rival: 0 };
  /** Segundos desde el último gol; negativo si ya se reanudó. */
  gol = -1;
  anoto: 1 | -1 = 1;
  private quieto = 0;
  private banda = 0;
  private ancla = { x: 0, y: 0 };
  private azar: () => number;

  constructor(azar: () => number = Math.random) {
    this.azar = azar;
    for (const equipo of [1, -1] as const) {
      for (const papel of ['portero', 'ataque', 'apoyo'] as const) this.jugadores.push({ x: 0, y: 0, a: 0, v: 0, w: 0, equipo, papel, px: 0, py: 0, atorado: 0 });
    }
    this.saque();
  }
  private saque() {
    for (const j of this.jugadores) {
      const [x, y] = j.papel === 'portero' ? [-1130, 0] : j.papel === 'ataque' ? [-330, 60] : [-620, -330];
      Object.assign(j, { x: x * j.equipo, y: y * j.equipo, a: j.equipo > 0 ? 0 : Math.PI, v: 0, w: 0, atorado: 0 });
      [j.px, j.py] = [j.x, j.y];
    }
    this.disco = { x: 0, y: (this.azar() - 0.5) * 240, vx: (this.azar() - 0.5) * 220, vy: (this.azar() - 0.5) * 500 };
    this.quieto = 0;
  }
  /** Alguien tira el disco hacia un punto. */
  tirar(x: number, y: number) {
    if (this.gol >= 0) return;
    const d = this.disco;
    const l = Math.hypot(x - d.x, y - d.y) || 1;
    const v = limitar(l * 2.2, 700, 2300);
    [d.vx, d.vy] = [((x - d.x) / l) * v, ((y - d.y) / l) * v];
  }

  private llevar(j: Jugador, x: number, y: number, prisa: number, dt: number) {
    const l = Math.hypot(x - j.x, y - j.y);
    const falta = norma(Math.atan2(y - j.y, x - j.x) - j.a);
    // Pueden ir en reversa si el punto queda atrás y cerca.
    const atras = Math.abs(falta) > 2 && l < 420;
    const f = atras ? norma(falta + Math.PI) : falta;
    const v = (atras ? -1 : 1) * Math.min(prisa, l * 5) * Math.max(0, Math.cos(f)) ** 1.5;
    const w = l < 26 ? 0 : limitar(f * 9, -8, 8);
    j.v += limitar(v - j.v, -5200 * dt, 3400 * dt);
    j.w += limitar(w - j.w, -60 * dt, 60 * dt);
  }

  private pensar(j: Jugador, dt: number) {
    const d = this.disco;
    const s = j.equipo;
    // Todo se piensa como si atacara hacia +x.
    const [dx, dy] = [d.x * s, d.y * s];
    if (this.gol >= 0) {
      // Celebran los que anotaron; los demás frenan.
      j.v *= Math.exp(-5 * dt);
      j.w += ((this.anoto === s && j.papel !== 'portero' ? 7 : 0) - j.w) * 6 * dt;
      return;
    }
    if (j.papel === 'portero') {
      const y = limitar(dy, -120, 120);
      const sale = Math.hypot(dx + META, dy) < 330 ? 90 : 0;
      return this.llevar(j, (-1130 + sale) * s, y * s, s > 0 ? 470 : 390, dt);
    }
    if (j.papel === 'ataque') {
      // Se pone detrás del disco, en línea con la portería, y lo empuja.
      const [px, py] = [dx + d.vx * s * 0.12, dy + d.vy * s * 0.12];
      const portero = this.jugadores.find((q) => q.equipo === -s && q.papel === 'portero')!;
      const hueco = portero.y * s > 0 ? -165 : 165; // apunta al lado que deja libre el portero
      const l = Math.hypot(META + 80 - px, hueco - py) || 1;
      const [ux, uy] = [(META + 80 - px) / l, (hueco - py) / l];
      const [ex, ey] = [px - j.x * s, py - j.y * s];
      const lejos = Math.hypot(ex, ey) || 1;
      const alineado = (ex * ux + ey * uy) / lejos;
      const enBanda = Math.abs(py) > 560 || Math.abs(px) > 1250;
      if (alineado > (enBanda ? 0.05 : 0.72)) {
        // Lo tiene enfrente: pasa a través del disco. Cerca de la portería, tira.
        const tiro = (l < 1100 && alineado > 0.9 ? 2000 : 1350) * (s > 0 ? 1.08 : 1);
        return this.llevar(j, (px + ux * 240) * s, (py + uy * 240) * s, tiro, dt);
      }
      // Está del lado equivocado: lo rodea para no empujarlo hacia su propia portería.
      const lado = Math.sign(-ex * uy + ey * ux || 1);
      const vuelta = alineado < 0.1 && lejos < 330 ? 200 * lado : 0;
      return this.llevar(j, limitar(px - ux * 200 + uy * vuelta, -1330, 1330) * s, limitar(py - uy * 200 - ux * vuelta, -690, 690) * s, s > 0 ? 1450 : 1300, dt);
    }
    // Apoyo: cubre entre el disco y su portería, del otro lado que el atacante.
    const x = limitar(dx * 0.55 - 420, -950, 500);
    const y = limitar(dy * 0.5 - 260 * Math.sign(dy || 1), -560, 560);
    this.llevar(j, x * s, y * s, 950, dt);
  }

  paso(dt: number) {
    const d = this.disco;
    if (this.gol >= 0) {
      this.gol += dt;
      if (this.gol > 1.9) {
        this.gol = -1;
        this.saque();
      }
    }
    // De los dos de campo, ataca el que llega antes al disco.
    for (const s of [1, -1] as const) {
      const [a, b] = this.jugadores.filter((j) => j.equipo === s && j.papel !== 'portero') as [Jugador, Jugador];
      const costo = (j: Jugador) => Math.hypot(j.x - d.x, j.y - d.y) * (s > 0 ? 0.95 : 1) + ((d.x - j.x) * s < 0 ? 380 : 0) - (j.papel === 'ataque' ? 130 : 0);
      const primero = costo(a) <= costo(b) ? a : b;
      [a.papel, b.papel] = primero === a ? ['ataque', 'apoyo'] : ['apoyo', 'ataque'];
    }
    for (const j of this.jugadores) {
      this.pensar(j, dt);
      j.a = norma(j.a + j.w * dt);
      [j.px, j.py] = [j.x, j.y];
      j.x += Math.cos(j.a) * j.v * dt;
      j.y += Math.sin(j.a) * j.v * dt;
    }
    for (let k = 0; k < 2; k++) {
      this.jugadores.forEach((a, i) => {
        this.dentro(a, RR);
        for (const b of this.jugadores.slice(i + 1)) {
          const [x, y] = [b.x - a.x, b.y - a.y];
          const l = Math.hypot(x, y) || 1;
          if (l >= 2 * RR) continue;
          const m = (2 * RR - l) / 2 / l;
          a.x -= x * m;
          a.y -= y * m;
          b.x += x * m;
          b.y += y * m;
        }
      });
    }
    // Disco
    const k = Math.max(0, 1 - (270 * dt) / (Math.hypot(d.vx, d.vy) || 1));
    [d.vx, d.vy] = [d.vx * k, d.vy * k];
    const pasos = Math.max(1, Math.ceil((Math.hypot(d.vx, d.vy) * dt) / 12));
    for (let i = 0; i < pasos; i++) {
      d.x += (d.vx * dt) / pasos;
      d.y += (d.vy * dt) / pasos;
      this.rebotar(dt);
    }
    if (this.gol < 0 && Math.abs(d.x) > META + 30 && Math.abs(d.y) < PORTERIA) {
      this.anoto = d.x > 0 ? 1 : -1;
      this.marcador[this.anoto > 0 ? 'src' : 'rival']++;
      this.gol = 0;
    }
    // Trabado: el árbitro lo regresa al centro.
    this.quieto += dt;
    if (Math.hypot(d.x - this.ancla.x, d.y - this.ancla.y) > 320) {
      this.ancla = { x: d.x, y: d.y };
      this.quieto = 0;
    }
    // Pegado a la banda no hay cómo sacarlo: tampoco vale la pena esperar.
    this.banda = Math.abs(d.y) > ANCHO - 130 || Math.abs(d.x) > LARGO - 130 ? this.banda + dt : Math.max(0, this.banda - 2 * dt);
    if ((this.quieto > 1.5 || this.banda > 2.2) && this.gol < 0) {
      this.banda = 0;
      const a = Math.atan2(-d.y, -d.x) + (this.azar() - 0.5) * 1.6;
      [d.vx, d.vy] = [Math.cos(a) * 1900, Math.sin(a) * 1900];
      this.quieto = 0;
    }
  }

  /** Mantiene un círculo dentro de la cancha. Devuelve la normal de la banda si la tocó. */
  private dentro(p: { x: number; y: number }, r: number): readonly [number, number] | null {
    const [mx, my] = [LARGO - ESQUINA, ANCHO - ESQUINA];
    const [ax, ay] = [Math.abs(p.x), Math.abs(p.y)];
    const [sx, sy] = [Math.sign(p.x) || 1, Math.sign(p.y) || 1];
    if (ax > mx && ay > my) {
      const l = Math.hypot(ax - mx, ay - my);
      if (l <= ESQUINA - r) return null;
      const [nx, ny] = [(ax - mx) / l, (ay - my) / l];
      p.x = sx * (mx + nx * (ESQUINA - r));
      p.y = sy * (my + ny * (ESQUINA - r));
      return [-sx * nx, -sy * ny];
    }
    if (ax > LARGO - r) {
      p.x = sx * (LARGO - r);
      return [-sx, 0];
    }
    if (ay > ANCHO - r) {
      p.y = sy * (ANCHO - r);
      return [0, -sy];
    }
    return null;
  }

  private rebotar(dt: number) {
    const d = this.disco;
    const n = this.dentro(d, RD);
    if (n) {
      const vn = d.vx * n[0] + d.vy * n[1];
      if (vn < 0) [d.vx, d.vy] = [d.vx - 1.72 * vn * n[0], d.vy - 1.72 * vn * n[1]];
    }
    // La red detiene el disco.
    if (Math.abs(d.x) > META + 60 && Math.abs(d.y) < PORTERIA + 30) [d.vx, d.vy] = [d.vx * 0.7, d.vy * 0.7];
    for (const j of this.jugadores) {
      const [x, y] = [d.x - j.x, d.y - j.y];
      const l = Math.hypot(x, y) || 1;
      // El frente es cóncavo: ahí el disco entra un poco más.
      const alFrente = (x * Math.cos(j.a) + y * Math.sin(j.a)) / l;
      const r = RD + (alFrente > 0.86 ? 74 : RR);
      if (l >= r) continue;
      const [nx, ny] = [x / l, y / l];
      d.x = j.x + nx * r;
      d.y = j.y + ny * r;
      const [vx, vy] = [(j.x - j.px) / dt, (j.y - j.py) / dt];
      const vn = (d.vx - vx) * nx + (d.vy - vy) * ny;
      if (vn < 0) {
        d.vx -= 1.25 * vn * nx;
        d.vy -= 1.25 * vn * ny;
      }
      const v = Math.hypot(d.vx, d.vy);
      if (v > 2600) [d.vx, d.vy] = [(d.vx / v) * 2600, (d.vy / v) * 2600];
    }
    this.dentro(d, RD);
  }
}
