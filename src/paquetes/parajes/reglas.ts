import { crearAzar } from '../../motor/azar';

/* Las reglas de lo que se hace en cada lugar, sin nada de dibujo. */
const vuelta = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const TAU = Math.PI * 2;

/** La rueda del molino: gira con quien camina alrededor empujándola. */
export class Rueda {
  static readonly VUELTAS = 3;
  /** Cuánto giró, en radianes, y lo rápido que va ahora. */
  giro = 0;
  vel = 0;
  private antes: number | null = null;
  get parte(): number { return Math.min(1, Math.abs(this.giro) / (Rueda.VUELTAS * TAU)); }
  get lista(): boolean { return this.parte >= 1; }
  /** `rumbo`: en qué ángulo está quien empuja, o null si no la alcanza. */
  pasar(dt: number, rumbo: number | null): void {
    const d = rumbo !== null && this.antes !== null ? vuelta(rumbo - this.antes) : 0;
    this.antes = rumbo;
    // Un salto grande no es empujar.
    if (Math.abs(d) < 0.6) this.giro += d;
    this.vel += ((dt ? Math.min(3, Math.abs(d) / dt) : 0) - this.vel) * Math.min(1, dt * 2);
  }
}

/** La antena: gira sola hasta que se la frena, y hay que frenarla donde se oye bien. Tres señales, cada una más rápida. */
export class Antena {
  static readonly SENALES = 3;
  angulo = 0;
  gira = false;
  van = 0;
  private metas: number[];
  constructor(semilla: number) { const a = crearAzar(semilla); let q = 0; this.metas = Array.from({ length: Antena.SENALES }, () => (q += 1.6 + a() * 2.6)); }
  get lista(): boolean { return this.van >= Antena.SENALES; }
  /** De 0 a 1: qué tan clara se oye. */
  get senal(): number { return this.lista ? 1 : Math.max(0, 1 - Math.abs(vuelta(this.angulo - this.metas[this.van]!)) / 1.1); }
  actualizar(dt: number): void { if (this.gira && !this.lista) this.angulo += dt * (0.75 + this.van * 0.25); }
  /** La hace girar o la frena. Devuelve true si quedó justo. */
  tocar(): boolean {
    if (this.lista) return false;
    this.gira = !this.gira;
    if (this.gira || this.senal < 0.72) return false;
    this.van++;
    return true;
  }
}

/** Buscar con la varilla: tiembla más seguido cuanto más cerca. */
export const TIEMBLA = 15;
export const cadaCuanto = (metros: number): number => (metros > TIEMBLA ? Infinity : 0.13 + (metros / TIEMBLA) ** 1.2 * 1.5);

/** Las tres cabezas de piedra: al girar una, gira también la que sigue. Todas tienen que mirar al medio (0). */
export class Cabezas {
  readonly giros = [0, 0, 0];
  constructor(semilla: number) {
    const a = crearAzar(semilla);
    // Se desarma girándolas, así siempre se puede armar.
    do for (let i = 0; i < 4; i++) this.girar(Math.floor(a() * 3)); while (this.listas);
  }
  get listas(): boolean { return this.giros.every((g) => g === 0); }
  girar(i: number): void { for (const k of [i, (i + 1) % 3]) this.giros[k] = (this.giros[k]! + 1) % 4; }
}

/** Los cuatro faroles del carruaje: el viento los apaga, y tienen que quedar todos prendidos a la vez. */
export class Faroles {
  static readonly DURA = 8.5;
  readonly quedan = [0, 0, 0, 0];
  listos = false;
  prender(i: number): boolean { this.quedan[i] = Faroles.DURA; if (this.quedan.every((q) => q > 0)) this.listos = true; return this.listos; }
  /** Devuelve los que se acaban de apagar. */
  pasar(dt: number): number[] { if (this.listos) return []; return this.quedan.flatMap((q, i) => { this.quedan[i] = Math.max(0, q - dt); return q > 0 && q <= dt ? [i] : []; }); }
}

