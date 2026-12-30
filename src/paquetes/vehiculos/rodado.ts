import { choca, tope } from '../../motor/fisica';
import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import { inmerso } from '../../motor/liquidos';
import { ALTO as TECHO, DESDE, HASTA, type Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

export type Cual = 'bicicleta' | 'moto' | 'avioneta';
export interface Modelo {
  nombre: string; precio: number; detalle: string;
  /** Metros por segundo: andando, apurado, y qué tan rápido llega. */
  anda: number; apura: number; empuje: number;
  salto: number; vuela: boolean;
  medio: number; alto: number;
  /** Cuánto más arriba que el piso van los pies de quien maneja, y dónde va el pasajero: metros atrás y altura. */
  sube: number; pasajero: readonly [atras: number, alto: number];
}
export const MODELOS: Record<Cual, Modelo> = {
  bicicleta: { nombre: 'Bicicleta', precio: 150, detalle: 'Más rápida que correr, y sube escalones sola', anda: 7.5, apura: 9.5, empuje: 2.2, salto: 7.4, vuela: false, medio: 0.35, alto: 1.8, sube: 0, pasajero: [0.6, 0.7] },
  moto: { nombre: 'Moto', precio: 800, detalle: 'La más rápida por tierra. Sube escalones sola', anda: 11, apura: 15, empuje: 1.6, salto: 8, vuela: false, medio: 0.4, alto: 1.8, sube: 0, pasajero: [0.6, 0.62] },
  avioneta: { nombre: 'Avioneta', precio: 2600, detalle: 'Despega en pocos metros y vuela más rápido que el barco', anda: 16, apura: 21, empuje: 1, salto: 0, vuela: true, medio: 1.1, alto: 2.2, sube: 0.35, pasajero: [0.75, 0.15] },
};
export const CUALES = Object.keys(MODELOS) as Cual[];

const GRAVEDAD = 24, ATRAS = 3, TIMON = 2.4, FRENA = 2.2;
/** Lo que trepa sin saltar, y segundos en el aire en los que todavía puede. */
const ESCALON = 1.05, GRACIA = 0.15;
/** Velocidad desde la que un choque se siente. */
const GOLPE = 4;
/** De la avioneta: velocidad para despegar, para sostenerse, sin acelerar y frenando; y metros por segundo que cae o que sube con las teclas. */
const DESPEGA = 6, SOSTIENE = 5, PLANEA = 11, LENTA = 4, CAE = 4.5, ELEVA = 5;
/** Lo más bajo que llega volando, y cuánto puede alejarse del archipiélago. */
const FONDO = -3, AFUERA = 14;
/** Metros de líquido en los que ya no anda, y altura en la que se lo da por caído. */
const HONDO = 0.9, PERDIDO = -8;

/** Algo con ruedas que se maneja, y a veces vuela. `rumbo` es como el de la cámara: 0 mira hacia −z. No sabe nada de dibujo. */
export class Rodado implements Montura {
  readonly manos = 'crin' as const;
  get corrido(): readonly [number, number] { return this.cual === 'bicicleta' ? [0.25, 0] : this.cual === 'moto' ? [0.2, 0.04] : [0, 0]; }
  get lejos(): number { return this.modelo.vuela ? 8 : 4.6; }
  readonly modelo: Modelo;
  readonly vel: Vec3 = [0, 0, 0];
  abordo = false; pideBajar = false; enSuelo = false; volando = false;
  /** Velocidad hacia adelante. */
  va = 0;
  vira = 0;
  /** Fuerza del último choque; quien lo lee lo pone en 0. */
  choque = 0;
  salida: [x: number, z: number] | null = null;
  /** Se hundió o se cayó de las islas. */
  perdido = false;
  /** Lo que falta para que la vista alcance el escalón que se subió. */
  private alza = 0;
  private aire = 0;
  private agachaba = true;

  constructor(readonly cual: Cual, readonly pos: Vec3, public rumbo: number) { this.modelo = MODELOS[cual]; }
  get pasajero(): readonly [number, number] { return this.modelo.pasajero; }
  get frente(): [x: number, z: number] { return [Math.sin(this.rumbo), -Math.cos(this.rumbo)]; }
  get centro(): Vec3 { return [this.pos[0], this.pos[1] + 0.7, this.pos[2]]; }
  /** Dónde se dibuja y dónde va quien maneja. */
  get visto(): Vec3 { return [this.pos[0], this.pos[1] - this.alza, this.pos[2]]; }

  subir(j: Jugador): void {
    j.montura = this;
    this.abordo = this.agachaba = true;
    this.pideBajar = false;
    j.yaw = this.rumbo;
    this.dejar(j);
  }
  private dejar(j: Jugador): void { const [x, y, z] = this.visto; j.pos = [x, y + this.modelo.sube, z]; j.vel = [...this.vel]; j.enSuelo = this.enSuelo; }

  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    const { modelo: q } = this;
    j.yaw += i.lateral * TIMON * 0.7 * dt;
    const falta = Math.atan2(Math.sin(j.yaw - this.rumbo), Math.cos(j.yaw - this.rumbo)), gira = Math.abs(this.va) > 0.3 ? Math.max(-TIMON * dt, Math.min(TIMON * dt, falta * Math.min(1, dt * 6))) : 0;
    this.rumbo += gira;
    this.vira += ((dt ? gira / (TIMON * dt) : 0) - this.vira) * (1 - Math.exp(-dt * 6));
    let meta = i.avance > 0 ? (i.corre ? q.apura : q.anda) : i.avance < 0 ? -ATRAS : 0, sube: number | null = null;
    if (this.volando) {
      if (i.avance <= 0) meta = i.avance ? LENTA : PLANEA;
      sube = j.mirada[1] * this.va + (i.salta ? ELEVA : 0) - (i.agacha ? ELEVA : 0) - (this.va < SOSTIENE ? CAE : 0) + j.ascenso * 0.5;
    } else if (q.vuela && this.va > DESPEGA && (i.salta || !this.enSuelo)) { this.volando = true; sube = ELEVA; }
    else if (i.salta && this.enSuelo && q.salto) { this.vel[1] = q.salto; this.enSuelo = false; this.aire = GRACIA; }
    this.va += (meta - this.va) * (1 - Math.exp(-dt * (meta || this.volando ? q.empuje : FRENA)));
    this.mover(m, sube, dt);
    if (i.agacha && !this.agachaba && !this.volando) this.pideBajar = true;
    this.agachaba = !!i.agacha;
    this.dejar(j);
  }
  /** Sin nadie: se frena y cae hasta apoyarse. */
  esperar(m: Mundo, dt: number): void {
    this.volando = false;
    this.vira *= Math.exp(-dt * 3);
    this.va *= Math.exp(-dt * 4);
    if (this.enSuelo && Math.abs(this.va) < 0.02 && choca(m, this.pos[0], this.pos[1] - 0.06, this.pos[2], this.modelo.medio, 0.1)) { this.va = 0; this.vel.fill(0); return; }
    this.mover(m, null, dt);
  }

  /** `sube` es la velocidad vertical buscada al volar; si es null, manda la gravedad. */
  private mover(m: Mundo, sube: number | null, dt: number): void {
    const { pos, vel, modelo: { medio, alto } } = this, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    this.salida = null;
    this.alza *= Math.exp(-dt * 12);
    for (let s = 0; s < n; s++) {
      if (choca(m, ...pos, medio, alto)) { pos[1] += h * 6; vel[1] = 0; continue; }
      const [fx, fz] = this.frente;
      vel[0] = fx * this.va; vel[2] = fz * this.va;
      vel[1] = sube === null ? Math.max(-40, vel[1] - GRAVEDAD * h) : vel[1] + (sube - vel[1]) * (1 - Math.exp(-h * 4));
      let topo = false;
      for (const e of [0, 2] as const) {
        const p: Vec3 = [...pos];
        p[e] += vel[e] * h;
        if (!choca(m, ...p, medio, alto)) { pos[e] = p[e]; continue; }
        // Un escalón se sube solo; una pared, no.
        p[1] += ESCALON;
        if (this.aire < GRACIA && !choca(m, ...p, medio, alto) && !choca(m, pos[0], p[1], pos[2], medio, alto)) {
          const y = Math.max(pos[1], tope(m, p[0], pos[1], p[2], medio));
          if (y - pos[1] <= ESCALON) { this.alza += y - pos[1]; pos[1] = y + 0.001; pos[e] = p[e]; vel[1] = 0; continue; }
        }
        // Rozar una pared de costado frena apenas; de frente, golpea.
        const fuerza = Math.abs(vel[e]);
        if (fuerza > Math.abs(this.va) * 0.6) topo = true;
        if (topo && fuerza > GOLPE) this.choque = Math.max(this.choque, fuerza);
        vel[e] = 0;
      }
      if (topo) this.va *= Math.abs(this.va) > GOLPE ? -0.12 : 0;
      const y = pos[1] + vel[1] * h;
      if (choca(m, pos[0], y, pos[2], medio, alto)) {
        if (vel[1] < 0) {
          if (vel[1] < -12) this.choque = Math.max(this.choque, -vel[1] * 0.6);
          pos[1] = Math.min(pos[1], tope(m, pos[0], y, pos[2], medio) + 0.001);
          this.enSuelo = true; this.aire = 0; this.volando = false; sube = null;
        }
        vel[1] = 0;
      } else { pos[1] = y; this.aire += h; if (this.aire > 0.05) this.enSuelo = false; }
      for (const e of [0, 2] as const) if (pos[e] < DESDE - AFUERA || pos[e] > HASTA + AFUERA) { const l = Math.sign(pos[e]); if (vel[e] * l > 1) this.salida = e ? [0, l] : [l, 0]; pos[e] = Math.max(DESDE - AFUERA, Math.min(HASTA + AFUERA, pos[e])); }
      if (pos[1] > TECHO - 3) { pos[1] = TECHO - 3; vel[1] = Math.min(0, vel[1]); }
      if (this.volando && pos[1] < FONDO) { pos[1] = FONDO; vel[1] = Math.max(0, vel[1]); }
    }
    this.perdido = pos[1] < PERDIDO || (inmerso(m, pos)?.hondo ?? 0) > HONDO;
  }
}

/** Un lugar con piso adelante de quien juega donde entra; null si no hay. */
export function lugarPara(m: Mundo, cual: Cual, [x, y, z]: Readonly<Vec3>, yaw: number): Vec3 | null {
  const { medio, alto } = MODELOS[cual];
  for (const d of [medio + 0.9, medio + 1.7, medio + 2.6]) for (const g of [0, 0.5, -0.5, 1, -1]) for (const dy of [0, 1, -1]) {
    const p: Vec3 = [x + Math.sin(yaw + g) * d, Math.floor(y + 0.1) + dy + 0.02, z - Math.cos(yaw + g) * d];
    if (!choca(m, ...p, medio, alto) && choca(m, p[0], p[1] - 0.6, p[2], 0.2, 0.5)) return p;
  }
  return null;
}
