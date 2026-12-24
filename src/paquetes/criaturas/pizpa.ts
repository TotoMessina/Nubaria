import type { Caido, Caidos } from '../../motor/caidos';
import { choca } from '../../motor/fisica';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from './andante';

/** Cuántas cosas se lleva como mucho de un montón. */
export const LLEVA = 3;
const VUELA = 7, ESCAPA = 5.6, SUBE = 7;
/** Metros a los que se asusta antes de robar, y segundos que escapa bajito antes de irse. */
const SUSTO = 3, HUIDA = 11;
const MEDIO = 0.22, ALTO = 0.45;

export type Suceso = 'roba' | 'asusta' | 'escapa' | 'seFue';

/** Urraca ladrona: baja a buscar algo del piso, se lo lleva y da vueltas bajito antes de perderse. */
export class Pizpa {
  animo: 'baja' | 'huye' | 'sube' = 'baja';
  botin: { num: number; cantidad: number } | null = null;
  /** Lo que se llevó era comida, y se la habían dejado. */
  comio = false;
  readonly vel: Vec3 = [0, 0, 0];
  rumbo = 0;
  private reloj = 0;
  private piensa = 0;
  private dir: [number, number] = [0, 1];

  constructor(readonly pos: Vec3, readonly presa: Caido, private azar: () => number = Math.random) {}

  get centro(): Vec3 { return [this.pos[0], this.pos[1] + 0.2, this.pos[2]]; }
  /** La alcanzaron: suelta lo que llevaba. */
  soltar(): { num: number; cantidad: number } | null {
    const b = this.botin;
    this.botin = null;
    this.irse();
    return b;
  }
  irse(): void { if (this.animo !== 'sube') { this.animo = 'sube'; this.reloj = 5; } }

  actualizar(m: Mundo, caidos: Caidos, quien: Vec3, dt: number): Suceso | null {
    const { pos, presa } = this;
    this.reloj -= dt;
    if (this.animo === 'baja') {
      if (!caidos.lista.has(presa)) { this.irse(); return null; }
      if (Math.hypot(...quien.map((v, i) => v - pos[i]!)) < SUSTO) { this.irse(); return 'asusta'; }
      const [dx, dz, lejos] = hacia(pos, presa.pos), alto = presa.pos[1] + Math.min(4, lejos * 0.5) - pos[1];
      if (lejos < 0.35 && Math.abs(presa.pos[1] - pos[1]) < 0.5) {
        const k = Math.min(LLEVA, presa.cantidad);
        this.botin = { num: presa.num, cantidad: k };
        if (!(presa.cantidad -= k)) caidos.lista.delete(presa);
        this.animo = 'huye';
        this.reloj = HUIDA;
        return 'roba';
      }
      const v = Math.min(VUELA, 1.5 + lejos * 1.5);
      volar(m, this, [dx * v, Math.max(-6, Math.min(6, alto * 3)), dz * v], dt);
      return null;
    }
    if (this.animo === 'huye') {
      if (this.reloj <= 0) { this.irse(); return 'escapa'; }
      if ((this.piensa -= dt) <= 0) { this.piensa = 0.35; this.elegir(m, quien); }
      // A la altura del pecho: se la puede alcanzar corriendo.
      let piso = Math.floor(pos[1] + 0.5);
      while (piso > pos[1] - 8 && !m.solido(Math.floor(pos[0]), piso - 1, Math.floor(pos[2]))) piso--;
      const alto = piso > pos[1] - 8 ? piso + 1.1 + Math.sin(this.reloj * 5) * 0.35 - pos[1] : 0;
      volar(m, this, [this.dir[0] * ESCAPA, Math.max(-5, Math.min(5, alto * 4)), this.dir[1] * ESCAPA], dt);
      return null;
    }
    volar(m, this, [this.dir[0] * 4, SUBE, this.dir[1] * 4], dt);
    return this.reloj <= 0 ? 'seFue' : null;
  }

  /** Lejos de quien la corre, sin salir de la isla y sin meterse en paredes. */
  private elegir(m: Mundo, quien: Vec3): void {
    const [fx, fz] = hacia(quien, this.pos);
    let mejor = -Infinity;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
      let nota = (x * fx + z * fz) * 1.2 + (x * this.dir[0] + z * this.dir[1]) * 0.5 + this.azar() * 0.7;
      for (const l of [1.5, 3]) {
        const p: Vec3 = [this.pos[0] + x * l, this.pos[1], this.pos[2] + z * l];
        if (choca(m, ...p, MEDIO, ALTO)) nota -= 1.5;
        if (!Andante.piso(m, p, 6)) nota -= 2;
      }
      if (nota > mejor) { mejor = nota; this.dir = [x, z]; }
    }
  }
}

/** Vuela hacia donde dice `meta`, en metros por segundo, sin meterse en los bloques. */
export function volar(m: Mundo, p: { readonly pos: Vec3; readonly vel: Vec3; rumbo: number }, meta: Vec3, dt: number): void {
  const k = 1 - Math.exp(-dt * 6), { pos, vel } = p;
  if (choca(m, ...pos, MEDIO, ALTO)) { pos[1] += dt * 5; return; }
  for (const e of [0, 1, 2] as const) {
    vel[e] += (meta[e] - vel[e]) * k;
    const q: Vec3 = [...pos];
    q[e] += vel[e] * dt;
    if (!choca(m, ...q, MEDIO, ALTO)) pos[e] = q[e];
    // Contra una pared pasa por arriba.
    else { vel[e] = 0; if (e !== 1) vel[1] = Math.max(vel[1], 5); }
  }
  if (Math.hypot(vel[0], vel[2]) > 0.3) p.rumbo = Math.atan2(vel[0], vel[2]);
}