/** Unir los puntos: se pasa por todos, en orden. */
export class Puntos {
  van = 0;
  constructor(readonly total: number) {}
  get listo(): boolean { return this.van >= this.total; }
  pisar(i: number): boolean { if (i !== this.van) return false; this.van++; return true; }
}

/** La ronda de hongos: hay que caer sobre el que se enciende, antes de que se apague. */
export class Ronda {
  static readonly HONGOS = 8;
  static readonly PASOS = 8;
  van = 0;
  /** Segundos que le quedan al encendido. Mientras no se pisa el primero, espera. */
  queda = Infinity;
  encendido: number;
  /** En el que rebotó recién: volver a caer ahí no cuenta. */
  private recien = -1;
  private azar: () => number;
  constructor(semilla: number) { this.azar = crearAzar(semilla); this.encendido = Math.floor(this.azar() * Ronda.HONGOS); }
  get lista(): boolean { return this.van >= Ronda.PASOS; }
  /** Cayó en ese. 'mal' si no era: se empieza de nuevo. */
  caer(i: number): 'bien' | 'mal' | 'nada' {
    if (this.lista || i === this.recien) return 'nada';
    if (i !== this.encendido) { if (!this.van) return 'nada'; this.cortar(); return 'mal'; }
    this.van++;
    this.recien = i;
    this.queda = 5.5 - this.van * 0.2;
    // El que sigue nunca queda enfrente: se llega de un salto.
    this.encendido = (i + (this.azar() < 0.5 ? 1 : Ronda.HONGOS - 1) * (this.azar() < 0.35 ? 2 : 1)) % Ronda.HONGOS;
    return 'bien';
  }
  /** Devuelve true si se acabó el tiempo. */
  pasar(dt: number): boolean { if (this.lista || (this.queda -= dt) > 0) return false; this.cortar(); return true; }
  private cortar(): void { this.van = 0; this.queda = Infinity; this.recien = -1; }
}

/** Los cristales: hay que tocarlos del sonido más grave al más agudo. */
export const NOTAS = [262, 330, 392, 494, 587] as const;
export class Cristales {
  /** Qué nota tiene cada uno. */
  readonly nota: number[];
  readonly prendidos = new Set<number>();
  constructor(semilla: number) {
    const a = crearAzar(semilla), l = NOTAS.map((_, i) => i);
    do for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(a() * (i + 1)); [l[i], l[k]] = [l[k]!, l[i]!]; } while (l.every((n, i) => n === i));
    this.nota = l;
  }
  get listos(): boolean { return this.prendidos.size === NOTAS.length; }
  /** 'suena': no era, pero tampoco había nada que perder. */
  tocar(i: number): 'bien' | 'mal' | 'suena' {
    if (this.listos || this.prendidos.has(i)) return 'suena';
    if (this.nota[i] === this.prendidos.size) { this.prendidos.add(i); return 'bien'; }
    if (!this.prendidos.size) return 'suena';
    this.prendidos.clear();
    return 'mal';
  }
}

/** Servir té: se inclina la tetera y se la endereza a tiempo. Tres tazas, cada una se llena más rápido. */
export class Te {
  static readonly DESDE = 0.7;
  static readonly HASTA = 0.93;
  readonly tazas = [0, 0, 0];
  van = 0;
  sirve = false;
  get listo(): boolean { return this.van >= 3; }
  /** Devuelve true si rebalsó. */
  pasar(dt: number): boolean {
    if (!this.sirve) return false;
    this.tazas[this.van]! += dt * (0.3 + this.van * 0.13);
    if (this.tazas[this.van]! < 1.04) return false;
    this.tazas[this.van] = 0; this.sirve = false;
    return true;
  }
  tocar(): 'sirve' | 'bien' | 'poco' | 'mucho' | 'nada' {
    if (this.listo) return 'nada';
    if (!this.sirve) { this.sirve = true; return 'sirve'; }
    this.sirve = false;
    const n = this.tazas[this.van]!;
    // Si falta, se sigue sirviendo sobre lo que hay.
    if (n < Te.DESDE) return 'poco';
    if (n > Te.HASTA) { this.tazas[this.van] = 0; return 'mucho'; }
    this.van++;
    return 'bien';
  }
}

