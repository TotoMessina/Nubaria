import { choca, tope } from '../../motor/fisica';
import { empuje, inmerso } from '../../motor/liquidos';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

const GRAVEDAD = 24, CAIDA_MAX = 24;

/** Qué tan rápido se frena lo que se arrastra. */
const ROCE = 6;

/** Un cuerpo que camina: cae, sube escalones de un bloque y, si quiere, no pisa el vacío. */
export class Andante {
  vel: Vec3 = [0, 0, 0];
  enSuelo = false;
  /** Hacia dónde mira, en radianes: 0 es +z. */
  rumbo = 0;
  /** Segundos que le quedan agarrado del piso: no avanza ni salta. */
  preso = 0;
  /** Lo que lo arrastra estando preso, en m/s: se gasta solo. */
  private arrastre: [number, number] = [0, 0];
  /** Segundos de sueño que le quedan. */
  dormido = 0;
  constructor(readonly pos: Vec3, readonly medio: number, public alto: number) {}

  private toca(m: Mundo, p: Vec3): boolean { return choca(m, ...p, this.medio, this.alto); }
  /** ¿Hay piso hasta `hondo` bloques por debajo de ese punto? */
  static piso(m: Mundo, [x, y, z]: Vec3, hondo: number): boolean {
    for (let k = 0; k <= hondo; k++) if (m.solido(Math.floor(x), Math.floor(y - 0.5) - k, Math.floor(z))) return true;
    return false;
  }

  /** ¿Lo que hay adelante, a la altura de los pies, es una cerca? */
  private cercado(m: Mundo, [x, y, z]: Vec3): boolean {
    const e = this.medio, b = Math.floor(y);
    return [-e, e].some((a) => [-e, e].some((c) => m.cerca(Math.floor(x + a), b, Math.floor(z + c))));
  }

  /** Lo corre esos metros, aunque esté preso. Contra una pared se queda ahí. */
  arrastrar(x: number, z: number): void { this.arrastre = [x * ROCE, z * ROCE]; }

  /** Avanza hacia (dx, dz), de largo 1, a `rapidez`. Devuelve true si algo le cortó el paso. */
  andar(m: Mundo, dx: number, dz: number, rapidez: number, dt: number, cuidaBorde: boolean): boolean {
    if (this.preso > 0) {
      const a = this.arrastre, f = Math.exp(-dt * ROCE);
      this.preso -= dt; rapidez = 0;
      this.vel[0] = a[0]; this.vel[2] = a[1]; this.vel[1] = Math.min(0, this.vel[1]);
      a[0] *= f; a[1] *= f;
    }
    const { pos, vel } = this, k = 1 - Math.exp(-dt * (this.enSuelo ? 9 : 1.5));
    vel[0] += (dx * rapidez - vel[0]) * k;
    vel[2] += (dz * rapidez - vel[2]) * k;
    if (rapidez && (dx || dz)) this.rumbo = Math.atan2(dx, dz);
    let corte = false;
    const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n;
    for (let s = 0; s < n; s++) {
      while (this.toca(m, pos)) pos[1] = Math.floor(pos[1]) + 1; // le construyeron encima
      for (const e of [0, 2] as const) {
        const p: Vec3 = [...pos];
        p[e] += vel[e] * h;
        if (cuidaBorde && this.enSuelo && !Andante.piso(m, p, 2)) { vel[e] = 0; corte = true; continue; }
        if (!this.toca(m, p)) { pos[e] = p[e]; continue; }
        const q: Vec3 = [p[0], tope(m, ...p, this.medio) + 0.001, p[2]];
        if (this.enSuelo && !this.cercado(m, p) && !this.toca(m, q) && !this.toca(m, [pos[0], q[1], pos[2]])) { pos[1] = q[1]; pos[e] = p[e]; } else { vel[e] = 0; corte = true; }
      }
      // En agua honda flota, y desde ahí puede salir por la orilla.
      const moja = inmerso(m, pos), flota = moja && moja.hondo > this.alto * 0.55;
      if (moja) { const [fx, , fz] = empuje(m, Math.floor(pos[0]), Math.floor(pos[1]), Math.floor(pos[2])); vel[0] += fx * h * 3; vel[2] += fz * h * 3; }
      if (flota) vel[1] += (Math.min(1.5, (moja.hondo - this.alto * 0.6) * 4) - vel[1]) * Math.min(1, h * 6);
      else vel[1] = Math.max(-CAIDA_MAX, vel[1] - GRAVEDAD * h);
      const y = pos[1] + vel[1] * h;
      this.enSuelo = !!flota;
      if (!this.toca(m, [pos[0], y, pos[2]])) { pos[1] = y; continue; }
      if (vel[1] < 0) { pos[1] = tope(m, pos[0], y, pos[2], this.medio); this.enSuelo = true; }
      vel[1] = 0;
    }
    return corte;
  }
}

/** Vector horizontal de largo 1 de un punto a otro, y la distancia en el plano. */
export function hacia(a: Vec3, b: Vec3): [dx: number, dz: number, lejos: number] {
  const x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z);
  return l ? [x / l, z / l, l] : [0, 1, 0];
}
