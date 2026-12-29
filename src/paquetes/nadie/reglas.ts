import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { alcanzar, caminoA, parable } from '../pueblo/caminos';
import { alLado, plano } from '../relatos/historia';

/** Cómo termina: se lo cose al mundo, o se cierra la costura y queda del otro lado. */
export type Destino = 'cosido' | 'afuera';
export const DESTINOS: readonly Destino[] = ['cosido', 'afuera'];
/** Por dónde va: nadie lo contó, perseguirlo, el duelo, decidir y dar las puntadas, y terminado. */
export const CORRE = 1, DUELO = 2, DECIDE = 3, HECHO = 4;
export const PREMIO = 90, CONFIA = 4, REGALO = 8;

export interface Guardado {
  paso: number;
  /** El medio del claro donde está el agujero. */
  sitio: Vec3 | null;
  /** Rondas del duelo ya ganadas. */
  ronda: number;
  destino: Destino | null;
  /** Cuál de los nombres le tocó. */
  nombre: number | null;
  premiado: boolean;
  /** El regalo de hoy ya se dio, y cuántos van. */
  hoy: boolean; dias: number;
}
export const nuevo = (): Guardado => ({ paso: 0, sitio: null, ronda: 0, destino: null, nombre: null, premiado: false, hoy: false, dias: 0 });
export function leer(d: unknown, nombres: number): Guardado {
  const x = (d && typeof d === 'object' ? d : {}) as Partial<Guardado>, s = x.sitio, entero = (v: unknown, tope: number) => (Number.isFinite(v) ? Math.min(tope, Math.max(0, Math.floor(v as number))) : 0);
  const sitio = Array.isArray(s) && s.length === 3 && s.every(Number.isFinite) ? ([...s] as Vec3) : null, destino = DESTINOS.includes(x.destino as Destino) ? x.destino! : null;
  let paso = sitio ? entero(x.paso, HECHO) : 0;
  if (paso === HECHO && !destino) paso = DECIDE;
  return { paso, sitio: paso ? sitio : null, ronda: entero(x.ronda, RONDAS.length), destino, nombre: Number.isFinite(x.nombre) ? entero(x.nombre, nombres - 1) : null, premiado: !!x.premiado, hoy: !!x.hoy, dias: entero(x.dias, 1e6) };
}

/* ---- El claro ---- */
/** Un lugar parejo y a cielo abierto, a un rato de caminata de la casa de Retal, y por dónde se escapa hasta ahí. */
export function buscarSitio(m: Mundo, sede: Readonly<Vec3>, vale: (x: number, z: number) => boolean): { sitio: Vec3; ruta: Vec3[] } | null {
  const a = aPie(m, sede);
  if (!a) return null;
  const l = a.lugares.filter((p) => plano(p, sede) >= 26 && plano(p, sede) < 125 && vale(p[0], p[2]) && !m.liquido(...p));
  // Primero lejos y amplio; después, lo que haya.
  for (const [r, lejos] of [[4, 55], [3, 55], [4, 26], [3, 26]] as const) { const p = l.find((q) => plano(q, sede) >= lejos && libre(m, q, r)); if (p) return { sitio: p, ruta: escape(m, sede, p, vale, a)! }; }
  return null;
}
const aPie = (m: Mundo, sede: Readonly<Vec3>) => { const sale = alLado(m, sede); return sale && alcanzar(m, sale, 60_000); };
/** Por dónde se escapa hasta el agujero: no va derecho, da un rodeo. Es siempre el mismo. Null si ya no se llega. */
export function escape(m: Mundo, sede: Readonly<Vec3>, sitio: Readonly<Vec3>, vale: (x: number, z: number) => boolean, a = aPie(m, sede)): Vec3[] | null {
  if (!a?.lugares.some((p) => p[0] === sitio[0] && p[1] === sitio[1] && p[2] === sitio[2])) return null;
  const codo = a.lugares.find((p) => plano(p, sede) >= 45 && plano(p, sitio) >= 55 && plano(p, sitio) <= 85 && vale(p[0], p[2]) && !m.liquido(...p)), sigue = codo && caminoA(m, codo, [...sitio], 40_000);
  return sigue ? [...a.ruta(codo), ...sigue.slice(1)] : a.ruta([...sitio]);
}
/** Si ahí hay `r` celdas parejas para cada lado, sin nada arriba. */
export function libre(m: Mundo, [x, y, z]: Readonly<Vec3>, r: number): boolean {
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (!parable(m, x + a, y, z + b) || m.cima(x + a, z + b) >= y) return false;
  return true;
}

