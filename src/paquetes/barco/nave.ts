import { choca } from '../../motor/fisica';
import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import { ALTO as TECHO, DESDE, HASTA, type Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Metros por segundo: de crucero, apurado, marcha atrás y subiendo o bajando. */
export const CRUCERO = 9, APURO = 12.5;
const ATRAS = 3, SUBE = 4;
/** Qué tan rápido llega a la velocidad buscada, y radianes por segundo que dobla. */
const EMPUJE = 1.1, FRENA = 0.8, ASCENSOR = 2.5, TIMON = 1.7;
/** Cuánto lo llevan el viento y las corrientes de aire. */
const DERIVA = 0.35, SOPLO = 0.5;
/** Medio ancho y alto que ocupa, con alguien parado adentro. */
export const MEDIO = 1.3, ALTO = 2.2;
/** Altura de la cubierta, y metros hacia atrás del centro donde va el timón. */
export const CUBIERTA = 0.35, POPA = 0.75;
/** Lo más bajo que llega: rozando la bruma. Y cuánto puede alejarse del archipiélago. */
const FONDO = -3;
export const AFUERA = 14;
/** Velocidad desde la que un choque se siente. */
const GOLPE = 4;

/** Barco que vuela. `rumbo` es como el de la cámara: 0 mira hacia −z. No sabe nada de dibujo. */
export class Nave implements Montura {
  readonly manos = 'timon' as const;
  readonly lejos = 7;
  readonly pasajero = [-1.1, 0.35] as const;
  readonly vel: Vec3 = [0, 0, 0];
  abordo = false;
  /** Apoyado en algo. */
  posado = false;
  pideBajar = false;
  /** Hacia dónde quiere salir del archipiélago, si está en el final. */
  salida: [x: number, z: number] | null = null;
  /** Fuerza del último choque; quien lo lee lo pone en 0. */
  choque = 0;
  /** Cuánto está doblando, de −1 a 1: para inclinarlo. */
  vira = 0;
  private agachaba = true;

  constructor(readonly pos: Vec3, public rumbo: number) {}
  get proa(): [x: number, z: number] { return [Math.sin(this.rumbo), -Math.cos(this.rumbo)]; }
  get centro(): Vec3 { return [this.pos[0], this.pos[1] + 0.6, this.pos[2]]; }
  /** Dónde va parado quien timonea. */
  get puesto(): Vec3 { const [x, z] = this.proa; return [this.pos[0] - x * POPA, this.pos[1] + CUBIERTA, this.pos[2] - z * POPA]; }

  subir(j: Jugador): void {
    j.montura = this;
    this.abordo = this.agachaba = true;
    this.pideBajar = false;
    j.pos = this.puesto;
  }

  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    // A y D doblan, y la vista acompaña; avanzando, la proa va hacia donde se mira.
    j.yaw += i.lateral * TIMON * dt;
    const falta = Math.atan2(Math.sin(j.yaw - this.rumbo), Math.cos(j.yaw - this.rumbo)), gira = i.lateral || i.avance ? Math.max(-TIMON * dt, Math.min(TIMON * dt, falta * Math.min(1, dt * 4))) : 0;
    this.rumbo += gira;
    this.vira += ((dt ? gira / (TIMON * dt) : 0) - this.vira) * (1 - Math.exp(-dt * 4));
    const v = i.avance > 0 ? (i.corre ? APURO : CRUCERO) : i.avance < 0 ? -ATRAS : 0, [x, z] = this.proa;
    const alto = (i.salta ? SUBE : 0) - (i.agacha ? SUBE : 0) + j.ascenso * SOPLO, suelto = this.posado ? 0 : DERIVA;
    this.salida = null;
    this.mover(m, [x * v + j.viento[0] * suelto, alto, z * v + j.viento[2] * suelto], v ? EMPUJE : FRENA, dt);
    // Posado, volver a apretar la tecla de bajar es bajarse.
    if (i.agacha && !this.agachaba && this.posado) this.pideBajar = true;
    this.agachaba = !!i.agacha;
    j.pos = this.puesto;
    j.vel = [...this.vel];
  }
  /** Sin nadie se queda flotando donde está. */
  esperar(m: Mundo, dt: number): void { this.vira *= Math.exp(-dt * 3); this.mover(m, [0, 0, 0], FRENA * 2, dt); }

  private mover(m: Mundo, meta: Vec3, ritmo: number, dt: number): void {
    const { pos, vel } = this, n = Math.max(1, Math.ceil(dt * 60)), h = dt / n;
    for (let s = 0; s < n; s++) {
      if (choca(m, ...pos, MEDIO, ALTO)) { pos[1] += h * 4; continue; } // le construyeron encima
      this.posado = false;
      for (const e of [0, 2, 1] as const) {
        vel[e] += (meta[e] - vel[e]) * (1 - Math.exp(-h * (e === 1 ? ASCENSOR : ritmo)));
        const p: Vec3 = [...pos];
        p[e] += vel[e] * h;
        if (!choca(m, ...p, MEDIO, ALTO)) { pos[e] = p[e]; continue; }
        if (Math.abs(vel[e]) > GOLPE) this.choque = Math.max(this.choque, Math.abs(vel[e]));
        // De costado rebota un poco; abajo se apoya.
        vel[e] = e === 1 ? 0 : -vel[e] * 0.25;
      }
      this.posado = choca(m, pos[0], pos[1] - 0.08, pos[2], MEDIO, 0.1);
      for (const e of [0, 2] as const) if (pos[e] < DESDE - AFUERA || pos[e] > HASTA + AFUERA) { const s = Math.sign(pos[e]); if (meta[e] * s > 1) this.salida = e ? [0, s] : [s, 0]; pos[e] = Math.max(DESDE - AFUERA, Math.min(HASTA + AFUERA, pos[e])); vel[e] = 0; }
      const y = Math.max(FONDO, Math.min(TECHO - 3, pos[1]));
      if (y !== pos[1]) { pos[1] = y; vel[1] = 0; }
    }
  }
}

/** Un hueco donde entra el barco, cerca de un punto; null si no hay. */
export function hueco(m: Mundo, [x, y, z]: Vec3, rumbo: number, giro = Math.PI * 2): Vec3 | null {
  for (let alza = 0.2; alza < 7; alza += 1) for (const d of [3, 4, 5.5]) for (let k = 0; k < 9; k++) {
    const a = rumbo + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (giro / 9), p: Vec3 = [x + Math.sin(a) * d, y + alza, z - Math.cos(a) * d];
    if (p[1] < TECHO - 3 && !choca(m, ...p, MEDIO, ALTO)) return p;
  }
  return null;
}
/** Tierra firme al lado del barco para bajarse; null si está lejos de la costa. */
export function orilla(m: Mundo, [x, y, z]: Vec3): Vec3 | null {
  for (const d of [1.8, 2.3, 3, 0]) for (let k = 0; k < (d ? 16 : 1); k++) {
    const a = (k / 16) * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    for (let b = Math.floor(y) + 2; b >= Math.floor(y) - 3; b--)
      if (m.solido(Math.floor(px), b - 1, Math.floor(pz)) && !choca(m, px, b, pz, 0.3, 1.72)) return [px, b, pz];
  }
  return null;
}
