import { LADOS } from '../../motor/canales';
import { choca } from '../../motor/fisica';
import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** ¿Hay un riel en esa celda? */
export type Via = (x: number, y: number, z: number) => boolean;

/** Empujando por lo llano, lo más rápido que baja una cuesta sola, y con rieles impulsores. */
export const EMPUJA = 6.5, CUESTA = 8, IMPULSA = 13;
const FUERZA = 9, FRENO = 12, GRAVEDAD = 5.5, ROCE = 0.3, IMPULSO = 16;
/** Qué tan rápido acomoda la proa, y radianes que suman las teclas de costado para elegir en un cruce. */
const ACOMODA = 7, DE_COSTADO = 1.2;
/** Cuánto bajan los pies al sentarse. */
const SENTADO = 0.35;

/** El riel que hay para ese lado: al mismo nivel, un escalón más arriba o uno más abajo. */
function mira(via: Via, [x, y, z]: Readonly<Vec3>, lado: number): Vec3 | null {
  const [dx, dz] = LADOS[lado]!;
  for (const dy of [0, 1, -1]) if (via(x + dx, y + dy, z + dz)) return [x + dx, y + dy, z + dz];
  return null;
}
/** El riel con el que se une por ese lado, si el otro también se une con este. */
export function unida(via: Via, p: Readonly<Vec3>, lado: number): Vec3 | null {
  const o = mira(via, p, lado), v = o && mira(via, o, lado ^ 1);
  return v && v[1] === p[1] ? o : null;
}
/** Un número por forma, en base 3: por cada lado, 0 si no sigue, 1 si sigue y 2 si sigue subiendo. */
export const formaDe = (via: Via, p: Readonly<Vec3>): number => LADOS.reduce((n, _, k) => { const o = unida(via, p, k); return n + (o ? (o[1] > p[1] ? 2 : 1) : 0) * 3 ** k; }, 0);
export const lados = (forma: number): number[] => LADOS.map((_, k) => Math.floor(forma / 3 ** k) % 3);
/** Los tramos que se dibujan: de qué lado a qué lado. Uno suelto queda derecho. */
export function tramos(forma: number): [de: number, a: number][] {
  const hay = lados(forma).flatMap((v, k) => (v ? [k] : []));
  if (hay.length < 2) { const k = hay[0] ?? 0; return [[k, k ^ 1]]; }
  if (hay.length === 2) return [[hay[0]!, hay[1]!]];
  const pares = ([[0, 1], [2, 3]] as [number, number][]).filter(([a, b]) => hay.includes(a) && hay.includes(b)), sola = hay.find((k) => !hay.includes(k ^ 1));
  return sola === undefined ? pares : [...pares, ...pares.flatMap(([a, b]): [number, number][] => [[sola, a], [sola, b]])];
}
/** Punto de un tramo, con `t` de 0 a 1, desde la esquina de la celda. Las curvas van derecho de borde a borde. */
export function punto(altos: readonly number[], de: number, a: number, t: number): Vec3 {
  const borde = (k: number): Vec3 => [0.5 + LADOS[k]![0] / 2, altos[k] === 2 ? 1 : 0, 0.5 + LADOS[k]![1] / 2], p = borde(de), q = borde(a);
  return p.map((v, i) => v + (q[i]! - v) * t) as Vec3;
}
const giro = (de: number, a: number): number => Math.atan2(Math.sin(a - de), Math.cos(a - de));

export interface GuardadoVagoneta { celda: Vec3; de: number; a: number; t: number; abordo: boolean }

/** Una vagoneta: va por el medio de los rieles y nunca se sale. `rumbo` es como el de la cámara. */
export class Vagoneta implements Montura {
  readonly postura = 'sentado' as const;
  /** Metros por segundo, siempre hacia el lado `a`. */
  v = 0;
  rumbo: number;
  /** Cuánto levanta la proa, en radianes. */
  cabeceo = 0;
  abordo = false;
  pideBajar = false;
  /** Se quedó sin riel. */
  suelta = false;
  /** Rieles recorridos, para el ruido. */
  tramo = 0;
  impulsada = false;
  otras: () => Iterable<Vagoneta> = () => [];
  private agachaba = true;

  constructor(readonly celda: Vec3, private readonly via: Via, private readonly impulsor: Via, public de = 0, public a = 1, public t = 0.5) { this.rumbo = this.hacia; }