/* ---- La persecución ---- */
/** Metros a los que arranca, a los que se escapa y a los que acelera; cada cuántas celdas deja un hilo cruzado, y cada cuántas hay desde dónde volver a empezar. */
export const ARRANCA = 6, SE_ESCAPA = 19, ENCIMA = 3, ENTRE_HILOS = 9, TRAMO = 26;
/** Lo que se tarda en desenredarse, y a cuánto del piso va el hilo. */
export const ENREDO = 0.8, ALTO_HILO = 0.35;
export interface Cruce { en: number; pos: Vec3; /** Hacia dónde va el camino ahí. */ dx: number; dz: number }
/** Dónde deja hilos cruzados: sólo donde el camino va derecho y parejo, así siempre se pueden saltar. */
export function cruces(l: readonly Vec3[]): Cruce[] {
  const r: Cruce[] = [];
  for (let i = ENTRE_HILOS, ultimo = 0; i < l.length - 6; i++) {
    const a = l[i - 2]!, p = l[i]!, b = l[i + 2]!, dx = b[0] - a[0], dz = b[2] - a[2];
    if (i - ultimo < ENTRE_HILOS || ![i - 2, i - 1, i + 1, i + 2].every((k) => l[k]![1] === p[1]) || Math.abs(dx) + Math.abs(dz) < 4 || (dx && dz)) continue;
    r.push({ en: i, pos: [...p], dx: Math.sign(dx), dz: Math.sign(dz) }); ultimo = i;
  }
  return r;
}
export class Carrera {
  /** Espera a que se le acerquen. */
  espera = true;
  enredo = 0;
  readonly hilos: readonly Cruce[];
  private pasados = new Set<number>();
  private lado = new Map<number, number>();
  constructor(readonly ruta: readonly Vec3[]) { this.hilos = cruces(ruta); }
  /** Si ese hilo ya está puesto y nadie lo pasó. */
  puesto(k: number, va: number): boolean { return va > this.hilos[k]!.en + 1 && !this.pasados.has(k); }
  /** A cuánto va: si lo tienen encima se apura, y si lo pierden de vista afloja un poco. */
  rapidez(d: number): number { return this.espera ? 0 : d < ENCIMA ? 7.6 : 5.6 - Math.min(1, Math.max(0, (d - 7) / 8)) * 1.3; }
  /** `va`: por qué celda del camino anda quien escapa. Dice qué pasó. */
  pasar(dt: number, va: number, suyo: Readonly<Vec3>, u: Readonly<Vec3>): 'arranca' | 'enreda' | 'salta' | 'escapa' | 'llega' | null {
    const d = plano(suyo, u);
    this.enredo = Math.max(0, this.enredo - dt);
    if (va >= this.ruta.length - 1) return d < ARRANCA ? 'llega' : null;
    if (this.espera) { if (d >= ARRANCA) return null; this.espera = false; return 'arranca'; }
    if (d > SE_ESCAPA) { this.espera = true; return 'escapa'; }
    for (const [k, h] of this.hilos.entries()) {
      if (!this.puesto(k, va)) { this.lado.delete(k); continue; }
      const x = u[0] - h.pos[0] - 0.5, z = u[2] - h.pos[2] - 0.5, sobre = x * h.dx + z * h.dz, costado = Math.abs(x * h.dz) + Math.abs(z * h.dx), era = this.lado.get(k);
      if (costado > 1.7 || Math.abs(sobre) > 3) { this.lado.delete(k); continue; }
      this.lado.set(k, sobre);
      if (era === undefined || era > 0 || sobre <= 0) continue;
      this.pasados.add(k);
      if (u[1] - h.pos[1] >= ALTO_HILO) return 'salta';
      this.enredo = ENREDO; return 'enreda';
    }
    return null;
  }
  /** Desde qué celda vuelve a empezar si se escapó. */
  vuelve(va: number): number { this.pasados.clear(); this.lado.clear(); return Math.min(this.ruta.length - 2, Math.floor(va / TRAMO) * TRAMO); }
}

