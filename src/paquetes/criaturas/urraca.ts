import type { Caido, Caidos } from '../../motor/caidos';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { hacia } from './andante';
import { junto } from './ciervo';
import { volar } from './pizpa';

/** Metros alrededor de quien juega en los que busca cosas, y desde los que las deja para que las junte solo. */
const BUSCA = 20, DEJA = 3;
const VUELA = 9, PERDIDA = 34;
/** Segundos sin moverse para que se pose, metros a los que vuelve a volar, y segundos que pasea antes de volver con algo. */
const DESCANSA = 2.5, LEVANTA = 4.5, PASEO = 5;

export type Suceso = 'junta' | 'entrega' | 'encuentra';
export interface Duena { pos: Vec3; rapidez: number; firme: boolean }

/** Urraca que ya confía: acompaña, trae lo que quedó tirado y cada tanto vuelve con un regalo. */
export class Urraca {
  animo: 'sigue' | 'busca' | 'trae' | 'pasea' | 'posada' = 'sigue';
  botin: { num: number; cantidad: number } | null = null;
  readonly vel: Vec3 = [0, 0, 0];
  rumbo = 0;
  quieta = false;
  private presa: Caido | null = null;
  private seg = 0;
  private reloj = 0;
  private calma = 0;
  private meta: Vec3 = [0, 0, 0];
  /** Lo que se tiró a propósito no se trae de vuelta. */
  private tirados = new WeakSet<Caido>();

  constructor(readonly pos: Vec3) {}
  get centro(): Vec3 { return [this.pos[0], this.pos[1] + 0.2, this.pos[2]]; }
  get libre(): boolean { return !this.quieta && (this.animo === 'sigue' || this.animo === 'posada'); }

  /** Sale a buscar un regalo; al volver avisa con "encuentra". */
  pasear(quien: Vec3, azar: () => number = Math.random): void {
    const a = azar() * Math.PI * 2;
    this.animo = 'pasea';
    this.reloj = PASEO;
    this.meta = [quien[0] + Math.cos(a) * 18, quien[1] + 7, quien[2] + Math.sin(a) * 18];
  }

  actualizar(m: Mundo, caidos: Caidos, d: Duena, dt: number): Suceso | null {
    const { pos } = this;
    this.seg += dt;
    for (const c of caidos.lista) if (c.aparte) this.tirados.add(c);
    if (this.quieta && !this.botin) { this.posarse(m, pos, dt); return null; }
    const lejos = dist(pos, d.pos);
    if (lejos > PERDIDA) { pos.splice(0, 3, d.pos[0] + 3, d.pos[1] + 5, d.pos[2] + 3); this.vel.fill(0); }

    if (this.animo === 'pasea') {
      this.ir(m, this.meta, dt);
      if ((this.reloj -= dt) > 0) return null;
      this.animo = 'trae';
      return 'encuentra';
    }
    if (this.animo === 'trae') {
      this.ir(m, [d.pos[0], d.pos[1] + 1.3, d.pos[2]], dt);
      if (dist(pos, [d.pos[0], d.pos[1] + 1.3, d.pos[2]]) > 1.2) return null;
      this.animo = 'sigue';
      return 'entrega';
    }
    if (this.animo === 'busca') {
      const p = this.presa!;
      if (!caidos.lista.has(p) || dist(p.pos, d.pos) > BUSCA + 4) { this.animo = 'sigue'; return null; }
      this.ir(m, [p.pos[0], p.pos[1] + 0.05, p.pos[2]], dt);
      if (dist(pos, p.pos) > 0.6) return null;
      caidos.lista.delete(p);
      this.botin = { num: p.num, cantidad: p.cantidad };
      this.animo = 'trae';
      return 'junta';
    }
    let mejor = BUSCA;
    for (const c of caidos.lista) {
      const l = dist(c.pos, d.pos);
      if (c.espera || c.aparte || this.tirados.has(c) || l < DEJA || l > mejor) continue;
      mejor = l; this.presa = c; this.animo = 'busca';
    }
    if (this.animo === 'busca') return null;

    this.calma = d.firme && d.rapidez < 0.5 ? this.calma + dt : 0;
    if (this.animo === 'posada') {
      if (lejos > LEVANTA) this.animo = 'sigue'; else this.posarse(m, this.meta, dt);
      return null;
    }
    if (this.calma > DESCANSA) {
      const p = junto(m, d.pos, 1.4, 2.6, 0.2, 0.5, 1);
      this.calma = 0;
      if (p) { this.meta = p; this.animo = 'posada'; return null; }
    }
    const a = this.seg * 0.9;
    this.ir(m, [d.pos[0] + Math.cos(a) * 2.4, d.pos[1] + 2.5 + Math.sin(this.seg * 1.7) * 0.3, d.pos[2] + Math.sin(a) * 2.4], dt);
    return null;
  }
  /** Ya está apoyada: se dibuja con las alas plegadas. */
  get apoyada(): boolean { return (this.quieta || this.animo === 'posada') && Math.hypot(...this.vel) < 0.4; }

  private ir(m: Mundo, meta: Vec3, dt: number): void {
    const d = meta.map((v, i) => v - this.pos[i]!) as Vec3, l = Math.hypot(...d) || 1, v = Math.min(l * 3, Math.max(VUELA, l * 1.2));
    volar(m, this, [(d[0] / l) * v, (d[1] / l) * v, (d[2] / l) * v], dt);
  }
  private posarse(m: Mundo, meta: Vec3, dt: number): void {
    // Baja hasta el piso que tenga debajo.
    let y = Math.floor(meta[1] + 0.3);
    for (let k = 0; k < 12 && !m.solido(Math.floor(meta[0]), y - 1, Math.floor(meta[2])); k++) y--;
    const piso = m.solido(Math.floor(meta[0]), y - 1, Math.floor(meta[2])) ? y - 0.08 : meta[1];
    if (Math.hypot(meta[0] - this.pos[0], meta[2] - this.pos[2]) < 0.15 && Math.abs(this.pos[1] - piso) < 0.12) { this.pos[1] = piso; this.vel.fill(0); return; }
    const [dx, dz, l] = hacia(this.pos, meta);
    volar(m, this, [dx * Math.min(5, l * 4), Math.max(-4, Math.min(4, (piso + Math.min(1.5, l) - this.pos[1]) * 5)), dz * Math.min(5, l * 4)], dt);
    if (this.pos[1] < piso + 0.02 && l < 0.15) this.pos[1] = piso;
  }
}
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
