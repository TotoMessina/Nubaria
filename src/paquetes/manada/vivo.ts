import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from '../criaturas/andante';

/** Quien juega, tal como lo ve un animal. `mirada`: hacia dónde mira. */
export interface Visita { pos: Vec3; mirada: Vec3; vel: Vec3; rapidez: number; agachado: boolean; enSuelo: boolean }
/** Lo que se oye o se ve cuando pasa. */
export type Suceso = 'asusta' | 'bala' | 'ladra' | 'contento' | 'escanea' | 'cierra' | 'abre' | 'polvo' | 'imita' | 'ronronea' | 'ulula' | 'vuela' | 'zambulle' | 'asoma' | 'entierra' | 'guarda' | 'canto' | 'brilla' | 'rodea' | 'saluda' | 'arde' | 'chispa';
/** El suelo del lugar: a qué altura se para algo en esa columna, o null si ahí no puede ir. */
export interface Campo { mundo: Mundo; piso(x: number, z: number): number | null }
export interface Porte { medio: number; alto: number; pasea: number; corre: number; ronda: number; /** No duerme de noche. */ nocturno?: true }

/** El ángulo más corto. */
export const giro = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** Metros por segundo desde los que se nota que alguien viene corriendo. */
export const CORRE = 5.5;

/** Lo común a todos: pasean cerca de su casa, duermen de noche y saben dónde está quien juega. Lo que hace cada uno al verlo va en `vivir`. */
export abstract class Vivo {
  animo = 'pasta';
  /** De 0 a 1: cuánto está haciendo lo suyo (escondido, encendido, agachado). */
  nivel = 0;
  /** Hacia dónde gira la cabeza, respecto del cuerpo. */
  mira = 0;
  /** Metros que está metido en el suelo. */
  hunde = 0;
  duerme = false;
  readonly cuerpo: Andante;
  protected reloj: number;
  protected dir: [number, number] = [0, 1];
  protected anda = false;
  private despierto = 0;
  constructor(readonly e: Porte, pos: Vec3, readonly casa: Vec3, protected azar: () => number = Math.random) {
    this.cuerpo = new Andante([...pos], e.medio, e.alto);
    this.cuerpo.rumbo = azar() * Math.PI * 2;
    this.reloj = azar() * 3;
  }
  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + this.e.alto * 0.55 - this.hunde, z]; }
  /** Se deja acariciar. */
  get manso(): boolean { return false; }
  /** `lejos` cuenta también la altura; `dx` y `dz` apuntan a quien juega. */
  protected abstract vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null;
  /** Le pegaron, o lo empujaron. Nunca los lastima. */
  tocado(v: Visita): void { this.escapar(v.pos, 1.6); }

  actualizar(c: Campo, v: Visita, noche: boolean, dt: number): Suceso | null {
    const [dx, dz, plano] = hacia(this.cuerpo.pos, v.pos), lejos = Math.hypot(plano, v.pos[1] - this.cuerpo.pos[1]);
    this.reloj -= dt;
    if (noche && !this.e.nocturno && this.animo !== 'huye') {
      if (lejos < (v.agachado ? 1 : v.rapidez > 4 ? 6 : 2.5)) this.despierto = 5; else this.despierto -= dt;
      this.duerme = this.despierto <= 0;
    } else this.duerme = false;
    if (this.duerme) { this.animo = 'duerme'; this.mira = 0; this.hacia(0, dt, 2); this.hunde = 0; this.mover(c, 0, 0, 0, dt); return null; }
    if (this.animo === 'duerme') this.pasar('pasta', 1);
    this.mira = lejos < 10 ? giro(Math.atan2(dx, dz) - this.cuerpo.rumbo) : 0;
    if (this.animo === 'huye') { this.mover(c, ...this.dir, this.e.corre, dt); if (this.reloj <= 0) this.pasar('pasta', 1.5); return null; }
    return this.vivir(c, v, dx, dz, lejos, dt);
  }
  protected pasar(a: string, reloj = 0): void { this.animo = a; this.reloj = reloj; }
  /** Lleva `nivel` de a poco. */
  protected hacia(n: number, dt: number, prisa = 4): void { const f = n - this.nivel, p = prisa * dt; this.nivel += Math.abs(f) < p ? f : Math.sign(f) * p; }
  protected escapar(de: Vec3, dura: number): void {
    const [x, z] = hacia(de, this.cuerpo.pos), a = Math.atan2(x, z) + (this.azar() - 0.5) * 0.8;
    this.dir = [Math.sin(a), Math.cos(a)];
    this.pasar('huye', dura);
  }
  /** Camina, y si algo le corta el paso cambia de lado. */
  protected mover(c: Campo, dx: number, dz: number, rapidez: number, dt: number): boolean {
    const corte = this.cuerpo.andar(c.mundo, dx, dz, rapidez, dt, true) && rapidez > 0;
    if (corte) { const a = Math.atan2(dx, dz) + (this.azar() < 0.5 ? 1 : -1) * (0.9 + this.azar()); this.dir = [Math.sin(a), Math.cos(a)]; }
    return corte;
  }
  protected encarar(dx: number, dz: number): void { this.cuerpo.rumbo = Math.atan2(dx, dz); }
  /** Un rato quieto y un rato andando, sin alejarse de su casa. */
  protected pasear(c: Campo, dt: number, rapidez = this.e.pasea): void {
    this.animo = 'pasta';
    if (this.reloj <= 0) {
      this.anda = !this.anda;
      this.reloj = this.anda ? 1 + this.azar() * 2.5 : 1.5 + this.azar() * 4;
      if (this.anda) { const [cx, cz, falta] = hacia(this.cuerpo.pos, this.casa), a = falta > this.e.ronda ? Math.atan2(cx, cz) + this.azar() - 0.5 : this.azar() * Math.PI * 2; this.dir = [Math.sin(a), Math.cos(a)]; }
    }
    this.mover(c, ...this.dir, this.anda ? rapidez : 0, dt);
  }
}
/** Un punto con suelo a esa distancia, o null. */
export function lugar(c: Campo, [x, y, z]: Vec3, min: number, max: number, azar: () => number, desnivel = 5): Vec3 | null {
  for (let k = 0; k < 14; k++) {
    const a = azar() * Math.PI * 2, d = min + azar() * (max - min), px = Math.floor(x + Math.cos(a) * d), pz = Math.floor(z + Math.sin(a) * d), p = c.piso(px, pz);
    if (p !== null && Math.abs(p - y) <= desnivel) return [px + 0.5, p, pz + 0.5];
  }
  return null;
}