/** La forja: el fuelle calienta, el martillo enfría, y sólo sirven los golpes dados con el hierro naranja. */
export class Forja {
  static readonly GOLPES = 6;
  static readonly FRIO = 0.45;
  static readonly PASADO = 0.85;
  calor = 0;
  golpes = 0;
  get lista(): boolean { return this.golpes >= Forja.GOLPES; }
  get punto(): 'frio' | 'justo' | 'pasado' { return this.calor < Forja.FRIO ? 'frio' : this.calor > Forja.PASADO ? 'pasado' : 'justo'; }
  pasar(dt: number): void { this.calor = Math.max(0, this.calor - dt * 0.055); }
  soplar(): void { this.calor = Math.min(1, this.calor + 0.19); }
  martillar(): 'frio' | 'justo' | 'pasado' {
    const p = this.punto;
    if (this.lista) return p;
    if (p === 'justo') this.golpes++;
    // Al blanco se aplasta: se pierde un golpe.
    if (p === 'pasado') this.golpes = Math.max(0, this.golpes - 1);
    this.calor = Math.max(0, this.calor - 0.09);
    return p;
  }
}

/** Dónde quedó enterrado lo de la botella: tantos pasos para un lado y tantos para el otro. */
export function pista(semilla: number, vale: (dx: number, dz: number) => boolean): { dx: number; dz: number; texto: string } | null {
  const a = crearAzar(semilla), pasos = (n: number) => `${n} pasos`;
  for (let i = 0; i < 80; i++) {
    const dx = (7 + Math.floor(a() * 13)) * (a() < 0.5 ? -1 : 1), dz = (7 + Math.floor(a() * 13)) * (a() < 0.5 ? -1 : 1);
    if (vale(dx, dz)) return { dx, dz, texto: `${pasos(Math.abs(dz))} al ${dz < 0 ? 'norte' : 'sur'} y ${pasos(Math.abs(dx))} al ${dx < 0 ? 'oeste' : 'este'}` };
  }
  return null;
}

/* ---- Lo guardado ---- */
export const QUE = ['corona', 'voltaje', 'canon', 'selva', 'noche', 'escarcha', 'palmares', 'tinta', 'umbria', 'prisma', 'cerezo', 'brasa'] as const;
export type Que = (typeof QUE)[number];
export interface Guardado { sitios: Partial<Record<Que, [number, number, number]>>; /** Los que ya se resolvieron, los de hoy, y los días que pasaron. */ hechos: Que[]; hoy: Que[]; dia: number; /** Lo que se contestó en la botella. */ carta: number | null }
export const nuevo = (): Guardado => ({ sitios: {}, hechos: [], hoy: [], dia: 0, carta: null });
export function leer(d: unknown): Guardado {
  const g = (d ?? {}) as Partial<Guardado>, de = (l: unknown): Que[] => (Array.isArray(l) ? QUE.filter((q) => l.includes(q)) : []), n = nuevo();
  for (const q of QUE) { const p = g.sitios?.[q]; if (Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)) n.sitios[q] = [...p]; }
  return { ...n, hechos: de(g.hechos), hoy: de(g.hoy), dia: Number.isFinite(g.dia) ? Math.max(0, Math.floor(g.dia!)) : 0, carta: Number.isInteger(g.carta) ? g.carta! : null };
}
/** Lo que deja la primera vez, cada día después, y conocer los doce. */
export const PAGA = 8, DIARIA = 2, TODOS = 30;
