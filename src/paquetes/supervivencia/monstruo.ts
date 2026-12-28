import { rayo } from '../../motor/fisica';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from '../criaturas/andante';

export type Clase = 'errante' | 'esqueleto' | 'golem' | 'forjado';
export interface Rasgos {
  /** Qué se dice si vence a quien juega, cuando `nombre` es un nombre propio. */
  causa?: string;
  nombre: string; vida: number; /** En medios corazones. */ dano: number; rapidez: number;
  /** Metros desde los que se da cuenta y desde los que pega. */
  ve: number; alcance: number;
  /** Segundos que avisa antes de pegar y que descansa después. */
  aviso: number; descanso: number;
  medio: number; alto: number;
  /** Cuánto lo mueve un golpe: 1 es lo normal. */
  liviano: number;
  /** Metros a los que le gusta quedarse para tirar flechas. */
  tira?: number;
  /** No le importan las lámparas. */
  audaz?: boolean;
}
export const RASGOS: Record<Clase, Rasgos> = {
  errante: { nombre: 'Errante', vida: 6, dano: 3, rapidez: 2.3, ve: 15, alcance: 1.35, aviso: 0.5, descanso: 0.9, medio: 0.28, alto: 1.7, liviano: 1 },
  esqueleto: { nombre: 'Esqueleto', vida: 5, dano: 2, rapidez: 2.6, ve: 18, alcance: 14, aviso: 0.9, descanso: 1.7, medio: 0.26, alto: 1.7, liviano: 1.2, tira: 8 },
  golem: { nombre: 'Gólem de piedra', vida: 16, dano: 5, rapidez: 1.7, ve: 11, alcance: 2.1, aviso: 0.95, descanso: 1.6, medio: 0.42, alto: 1.9, liviano: 0.2, audaz: true },
  forjado: { nombre: 'Forjado', vida: 11, dano: 4, rapidez: 2.2, ve: 15, alcance: 1.8, aviso: 0.65, descanso: 1.1, medio: 0.34, alto: 1.8, liviano: 0.45, audaz: true },
};
export type Animo = 'ronda' | 'persigue' | 'avisa' | 'descansa';
export type Suceso = 'nota' | 'avisa' | 'golpea' | 'dispara';
/** Segundos que sigue buscando después de perder de vista a quien juega, y cada cuánto mira las luces. */
const MEMORIA = 5, MIRA_LUZ = 0.25;

/** Un monstruo que camina, sin dibujo. Siempre avisa antes de pegar: ese es el momento de correrse o de cubrirse. */
export class Monstruo {
  animo: Animo = 'ronda';
  vida: number;
  helado = 0;
  /** Sale de a poco y se va igual: 0 no está, 1 está entero. */
  presencia = 0;
  seVa = false;
  /** Segundos desde el último golpe recibido. */
  dolor = 9;
  readonly cuerpo: Andante;
  readonly r: Rasgos;
  private reloj = 1;
  private recuerda = 0;
  private dir: [number, number] = [0, 1];
  private miraLuz = 0;
  private luz: Vec3 | null = null;

