import { ALTO_CAUCE, LADOS } from '../../motor/canales';
import { choca } from '../../motor/fisica';
import { altoDe, empuje } from '../../motor/liquidos';
import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Metros por segundo: remando, apurado, hacia atrás, y lo que lo lleva la corriente. */
export const REMA = 3.4, APURA = 5, ATRAS = 1.8, DERIVA = 0.9;
/** Qué tan rápido llega a la velocidad buscada, y radianes por segundo que dobla. */
const EMPUJE = 1.8, TIMON = 1.9, GIRA = 3.2;
/** Metros del centro a la orilla que tiene adelante, y entre un bote y otro. */
const PROA = 0.8, ENTRE = 1.75;
/** Menos agua que esto no lo sostiene. */
const CALADO = 0.3;
/** Dónde va sentado quien rema, detrás del centro, y cuánto baja los pies: así los ojos quedan a un metro del agua. */
export const BANCO = 0.36;
const SENTADO = 0.5;
/** Cosas que entran. */
export const CUPO = 300;
export type Carga = Record<string, number>;
export interface Guardado { pos: Vec3; rumbo: number; abordo: boolean; carga: Carga; vuelve?: boolean }
export const cuanto = (c: Carga): number => Object.values(c).reduce((s, k) => s + k, 0);

/** Los botes del mundo en el que se está, para que otros paquetes los encuentren. */
export const flota = new Set<Bote>();

/** Altura del agua en la que puede flotar cerca de esa altura, o null. Con `alguien`, tiene que entrar también quien rema. */
export function superficie(m: Mundo, x: number, y: number, z: number, alguien = false): number | null {
  const a = Math.floor(x), c = Math.floor(z);
  for (let b = Math.floor(y) + 1; b >= Math.floor(y) - 1; b--) {
    if (!m.dentro(a, b, c)) continue;
    const l = m.liquido(a, b, c), alto = l ? (l.def.quema || l.clase === 'cae' ? 0 : altoDe(m, a, b, c)) : m.cauces.has(m.indice(a, b, c)) ? ALTO_CAUCE : 0;
    if (alto >= CALADO && Math.abs(b + alto - y) < 0.75 && !m.solido(a, b + 1, c) && !(alguien && m.solido(a, b + 2, c))) return b + alto;
  }
  return null;
}

/** Un bote angosto: entra en los canales. `pos` es el centro, a la altura del agua, y `rumbo` como el de la cámara: 0 mira hacia −z. */
export class Bote implements Montura {
  readonly postura = 'sentado' as const;
  readonly lejos = 4.6;
  readonly vel: Vec3 = [0, 0, 0];
  abordo = false;
  pideBajar = false;
  flota = true;
  enCanal = false;
  /** Alguien lo retiene, por ejemplo un muelle. Se borra solo en cada cuadro. */
  amarrado = false;
  /** Va solo canal arriba, hasta donde empieza. */
  vuelve = false;
  /** Avance de la remada: sube remando hacia adelante y baja hacia atrás. */
  remada = 0;
  /** Los otros botes, para no encimarse. */
  otros: () => Iterable<Bote> = () => [];
  private agachaba = true;

  constructor(readonly pos: Vec3, public rumbo: number, readonly carga: Carga = {}) {}
  get proa(): [x: number, z: number] { return [Math.sin(this.rumbo), -Math.cos(this.rumbo)]; }
  /** Un punto del bote: metros hacia adelante y hacia arriba del agua. */
  punto(adelante: number, arriba: number): Vec3 { const [x, z] = this.proa; return [this.pos[0] + x * adelante, this.pos[1] + arriba, this.pos[2] + z * adelante]; }
  get puesto(): Vec3 { return this.punto(-BANCO, -SENTADO); }

