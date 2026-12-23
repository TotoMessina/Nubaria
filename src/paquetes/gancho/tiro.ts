import { rayo } from '../../motor/fisica';
import type { Jugador } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

export const ALCANCE = 24;
/** Más cerca que esto no hace falta: no se dispara. */
export const MINIMO = 3;
/** Metros por segundo: de la punta al salir, y de quien va colgado. */
const VUELO = 70, ARRASTRE = 17;
/** Bajando va más lento, para llegar al suelo sin lastimarse. */
const BAJADA = 11;
/** Metros a los que se suelta. */
const LLEGA = 1.7;
/** Al llegar a una pared: envión máximo hacia arriba, y segundos y velocidad con que se lo empuja sobre el borde. */
const ENVION = 12, TREPA = 0.9, HACIA = 4;
/** Segundos sin avanzar para soltarse, y máximo colgado. */
const TRABADO = 0.3, MAXIMO = 4;
/** Altura del cuerpo de la que tira la soga. */
const PECHO = 1;

export type Suceso = 'clava' | 'erra' | 'llega' | 'suelta';
export interface Mira { punto: Vec3; celda: Vec3; normal: Vec3 }

/** Dónde se clavaría el gancho, o null si no hay nada al alcance. */
export function apuntar(m: Mundo, o: Vec3, d: Vec3): Mira | null {
  const r = rayo(m, o, d, ALCANCE, true), e = r ? r.normal.findIndex((v) => v !== 0) : -1;
  if (!r || e < 0) return null;
  const t = (r.pos[e]! + (r.normal[e]! > 0 ? 1 : 0) - o[e]!) / d[e]!;
  return t < MINIMO ? null : { punto: o.map((v, i) => v + d[i]! * t) as Vec3, celda: r.pos, normal: r.normal };
}

/** Un tiro de gancho: sale, se clava, arrastra a quien lo tiró y se suelta. Sin dibujo. */
export class Tiro {
  estado: 'libre' | 'va' | 'tira' | 'vuelve' = 'libre';
  punta: Vec3 = [0, 0, 0];
  private mira: Mira | null = null;
  private meta: Vec3 = [0, 0, 0];
  private saltaba = false;
  private colgado = 0;
  private quieto = 0;
  private trepa = 0;
  private menor = Infinity;

  /** El bloque donde se clava. */
  get celda(): Vec3 | undefined { return this.mira?.celda; }

  lanzar(m: Mundo, j: Jugador): boolean {
    if (this.estado !== 'libre') return false;
    const o = j.ojos, d = j.mirada;
    this.mira = apuntar(m, o, d);
    // Apuntando a algo pegado no sale; al aire sí, y vuelve vacío.
    if (!this.mira && rayo(m, o, d, MINIMO, true)) return false;
    this.meta = this.mira?.punto ?? (o.map((v, i) => v + d[i]! * ALCANCE) as Vec3);
    this.punta = [...o];
    this.estado = 'va';
    this.trepa = 0;
    return true;
  }
  soltar(): void { if (this.estado !== 'libre') this.estado = 'vuelve'; }
  reiniciar(): void { this.estado = 'libre'; this.trepa = 0; }

  actualizar(m: Mundo, j: Jugador, salta: boolean, dt: number): Suceso | null {
    const aprieta = salta && !this.saltaba;
    this.saltaba = salta;
    this.trepar(j, dt);
    if (this.estado === 'va') {
      if (!this.llevar(this.meta, dt)) return null;
      if (!this.mira || !m.solido(...this.mira.celda)) { this.estado = 'vuelve'; return 'erra'; }
      this.estado = 'tira';
      this.colgado = this.quieto = 0;
      this.menor = Infinity;
      return 'clava';
    }
    if (this.estado === 'vuelve') { if (this.llevar(j.ojos, dt)) this.estado = 'libre'; return null; }
    if (this.estado !== 'tira') return null;

    const v: Vec3 = [this.meta[0] - j.pos[0], this.meta[1] - j.pos[1] - PECHO, this.meta[2] - j.pos[2]], lejos = Math.hypot(...v);
    this.colgado += dt;
    this.quieto = lejos < this.menor - 0.02 ? 0 : this.quieto + dt;
    this.menor = Math.min(this.menor, lejos);
    // Saltar suelta la soga y conserva el impulso.
    if (aprieta) { j.vel[1] = Math.max(j.vel[1], 5); this.estado = 'vuelve'; return 'suelta'; }
    if (!m.solido(...this.mira!.celda) || this.colgado > MAXIMO) { this.estado = 'vuelve'; return 'suelta'; }
    if (lejos < LLEGA || this.quieto > TRABADO) {
      const { normal: n, celda } = this.mira!, sube = celda[1] + 1.35 - j.pos[1];
      // Contra una pared o un borde, un envión para subirse; sobre un piso o un techo, alcanza con frenar.
      if (n[1] || this.quieto > TRABADO) j.vel = [v[0] * 0.5, Math.min(0, j.vel[1] * 0.3), v[2] * 0.5];
      else { j.vel = [0, Math.min(ENVION, Math.sqrt(48 * Math.max(0.3, sube))), 0]; j.enSuelo = false; this.trepa = TREPA; }
      this.estado = 'vuelve';
      return 'llega';
    }
    const k = 1 - Math.exp(-dt * 12), rapidez = ARRASTRE / lejos;
    for (const e of [0, 1, 2] as const) j.vel[e] += (v[e] * rapidez - j.vel[e]) * k;
    j.vel[1] = Math.max(j.vel[1], -BAJADA);
    // Despega del piso: si no, el roce frena el arranque.
    if (j.enSuelo && v[1] > -1) j.vel[1] = Math.max(j.vel[1], 3);
    return null;
  }

  /** Mientras dura el envión, empuja hacia adentro del bloque: así se queda parado encima. */
  private trepar(j: Jugador, dt: number): void {
    if (this.trepa <= 0) return;
    this.trepa -= dt;
    const { normal: n, celda } = this.mira!, e = n[0] ? 0 : 2, falta = celda[e] + 0.5 - j.pos[e];
    if (j.enSuelo || falta * n[e] > -0.1) { this.trepa = 0; j.vel[e] *= 0.3; return; }
    j.vel[e] = -n[e] * HACIA;
  }

  /** Mueve la punta; devuelve true al llegar. */
  private llevar(a: Vec3, dt: number): boolean {
    const v = a.map((x, i) => x - this.punta[i]!) as Vec3, l = Math.hypot(...v), paso = VUELO * dt;
    if (l <= paso) { this.punta = [...a]; return true; }
    for (const e of [0, 1, 2] as const) this.punta[e] += (v[e] / l) * paso;
    return false;
  }
}
