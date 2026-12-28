import { rayo } from '../../motor/fisica';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from './andante';

export const VIDA = 5;
const PASEA = 1.5, CORRE = 11, VE = 12, LEJOS = 48;
/** Segundos: cuánto avisa, en qué momento ya no corrige el rumbo, cuánto corre y cuánto queda aturdido. */
const AVISO = 0.9, FIJA = 0.25, CARRERA = 1.5, ATURDIDO = 2.8;
/** Debajo de esta velocidad un choque no lo aturde. */
const CHOQUE = 5;

export type Animo = 'ronda' | 'avisa' | 'embiste' | 'aturdido';
export type Suceso = 'avisa' | 'embiste' | 'choca' | 'golpea' | 'cae' | 'seVa';
export interface Presa { pos: Vec3; /** Está cerca de una luz fuerte: no la ataca. */ aSalvo: boolean }

/** Jabalí que embiste en línea recta. Contra una pared se aturde; por un borde, se cae. */
export class Topon {
  animo: Animo = 'ronda';
  vida = VIDA;
  /** Lo hicieron chocar alguna vez. */
  choco = false;
  helado = 0;
  /** Se va al amanecer. */
  seVa = false;
  readonly cuerpo: Andante;
  private reloj = 1;
  private dir: [number, number] = [0, 1];

  constructor(pos: Vec3, private azar: () => number = Math.random) { this.cuerpo = new Andante([...pos], 0.42, 0.95); }

  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + 0.55, z]; }
  golpear(dano: number, d: Vec3, empuje: number, congela: number): void {
    // Aturdido queda panza arriba: duele el doble.
    this.vida = Math.max(0, this.vida - dano * (this.animo === 'aturdido' ? 2 : 1));
    this.helado = Math.max(this.helado, congela);
    this.cuerpo.dormido = 0;
    // Es pesado: los golpes apenas lo mueven, y embistiendo no lo frenan.
    if (this.animo === 'embiste') return;
    const v = this.cuerpo.vel;
    v[0] += d[0] * 3.5 * empuje; v[2] += d[2] * 3.5 * empuje; v[1] = Math.max(v[1], 2 * empuje);
  }

  actualizar(m: Mundo, presa: Presa, dt: number): Suceso | null {
    const c = this.cuerpo, p = c.pos, [dx, dz, lejos] = hacia(p, presa.pos), alto = Math.abs(presa.pos[1] - p[1]);
    if (p[1] < -14) return 'cae';
    if (this.seVa || Math.hypot(lejos, alto) > LEJOS) return 'seVa';
    if (c.dormido > 0) { c.dormido -= dt; c.andar(m, 0, 0, 0, dt, true); return null; }
    if (this.helado > 0) { this.helado -= dt; c.andar(m, 0, 0, 0, dt, true); return null; }
    this.reloj -= dt;
    const luz = m.luzFuerte(this.centro);
    if (luz && this.animo !== 'aturdido') {
      // La luz lo espanta aunque venga corriendo.
      const [lx, lz] = hacia(luz.pos, p);
      this.dir = [lx, lz];
      this.pasar('ronda', 1.5);
      c.andar(m, lx, lz, 4, dt, true);
      return null;
    }
    switch (this.animo) {
      case 'ronda': {
        if (this.reloj <= 0 && lejos < VE && alto < 3 && !presa.aSalvo && c.enSuelo && this.ve(m, presa.pos)) { this.pasar('avisa', AVISO); return 'avisa'; }
        if (c.andar(m, ...this.dir, PASEA, dt, true) || this.azar() < dt * 0.4) { const a = this.azar() * Math.PI * 2; this.dir = lejos < VE * 2 && this.azar() < 0.6 ? [dx, dz] : [Math.sin(a), Math.cos(a)]; }
        return null;
      }
      case 'avisa':
        if (this.reloj > FIJA) { this.dir = [dx, dz]; c.rumbo = Math.atan2(dx, dz); }
        c.andar(m, 0, 0, 0, dt, true);
        if (this.reloj > 0) return null;
        this.pasar('embiste', CARRERA);
        return 'embiste';
      case 'embiste': {
        const antes = Math.hypot(c.vel[0], c.vel[2]), corte = c.andar(m, ...this.dir, CORRE, dt, false);
        if (hacia(p, presa.pos)[2] < 1.15 && presa.pos[1] < p[1] + 0.95 && presa.pos[1] + 1.7 > p[1]) { this.pasar('ronda', 1.8); return 'golpea'; }
        // De costado puede rozar una pared: sólo cuenta si se frenó de golpe.
        if (corte && antes > CHOQUE && Math.hypot(c.vel[0], c.vel[2]) < antes * 0.8) { this.choco = true; this.pasar('aturdido', ATURDIDO); return 'choca'; }
        if (this.reloj <= 0 && c.enSuelo) this.pasar('ronda', 1.4);
        return null;
      }
      case 'aturdido':
        c.andar(m, 0, 0, 0, dt, true);
        if (this.reloj <= 0) this.pasar('ronda', 0.4);
        return null;
    }
  }
  /** Se duerme esos segundos, y al despertar tiene que volver a encontrar a quien juega. */
  dormir(s: number): void { this.cuerpo.dormido = s; this.pasar('ronda', 1); }
  private pasar(a: Animo, reloj: number): void { this.animo = a; this.reloj = reloj; }
  private ve(m: Mundo, [x, y, z]: Vec3): boolean {
    const o = this.centro, d: Vec3 = [x - o[0], y + 0.9 - o[1], z - o[2]], l = Math.hypot(...d);
    return l < 0.5 || !rayo(m, o, d.map((v) => v / l) as Vec3, l - 0.3, true);
  }
}