/* ---- El duelo ---- */
/** Cuántas veces hay que devolver la aguja en cada ronda. */
export const RONDAS = [2, 3, 4] as const;
/** Metros desde los que se la puede devolver, y a los que hay que estar para que la tire. */
export const DEVUELVE = 4.4, CERCA = 4, LEJOS = 15;
const APUNTA = 1.1, REPONE = 2, FRENA = 0.55;
/** La aguja va y viene: se la devuelve pegándole, cada vez más rápido, y en cada ronda aprende una maña. */
export class Volea {
  fase: 'apunta' | 'viene' | 'vuelve' = 'apunta';
  /** Las que ya se devolvieron en esta ronda. */
  van = 0;
  t = APUNTA;
  pos: Vec3 = [0, 0, 0];
  vel: Vec3 = [0, 0, 1];
  private quieta = 0;
  private freno = false;
  constructor(readonly ronda: number) {}
  get pide(): number { return RONDAS[this.ronda]!; }
  get rapidez(): number { return 7.5 + this.ronda * 0.8 + this.van * 1.1; }
  private ir(a: Readonly<Vec3>, v: number, dt: number, curva: number): number {
    const dx = a[0] - this.pos[0], dy = a[1] - this.pos[1], dz = a[2] - this.pos[2], d = Math.hypot(dx, dy, dz) || 1e-6, k = Math.min(1, (v * dt) / d), g = curva * Math.min(1, Math.max(0, (d - 2.5) / 5)), c = Math.cos(g), s = Math.sin(g), x = dx * c - dz * s, z = dx * s + dz * c;
    this.vel = [(x / d) * v, (dy / d) * v, (z / d) * v];
    this.pos = [this.pos[0] + x * k, this.pos[1] + dy * k, this.pos[2] + z * k];
    return d - v * dt;
  }
  /** `suyo` y `u`: el pecho de cada uno. */
  pasar(dt: number, suyo: Readonly<Vec3>, u: Readonly<Vec3>): 'tira' | 'cose' | 'resta' | 'corta' | null {
    const d = plano(suyo, u);
    if (this.fase === 'apunta') {
      this.pos = [...suyo];
      if (d < CERCA || d > LEJOS) { this.t = Math.max(this.t, 0.5); return null; }
      if ((this.t -= dt) > 0) return null;
      this.fase = 'viene'; this.freno = this.ronda >= 1; return 'tira';
    }
    if (this.fase === 'viene') {
      if (this.quieta > 0) { this.quieta -= dt; return null; }
      // Desde la segunda ronda, en una de cada dos se para en el aire. En la tercera, además, viene doblando.
      const falta = Math.hypot(this.pos[0] - u[0], this.pos[1] - u[1], this.pos[2] - u[2]);
      if (this.freno && this.van % 2 && falta < d * 0.62 && falta > DEVUELVE - 0.6) { this.freno = false; this.quieta = FRENA; return null; }
      if (this.ir(u, this.rapidez, dt, this.ronda === 2 ? (this.van % 2 ? -0.7 : 0.7) : 0) > 0.55) return null;
      this.van = 0; this.fase = 'apunta'; this.t = REPONE; return 'cose';
    }
    if (this.ir(suyo, this.rapidez * 1.4, dt, 0) > 0.5) return null;
    if (this.van >= this.pide) return 'corta';
    this.fase = 'viene'; this.freno = this.ronda >= 1; this.quieta = 0; return 'resta';
  }
  /** Un golpe a la aguja. Si venía, vuelve. */
  pegar(): boolean { if (this.fase !== 'viene') return false; this.fase = 'vuelve'; this.quieta = 0; this.van++; return true; }
}

/* ---- Las puntadas ---- */
export const PUNTADAS = 12, PISA = 0.95;
/** De un lado y del otro del agujero, como quien cose un botín. */
export const puntadasDe = (c: Readonly<Vec3>): Vec3[] => Array.from({ length: PUNTADAS }, (_, i) => [c[0] + 0.5 + (i % 2 ? 1.8 : -1.8), c[1], c[2] + 0.5 - 2.75 + i * 0.5]);

/** Lo que comparte con otros paquetes, en `juego.datos.nadie`. */
export interface NadieVivo {
  readonly destino: Destino | null;
  /** Se lo está buscando, o ya se está frente a frente. */
  readonly enCurso: boolean;
  /** Cómo se llama ahora, si ya tiene nombre. */
  readonly nombre: string | null;
  readonly sitio: Readonly<Vec3> | null;
}
export const nadieDe = (j: Juego): NadieVivo | undefined => j.datos.nadie as NadieVivo | undefined;
