import { rayo } from '../../motor/fisica';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from '../criaturas/andante';

export const VIDA = 3;
/** Metros: desde dónde ataca, desde dónde salta y hasta dónde se aleja de su nido. */
const VE = 8, SALTA = 3.6, TERRITORIO = 11;
const CAMINA = 1.6, CORRE = 3.6, BRINCO = 7.5, SUBE = 5.5;
/** Segundos: cuánto avisa antes de saltar, cuánto dura el salto y cuánto descansa después. */
const AVISO = 0.6, SALTO = 0.7, DESCANSO = 1.4;

export type Animo = 'espera' | 'persigue' | 'avisa' | 'salta' | 'retrocede' | 'vuelve';
export type Suceso = 'despierta' | 'avisa' | 'salta' | 'golpea';
export interface Presa { pos: Vec3; /** Está cerca de una luz fuerte: no la ataca. */ aSalvo: boolean }

/** Araña de cueva. Espera quieta en su nido, avisa levantando las patas y salta derecho: se la esquiva de costado. */
export class Arana {
  animo: Animo = 'espera';
  vida = VIDA;
  helado = 0;
  readonly cuerpo: Andante;
  private reloj = 0;
  private dir: [number, number] = [0, 1];
  private pego = false;

  constructor(readonly nido: Vec3) { this.cuerpo = new Andante([...nido], 0.38, 0.55); }

  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + 0.32, z]; }
  golpear(dano: number, d: Vec3, empuje: number, congela: number): void {
    this.vida = Math.max(0, this.vida - dano);
    this.helado = Math.max(this.helado, congela);
    this.cuerpo.dormido = 0;
    const v = this.cuerpo.vel;
    v[0] += d[0] * 7 * empuje; v[2] += d[2] * 7 * empuje; v[1] = Math.max(v[1], 2.5 * empuje);
    this.pasar('retrocede', 0.7);
  }

  actualizar(m: Mundo, presa: Presa, dt: number): Suceso | null {
    const c = this.cuerpo, p = c.pos, [dx, dz, lejos] = hacia(p, presa.pos), alto = Math.abs(presa.pos[1] - p[1]);
    const [nx, nz, delNido] = hacia(p, this.nido), delNidoPresa = Math.hypot(...presa.pos.map((v, i) => v - this.nido[i]!));
    // Si se cayó o quedó trabada lejos, reaparece en su nido.
    if (Math.abs(p[1] - this.nido[1]) > 12) { p.splice(0, 3, ...this.nido); c.vel = [0, 0, 0]; this.animo = 'espera'; }
    if (c.dormido > 0) { c.dormido -= dt; c.andar(m, 0, 0, 0, dt, false); return null; }
    if (this.helado > 0) { this.helado -= dt; c.andar(m, 0, 0, 0, dt, false); return null; }
    this.reloj -= dt;
    const luz = m.luzFuerte(this.centro);
    if (luz && this.animo !== 'salta') {
      const [lx, lz] = hacia(luz.pos, p);
      c.andar(m, lx, lz, CORRE, dt, true);
      this.animo = 'vuelve';
      return null;
    }
    const alcanza = !presa.aSalvo && alto < 3 && delNidoPresa < TERRITORIO && this.ve(m, presa.pos);
    switch (this.animo) {
      case 'espera':
        c.andar(m, 0, 0, 0, dt, false);
        if (alcanza && lejos < VE) { this.pasar('persigue', 0); return 'despierta'; }
        return null;
      case 'persigue':
        if (!alcanza) { this.pasar('vuelve', 0); return null; }
        c.andar(m, dx, dz, lejos > 1.6 ? CORRE : 0, dt, false);
        c.rumbo = Math.atan2(dx, dz);
        if (lejos < SALTA && c.enSuelo && this.reloj <= 0) { this.pasar('avisa', AVISO); return 'avisa'; }
        return null;
      case 'avisa':
        c.andar(m, 0, 0, 0, dt, false);
        // Deja de apuntar un momento antes: ahí se la esquiva.
        if (this.reloj > 0.18) { this.dir = [dx, dz]; c.rumbo = Math.atan2(dx, dz); }
        if (this.reloj > 0) return null;
        c.vel = [this.dir[0] * BRINCO, SUBE, this.dir[1] * BRINCO];
        c.enSuelo = this.pego = false;
        this.pasar('salta', SALTO);
        return 'salta';
      case 'salta':
        c.andar(m, this.dir[0], this.dir[1], BRINCO, dt, false);
        if (!this.pego && lejos < 0.95 && alto < 1.5) { this.pego = true; this.pasar('retrocede', DESCANSO); return 'golpea'; }
        if (this.reloj <= 0) this.pasar('retrocede', DESCANSO * 0.7);
        return null;
      case 'retrocede':
        c.andar(m, -dx, -dz, c.enSuelo ? CAMINA : 0, dt, true);
        c.rumbo = Math.atan2(dx, dz);
        if (this.reloj <= 0) this.pasar('persigue', 0.3);
        return null;
      case 'vuelve':
        if (alcanza && lejos < VE * 0.8) { this.pasar('persigue', 0.3); return null; }
        if (delNido < 0.4) { this.pasar('espera', 0); return null; }
        c.andar(m, nx, nz, CAMINA, dt, false);
        return null;
    }
  }
  /** Se duerme esos segundos, y al despertar tiene que volver a encontrar a quien juega. */
  dormir(s: number): void { this.cuerpo.dormido = s; this.pasar('vuelve', 1); }
  private pasar(a: Animo, reloj: number): void { this.animo = a; this.reloj = reloj; }
  private ve(m: Mundo, p: Vec3): boolean {
    const o = this.centro, d = [p[0] - o[0], p[1] + 1 - o[1], p[2] - o[2]] as Vec3, l = Math.hypot(...d);
    return l < 0.01 || !rayo(m, o, d.map((v) => v / l) as Vec3, l, true);
  }
}