  constructor(readonly clase: Clase, pos: Vec3, private azar: () => number = Math.random, rasgos: Partial<Rasgos> = {}) {
    this.r = { ...RASGOS[clase], ...rasgos };
    this.vida = this.r.vida;
    this.cuerpo = new Andante([...pos], this.r.medio, this.r.alto);
  }
  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + this.r.alto * 0.55, z]; }

  golpear(dano: number, d: Vec3, empuje: number, congela: number): void {
    this.vida = Math.max(0, this.vida - dano);
    this.helado = Math.max(this.helado, congela);
    this.dolor = this.cuerpo.dormido = 0;
    this.recuerda = MEMORIA;
    const v = this.cuerpo.vel, k = empuje * this.r.liviano;
    v[0] += d[0] * 7 * k; v[2] += d[2] * 7 * k; v[1] = Math.max(v[1], 2.5 * k);
    // A los livianos un golpe les corta el ataque.
    if (this.animo === 'ronda' || (this.animo === 'avisa' && this.r.liviano > 0.5)) this.pasar('persigue', 0.35);
  }

  actualizar(m: Mundo, presa: { pos: Vec3; aSalvo: boolean }, dt: number): Suceso | null {
    const { cuerpo: c, r } = this, p = c.pos, [dx, dz, lejos] = hacia(p, presa.pos), alto = Math.abs(presa.pos[1] - p[1]);
    this.dolor += dt;
    this.presencia = Math.max(0, Math.min(1, this.presencia + (this.seVa ? -dt : dt) * 1.2));
    if (c.dormido > 0) { c.dormido -= dt; c.andar(m, 0, 0, 0, dt, true); return null; }
    if (this.helado > 0 || this.seVa) { this.helado -= dt; c.andar(m, 0, 0, 0, dt, true); return null; }
    this.reloj -= dt;
    if ((this.miraLuz -= dt) <= 0) { this.miraLuz = MIRA_LUZ; this.luz = r.audaz ? null : m.luzFuerte(this.centro)?.pos ?? null; }
    if (this.luz) { const [lx, lz] = hacia(this.luz, p); c.andar(m, lx, lz, r.rapidez, dt, true); this.animo = 'ronda'; return null; }

    const visto = lejos < r.ve && alto < 7 && (!presa.aSalvo || !!r.audaz) && this.ve(m, presa.pos);
    this.recuerda = visto ? MEMORIA : this.recuerda - dt;
    switch (this.animo) {
      case 'ronda':
        if (visto) { this.pasar('persigue', 0.4); return 'nota'; }
        // Da vueltas, casi siempre para el lado de quien juega: tarde o temprano se cruzan.
        if (this.reloj <= 0) { const a = Math.atan2(dx, dz) + (this.azar() - 0.5) * (presa.aSalvo ? 6.28 : 2.6); this.dir = [Math.sin(a), Math.cos(a)]; this.reloj = 2.5 + this.azar() * 3; }
        if (c.andar(m, ...this.dir, this.reloj > 0.9 ? r.rapidez * 0.5 : 0, dt, true)) this.dir = [-this.dir[0], -this.dir[1]];
        return null;
      case 'persigue': {
        if (this.recuerda <= 0) { this.pasar('ronda', 1); return null; }
        // El que tira flechas guarda distancia; el resto va derecho.
        const va = r.tira ? (lejos > r.tira + 2 || !visto ? 1 : lejos < r.tira - 3 ? -0.8 : 0) : lejos > r.alcance * 0.7 ? 1 : 0;
        c.andar(m, dx * Math.sign(va || 1), dz * Math.sign(va || 1), r.rapidez * Math.abs(va), dt, true);
        if (visto) c.rumbo = Math.atan2(dx, dz);
        if (visto && lejos < r.alcance && (r.tira || alto < 1.6) && this.reloj <= 0) { this.pasar('avisa', r.aviso); return 'avisa'; }
        return null;
      }
      case 'avisa':
        c.andar(m, 0, 0, 0, dt, true);
        c.rumbo = Math.atan2(dx, dz);
        if (this.reloj > 0) return null;
        this.pasar('descansa', r.descanso);
        if (r.tira) return visto ? 'dispara' : null;
        return lejos < r.alcance + 0.35 && alto < 1.8 ? 'golpea' : null;
      case 'descansa':
        c.andar(m, -dx, -dz, r.tira ? 0 : r.rapidez * 0.25, dt, true);
        c.rumbo = Math.atan2(dx, dz);
        if (this.reloj <= 0) this.pasar('persigue', 0);
        return null;
    }
  }
  /** Se duerme esos segundos, y al despertar tiene que volver a encontrar a quien juega. */
  dormir(s: number): void { this.cuerpo.dormido = s; this.recuerda = 0; this.pasar('ronda', 1); }
  private pasar(a: Animo, reloj: number): void { this.animo = a; this.reloj = reloj; }
  private ve(m: Mundo, [x, y, z]: Vec3): boolean {
    const o = this.centro, d: Vec3 = [x - o[0], y + 1.2 - o[1], z - o[2]], l = Math.hypot(...d);
    return l < 0.01 || !rayo(m, o, d.map((v) => v / l) as Vec3, l, true);
  }
}

/** Velocidad para que una flecha llegue a `b` desde `a`, tirada a `rapidez`. */
export function apuntarA(a: Vec3, b: Vec3, rapidez: number, gravedad = 12): Vec3 {
  const t = Math.hypot(b[0] - a[0], b[2] - a[2]) / rapidez || 0.1;
  return [(b[0] - a[0]) / t, (b[1] - a[1]) / t + (gravedad * t) / 2, (b[2] - a[2]) / t];
}