  subir(j: Jugador): void {
    j.montura = this;
    this.abordo = this.agachaba = true;
    this.pideBajar = false;
    j.pos = this.puesto;
    j.vel = [0, 0, 0];
  }
  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    j.yaw += i.lateral * TIMON * dt;
    const v = i.avance > 0 ? (i.corre ? APURA : REMA) : i.avance < 0 ? -ATRAS : 0;
    this.mover(m, [Math.sin(j.yaw) * v, -Math.cos(j.yaw) * v], v < 0, dt);
    this.remada += v * dt * 0.3;
    if (i.agacha && !this.agachaba) this.pideBajar = true;
    this.agachaba = !!i.agacha;
    j.pos = this.puesto;
    j.vel = [...this.vel];
    j.mojado = null; // va adentro, aunque los pies queden más abajo que el agua
  }
  /** Sin nadie: vacío se queda donde está, y cargado se deja llevar. */
  esperar(m: Mundo, dt: number): void { this.mover(m, [0, 0], false, dt); this.amarrado = false; }

  private mover(m: Mundo, meta: [number, number], atras: boolean, dt: number): void {
    const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n;
    for (let s = 0; s < n; s++) this.paso(m, meta, atras, h);
  }
  private paso(m: Mundo, [mx, mz]: [number, number], atras: boolean, h: number): void {
    const { pos, vel } = this, agua = superficie(m, ...pos, this.abordo);
    this.flota = agua !== null;
    if (agua === null) return this.varado(m, h);
    pos[1] += (agua - pos[1]) * (1 - Math.exp(-h * 9));
    vel[1] = 0;
    const a = Math.floor(pos[0]), b = Math.floor(agua), c = Math.floor(pos[2]), cauce = m.cauces.get(m.indice(a, b, c));
    this.enCanal = !!cauce;
    if (this.abordo) this.vuelve = false;
    // Antes de salir a la laguna se queda: ahí la corriente ya no lo traería de nuevo.
    if (this.vuelve && (!cauce || !this.sigueArriba(m, a, b, c, cauce.corre))) this.vuelve = false;
    if (this.abordo || (!this.amarrado && (this.vuelve || cuanto(this.carga)))) { const f = cauce?.corre ?? empuje(m, a, b, c), v = this.vuelve ? -DERIVA : DERIVA; mx += f[0] * v; mz += f[2] * v; }
    const antes: [number, number] = [pos[0], pos[2]];
    if (cauce) this.porCanal(m, cauce.lados, [a, b, c], mx, mz, h);
    else {
      const k = 1 - Math.exp(-h * EMPUJE);
      vel[0] += (mx - vel[0]) * k; vel[2] += (mz - vel[2]) * k;
      for (const e of [0, 2] as const) {
        const s = Math.sign(vel[e]), lado = (e ? 2 : 0) + (s < 0 ? 1 : 0), va = pos[e] + vel[e] * h;
        if (s && this.entra(m, e, va, lado) && this.entra(m, e, va + s * PROA, lado)) pos[e] = va; else vel[e] = 0;
      }
    }
    // La proa va hacia donde se mueve; remando hacia atrás, la popa.
    const dx = pos[0] - antes[0], dz = pos[2] - antes[1], v = Math.hypot(dx, dz) / h;
    if (v < 0.15) return;
    const falta = Math.atan2(dx, -dz) + (atras ? Math.PI : 0) - this.rumbo, gira = Math.atan2(Math.sin(falta), Math.cos(falta));
    this.rumbo += Math.max(-GIRA * h, Math.min(GIRA * h, gira * Math.min(1, h * 7)));
  }
  /** ¿Hay más canal del lado de donde viene el agua? */
  private sigueArriba(m: Mundo, a: number, b: number, c: number, [fx, , fz]: Readonly<Vec3>): boolean {
    return LADOS.some(([x, z]) => x * fx + z * fz < -0.25 && m.dentro(a + x, b, c + z) && m.cauces.has(m.indice(a + x, b, c + z)));
  }
  /** ¿Se puede estar en ese lugar, llegando por ese lado? Un canal sólo se toma por donde está abierto. */
  private entra(m: Mundo, e: 0 | 2, va: number, lado: number): boolean {
    const p: Vec3 = [...this.pos];
    p[e] = va;
    const y = superficie(m, ...p, this.abordo);
    if (y === null) return false;
    const q = m.cauces.get(m.indice(Math.floor(p[0]), Math.floor(y), Math.floor(p[2])));
    return (!q || !!(q.lados & (1 << (lado ^ 1)))) && !this.tapado(p[0], p[1], p[2]);
  }
  /** Otro bote en el medio. Sólo frena al que se le acerca, así dos encimados se pueden separar. */
  private tapado(x: number, y: number, z: number): boolean {
    for (const o of this.otros()) {
      if (o === this || Math.abs(o.pos[1] - y) > 1) continue;
      const d = Math.hypot(o.pos[0] - x, o.pos[2] - z);
      if (d < ENTRE && d < Math.hypot(o.pos[0] - this.pos[0], o.pos[2] - this.pos[2])) return true;
    }
    return false;
  }
  /** En un canal va por el medio, y en cada cruce toma el lado más parecido a donde quiere ir. */
  private porCanal(m: Mundo, lados: number, [a, b, c]: Vec3, mx: number, mz: number, h: number): void {
    const { pos, vel } = this, quiere = Math.hypot(mx, mz), rapidez = Math.hypot(vel[0], vel[2]), centro = [a + 0.5, 0, c + 0.5];
    const [dx, dz] = quiere > 0.05 ? [mx / quiere, mz / quiere] : rapidez > 0.02 ? [vel[0] / rapidez, vel[2] / rapidez] : [0, 0];
    let lado = -1, mejor = 0.25;
    LADOS.forEach(([x, z], k) => {
      const parecido = x * dx + z * dz;
      if (parecido <= mejor || !(lados & (1 << k)) || superficie(m, pos[0] + x, b + ALTO_CAUCE, pos[2] + z, this.abordo) === null) return;
      lado = k; mejor = parecido;
    });
    const va = lado < 0 ? 0 : quiere > 0.05 ? quiere : 0, v = (lado < 0 ? Math.min(rapidez, 1) : rapidez) + (va - rapidez) * (1 - Math.exp(-h * EMPUJE));
    const alMedio = (e: 0 | 2) => { const d = centro[e]! - pos[e], x = pos[e] + Math.sign(d) * Math.min(Math.abs(d), Math.max(1, v) * h); const p: Vec3 = [...pos]; p[e] = x; if (!this.tapado(...p)) pos[e] = x; };
    vel[0] = vel[2] = 0;
    if (lado < 0) { if (dx || dz) { alMedio(0); alMedio(2); } return; }
    const e = lado < 2 ? 0 : 2, otro = e ? 0 : 2, s = LADOS[lado]![e ? 1 : 0];
    alMedio(otro);
    vel[e] = s * v;
    if (Math.abs(centro[otro]! - pos[otro]) > 0.15) return;
    const p: Vec3 = [...pos];
    p[e] += vel[e] * h;
    if (this.tapado(p[0] + (e ? 0 : s * 0.01), p[1], p[2] + (e ? s * 0.01 : 0))) vel[e] = 0; else pos[e] = p[e];
  }
  /** Se quedó sin agua: cae hasta apoyarse en algo. */
  private varado(m: Mundo, h: number): void {
    const { pos, vel } = this, a = Math.floor(pos[0]), c = Math.floor(pos[2]), b = Math.floor(pos[1] - 0.16), fondo = b + (m.canal(a, b, c) ? 0.46 : 1.16);
    vel[0] = vel[2] = 0;
    if (m.solido(a, b, c) && pos[1] <= fondo + 0.02) { pos[1] = Math.min(fondo, pos[1] + h * 4); vel[1] = 0; return; }
    vel[1] = Math.max(-18, vel[1] - 20 * h);
    const y = pos[1] + vel[1] * h;
    pos[1] = m.solido(a, b, c) ? Math.max(fondo, y) : y;
  }
}

/** Dónde pararse al bajar, lo más cerca posible y del lado al que se mira. Sin orilla, al agua. */
export function orilla(m: Mundo, [x, y, z]: Vec3, yaw: number): Vec3 {
  for (const d of [1, 1.5, 2.1]) for (let k = 0; k < 16; k++) {
    const a = yaw + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 8, px = x + Math.sin(a) * d, pz = z - Math.cos(a) * d, i = Math.floor(px), l = Math.floor(pz);
    for (let b = Math.floor(y) + 2; b >= Math.floor(y); b--)
      if (m.solido(i, b - 1, l) && !m.canal(i, b - 1, l) && !m.liquido(i, b, l) && !choca(m, px, b, pz, 0.3, 1.72)) return [px, b, pz];
  }
  return [x, m.canal(Math.floor(x), Math.floor(y), Math.floor(z)) ? Math.floor(y) + 1 : y - 0.6, z];
}