  private get altos(): number[] { return lados(formaDe(this.via, this.celda)); }
  get pos(): Vec3 { return punto(this.altos, this.de, this.a, this.t).map((v, i) => v + this.celda[i]!) as Vec3; }
  /** Hacia dónde avanza en este riel. */
  get hacia(): number { const p = punto([], this.de, this.a, 0), q = punto([], this.de, this.a, 1); return Math.atan2(q[0] - p[0], p[2] - q[2]); }

  /** Queda mirando para donde mira quien la pone. */
  apuntar(yaw: number): void {
    const hay = this.salidas(-1);
    this.a = this.elegir(hay, yaw) ?? this.mejor([0, 1, 2, 3], yaw);
    const otra = hay.filter((k) => k !== this.a);
    this.de = otra.includes(this.a ^ 1) ? this.a ^ 1 : otra[0] ?? this.a ^ 1;
    this.rumbo = this.hacia;
  }
  subir(j: Jugador): void {
    j.montura = this;
    this.abordo = this.agachaba = true;
    this.pideBajar = false;
    j.yaw += giro(j.yaw, this.rumbo);
    this.sentar(j);
  }
  private sentar(j: Jugador): void { const [x, y, z] = this.pos; j.pos = [x, y + 0.2 - SENTADO, z]; j.vel = [0, 0, 0]; j.mojado = null; }
  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    const antes = this.rumbo, quiere = i.lateral ? this.rumbo + i.lateral * DE_COSTADO : j.yaw;
    // Se empuja hacia donde se mira: de espaldas, adelante es para atrás.
    this.mover(m, i.avance ? (Math.cos(giro(this.hacia, j.yaw)) >= -0.1 ? i.avance : -i.avance) : 0, quiere, dt);
    // La vista acompaña las curvas, y se puede seguir mirando para los costados.
    j.yaw += giro(antes, this.rumbo);
    if (i.agacha && !this.agachaba) this.pideBajar = true;
    this.agachaba = !!i.agacha;
    this.sentar(j);
  }
  /** Sin nadie: sigue con el envión y rueda cuesta abajo. */
  esperar(m: Mundo, dt: number): void { this.mover(m, 0, null, dt); }

  private salidas(menos: number): number[] { return [0, 1, 2, 3].filter((k) => k !== menos && unida(this.via, this.celda, k)); }
  private mejor(l: number[], rumbo: number): number { const s = (k: number) => LADOS[k]![0] * Math.sin(rumbo) - LADOS[k]![1] * Math.cos(rumbo); return l.reduce((a, b) => (s(b) > s(a) + 1e-6 ? b : a)); }
  private elegir(l: number[], rumbo: number | null): number | null { return !l.length ? null : rumbo === null ? (l.includes(this.de ^ 1) ? this.de ^ 1 : l[0]!) : this.mejor(l, rumbo); }

  private mover(m: Mundo, empuje: number, quiere: number | null, dt: number): void {
    if (!this.via(...this.celda)) { this.suelta = true; return; }
    const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n;
    for (let k = 0; k < n; k++) empuje = this.paso(m, empuje, quiere, h);
    // La vagoneta es igual de los dos lados: si cambia de sentido no gira.
    let falta = giro(this.rumbo, this.hacia);
    if (Math.abs(falta) > Math.PI / 2 + 0.01) falta = giro(this.rumbo, this.hacia + Math.PI);
    const k = 1 - Math.exp(-dt * ACOMODA), altos = this.altos, sube = Number(altos[this.a] === 2) - Number(altos[this.de] === 2);
    this.rumbo += falta * k;
    this.cabeceo += (Math.atan(sube) * Math.sign(Math.cos(giro(this.rumbo, this.hacia)) || 1) - this.cabeceo) * k;
  }
  private darVuelta(): void { [this.de, this.a] = [this.a, this.de]; this.t = 1 - this.t; }
  /** Devuelve el empuje, que cambia de signo si la vagoneta cambió de sentido. */
  private paso(m: Mundo, empuje: number, quiere: number | null, h: number): number {
    const altos = this.altos, pide = (): number => Number(altos[this.a] === 2) - Number(altos[this.de] === 2);
    if (this.v < 0.02) {
      const sube = pide();
      if (empuje < 0 || (!empuje && sube > 0)) { this.darVuelta(); empuje = -empuje; }
    }
    // Al final de la vía, si se agregó un riel sigue por ahí.
    if (!unida(this.via, this.celda, this.a) && this.t <= 0.5) this.a = this.elegir(this.salidas(this.de), quiere) ?? this.a;
    const sube = pide(), largo = Math.hypot(this.de === (this.a ^ 1) ? 1 : Math.SQRT1_2, sube);
    let { v } = this;
    this.impulsada = this.impulsor(...this.celda) && (v > 0.3 || empuje > 0);
    if (empuje > 0 && v < EMPUJA) v = Math.min(EMPUJA, v + FUERZA * h);
    if (empuje < 0) v = Math.max(0, v - FRENO * h);
    if (this.impulsada && v < IMPULSA) v = Math.min(IMPULSA, v + IMPULSO * h);
    v -= v * ROCE * h;
    if (sube > 0) v -= GRAVEDAD * h; else if (sube < 0 && v < CUESTA && empuje >= 0) v = Math.min(CUESTA, v + GRAVEDAD * h);
    if (!empuje && !sube && !this.impulsada && v < 0.15) v = 0;
    if (v <= 0) { this.v = 0; if (sube > 0 && empuje <= 0) { this.darVuelta(); return -empuje; } return empuje; }
    this.v = v;
    const sigue = this.libre(m, unida(this.via, this.celda, this.a)), antes = this.t;
    let t = this.t + (v * h) / largo;
    if (!sigue && t > 0.5) { t = Math.max(0.5, Math.min(antes, t)); this.v = 0; }
    this.t = Math.min(1, t);
    if (this.topa()) { this.t = antes; this.v = 0; return empuje; }
    if (t < 1 || !sigue) return empuje;
    this.celda.splice(0, 3, ...sigue);
    this.de = this.a ^ 1;
    this.a = this.elegir(this.salidas(this.de), quiere) ?? this.de ^ 1;
    this.t = Math.min(0.4, ((t - 1) * largo));
    this.tramo++;
    return empuje;
  }
  /** Sin nada que tape el paso. */
  private libre(m: Mundo, c: Vec3 | null): Vec3 | null { return c && !m.solido(c[0], c[1] + 1, c[2]) ? c : null; }
  /** Otra vagoneta adelante. Sólo frena a la que se acerca, así dos encimadas se pueden separar. */
  private topa(): boolean {
    const p = this.pos, r = this.hacia;
    for (const o of this.otras()) {
      if (o === this) continue;
      const q = o.pos, dx = q[0] - p[0], dz = q[2] - p[2];
      if (Math.abs(q[1] - p[1]) < 1 && Math.hypot(dx, dz) < 1.05 && dx * Math.sin(r) - dz * Math.cos(r) > 0.05) return true;
    }
    return false;
  }
  guardar(): GuardadoVagoneta { return { celda: [...this.celda], de: this.de, a: this.a, t: this.t, abordo: this.abordo }; }
}

