import type { Vec3 } from '../../motor/tipos';

const VUELA = 7.5, GIRO = 1.1;
const largo = (v: Vec3) => Math.hypot(...v);

/** Gaviota: da vueltas grandes sobre una isla, a veces baja a pararse y se va si alguien se acerca. */
export class Gaviota {
  animo: 'vuela' | 'baja' | 'posada' = 'vuela';
  readonly vel: Vec3;
  rumbo = 0;
  /** Cuánto se inclina en la curva. */
  inclina = 0;
  /** Está batiendo las alas en vez de planear. */
  bate = false;
  private reloj: number;
  private sitio: Vec3 | null = null;
  private seg: number;

  /** `buscar` da un lugar despejado donde pararse. */
  constructor(readonly pos: Vec3, private centro: Vec3, private radio: number, private buscar: () => Vec3 | null, private azar: () => number = Math.random) {
    this.reloj = 10 + azar() * 40;
    this.seg = azar() * 60;
    const a = azar() * Math.PI * 2;
    this.vel = [Math.sin(a) * VUELA, 0, Math.cos(a) * VUELA];
  }
  espantar(): void { this.animo = 'vuela'; this.vel[1] = 4; this.reloj = 25 + this.azar() * 40; }

  actualizar(quien: Vec3, dt: number): 'asusta' | null {
    const { pos, vel } = this;
    this.reloj -= dt;
    this.seg += dt;
    if (this.animo === 'posada') {
      this.inclina = 0;
      this.bate = false;
      if (Math.hypot(...quien.map((v, i) => v - pos[i]!)) < 6) { this.espantar(); return 'asusta'; }
      if (this.reloj <= 0) this.espantar();
      return null;
    }
    if (this.animo === 'vuela' && this.reloj <= 0) {
      this.sitio = this.buscar();
      if (this.sitio) this.animo = 'baja'; else this.reloj = 8;
    }
    let meta: Vec3, rapidez = VUELA;
    if (this.animo === 'baja' && this.sitio) {
      const s = this.sitio, plano = Math.hypot(s[0] - pos[0], s[2] - pos[2]);
      // Llega desde arriba, frenando.
      meta = [s[0] - pos[0], s[1] + Math.min(9, plano * 0.7) - pos[1], s[2] - pos[2]];
      rapidez = Math.min(VUELA, 1.2 + largo(meta) * 1.1);
      if (plano < 0.35 && Math.abs(meta[1]) < 0.4) {
        for (const e of [0, 1, 2] as const) { pos[e] = s[e]; vel[e] = 0; }
        this.animo = 'posada';
        this.reloj = 8 + this.azar() * 20;
        return null;
      }
    } else {
      const a = Math.atan2(pos[0] - this.centro[0], pos[2] - this.centro[2]) + 0.6, r = this.radio * (1 + Math.sin(this.seg * 0.17) * 0.3);
      meta = [this.centro[0] + Math.sin(a) * r - pos[0], this.centro[1] + Math.sin(this.seg * 0.23) * 4 - pos[1], this.centro[2] + Math.cos(a) * r - pos[2]];
    }
    const l = largo(meta) || 1, k = 1 - Math.exp(-dt * (this.animo === 'baja' ? 2.4 : GIRO)), antes = this.rumbo;
    for (const e of [0, 1, 2] as const) { vel[e] += ((meta[e] / l) * rapidez - vel[e]) * k; pos[e] += vel[e] * dt; }
    if (Math.hypot(vel[0], vel[2]) > 0.3) this.rumbo = Math.atan2(vel[0], vel[2]);
    const gira = Math.atan2(Math.sin(this.rumbo - antes), Math.cos(this.rumbo - antes)) / Math.max(dt, 0.001);
    this.inclina += (Math.max(-0.7, Math.min(0.7, -gira * 0.9)) - this.inclina) * (1 - Math.exp(-dt * 3));
    this.bate = this.animo === 'baja' || vel[1] > 0.7 || Math.sin(this.seg * 0.7) > 0.72;
    return null;
  }
}

/** Abeja: va de planta en planta y se queda un rato en cada una. */
export class Abeja {
  readonly pos: Vec3;
  rumbo = 0;
  private reloj = 0;
  private meta: Vec3;
  private seg: number;
  constructor(desde: Vec3, private azar: () => number = Math.random) { this.pos = [...desde]; this.meta = [...desde]; this.seg = azar() * 50; }

  /** `flores` son los bloques de las plantas que tiene cerca. Sin ninguna, sube y se pierde. */
  actualizar(flores: readonly Vec3[], dt: number): void {
    this.seg += dt;
    if (!flores.length) this.meta = [this.pos[0], this.pos[1] + 2, this.pos[2]];
    else if ((this.reloj -= dt) <= 0) {
      const [x, y, z] = flores[Math.floor(this.azar() * flores.length)]!;
      this.meta = [x + 0.3 + this.azar() * 0.4, y + 0.55 + this.azar() * 0.3, z + 0.3 + this.azar() * 0.4];
      this.reloj = 2.5 + this.azar() * 4;
    }
    const { pos, meta, seg } = this, d = meta.map((v, e) => v - pos[e]!) as Vec3, l = largo(d), v = Math.min(2.6, l * 2.2) / (l || 1);
    pos[0] += (d[0] * v + Math.sin(seg * 5.1) * 0.35) * dt;
    pos[1] += (d[1] * v + Math.sin(seg * 7.3) * 0.3) * dt;
    pos[2] += (d[2] * v + Math.cos(seg * 4.3) * 0.35) * dt;
    if (l > 0.25) this.rumbo = Math.atan2(d[0], d[2]);
  }
}