/** Dónde pararse al bajar: al lado, del lado al que se mira, o ahí mismo si no hay lugar. */
export function anden(m: Mundo, [x, y, z]: Vec3, yaw: number): Vec3 {
  const b0 = Math.floor(y + 0.01);
  for (const d of [0.95, 1.4]) for (let k = 0; k < 16; k++) {
    const a = yaw + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 8, px = x + Math.sin(a) * d, pz = z - Math.cos(a) * d;
    for (const b of [b0, b0 + 1, b0 - 1]) if (m.solido(Math.floor(px), b - 1, Math.floor(pz)) && !choca(m, px, b, pz, 0.3, 1.72)) return [px, b, pz];
  }
  return [x, y + 0.05, z];
}

/**
 * El camino más corto por celdas donde entra un riel, de `desde` a alguna que cumpla `llega`.
 * Al ser el más corto, no pasa al lado de sí mismo: los rieles no se unen donde no deben.
 */
export function trazar(cabe: Via, desde: Vec3, llega: (p: Vec3) => boolean): Vec3[] | null {
  const vino = new Map<string, Vec3 | null>([[desde.join(), null]]), cola: Vec3[] = [desde];
  for (let i = 0; i < cola.length; i++) {
    const p = cola[i]!;
    if (llega(p)) { const l: Vec3[] = []; for (let q: Vec3 | null = p; q; q = vino.get(q.join())!) l.unshift(q); return l; }
    LADOS.forEach((_, k) => { for (const dy of [0, 1, -1]) { const o: Vec3 = [p[0] + LADOS[k]![0], p[1] + dy, p[2] + LADOS[k]![1]]; if (cabe(...o) && !vino.has(o.join())) { vino.set(o.join(), p); cola.push(o); } } });
  }
  return null;
}
