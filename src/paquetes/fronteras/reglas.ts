import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import { type Reino, DOMINIOS } from '../cosido/dominios';
import { RIVALIDADES } from '../senores/reglas';

/** Días de calma entre una batalla y otra, y con cuántos se avisa. */
export const CADA = 3, AVISA = 2;
/** Parte del día en la que esperan en el campo. */
export const DESDE = 0.02, HASTA = 0.42;
/** Gente de cada lado (uno más enfrente, porque quien juega también cuenta), puntos para ganar y segundos que dura como mucho. */
export const GENTE = 6, META = 100, DURA = 240;
/** Metros a los que se toma un pendón, cuánto se mueve por segundo con uno de diferencia, y puntos por segundo que da cada uno. */
export const RADIO = 3.4, TOMA = 0.16, RINDE = 0.6;
/** Quien juega pesa por dos al tomar un pendón. */
export const PESA = 2;
/** Lo que paga cada final, y lo que mueve la confianza. */
export const PAGA = { gana: 45, pierde: 15 } as const, VALE = { gana: 14, pierde: 5, paz: 4 } as const;
export type Bando = 0 | 1;

/** Las batallas de la guerra: en campo abierto, por un puesto y a las puertas de una capital. */
export type Tipo = 'campo' | 'puesto' | 'capital';
export interface Guerra { tipo: Tipo; /** La comarca por la que se pelea. */ zona: string; defiende: Reino }
/** Segundos que dura como mucho cada una. Al terminarse el tiempo, un puesto y una capital quedan de quien los tenía. */
export const TIEMPO = { campo: 210, puesto: 150, capital: 210 } as const;
/** Lo que paga cada una, y la confianza que da y saca. */
export const BOTIN = { campo: { gana: 50, pierde: 15, vale: 14 }, puesto: { gana: 55, pierde: 15, vale: 14 }, capital: { gana: 90, pierde: 25, vale: 20 } } as const, MOLESTA = 6;
/** Campo abierto: las veces que un lado se puede levantar. Quien trae más gente a la guerra tiene más. */
export const RESERVAS = 24;
export const reservas = (fuerza: number): number => RESERVAS + Math.round((Math.max(0.2, Math.min(0.8, fuerza)) - 0.5) * 14);
/** El puesto: lo que avanza por segundo quien lo tiene, hasta 100, y lo que frena cada parapeto en pie. */
export const PUESTO = { avanza: 2.6, parapetos: 3, frena: 0.2, vida: 14, arregla: 10 } as const;
/** La capital: metros por segundo del ariete con uno empujando y como mucho, golpes a la puerta, segundos entre uno y otro, y lo que avanza la toma. */
export const ARIETE = { paso: 0.1, tope: 0.34, vuelve: 0.12, radio: 4, golpes: 7, cada: 2.4, avanza: 3.6 } as const;
/** Quien ataca pesa un poco más al tomar: si no, con la misma gente nadie avanza nunca. */
export const EMPUJE = 1.2;
/** Lo que se mueve el ariete con esa gente alrededor. */
export const rueda = ([a, b]: readonly [number, number]): number => { const n = a * EMPUJE - b; return n > 0 ? Math.min(ARIETE.tope, ARIETE.paso * (1 + n)) : a === 0 && b > 0 ? -ARIETE.vuelve : 0; };

/** Lo que se le puede pedir a la gente de tu lado. */
export type Orden = 'avanzar' | 'conmigo' | 'aguantar';
export const ORDENES: readonly { id: Orden; nombre: string; dice: string }[] = [
  { id: 'avanzar', nombre: 'Avanzar', dice: '¡Adelante! Cada quien va a lo que hace falta.' },
  { id: 'conmigo', nombre: 'Conmigo', dice: '¡Conmigo! Tu gente te sigue.' },
  { id: 'aguantar', nombre: 'Aguantar acá', dice: '¡Acá nos quedamos! Tu gente cuida este lugar.' },
];
export const siguienteOrden = (o: Orden): Orden => ORDENES[(ORDENES.findIndex((x) => x.id === o) + 1) % ORDENES.length]!.id;

/** Un pendón: `k` va de −1, todo de quien ataca, a 1, todo de quien defiende. */
export interface Toma { k: number; de: Bando | null }
/** Pasa un rato con esa gente alrededor. Devuelve true si cambió de manos. */
export function tomar(p: Toma, [a, b]: readonly [number, number], dt: number): boolean {
  const antes = p.de, falta = Math.sign(b - a) * Math.min(3, Math.abs(b - a));
  // Sin nadie cerca, vuelve de a poco a como estaba.
  if (a + b === 0) { const va = p.de === null ? 0 : p.de ? 1 : -1; p.k += Math.sign(va - p.k) * Math.min(Math.abs(va - p.k), TOMA * dt); return false; }
  p.k = Math.max(-1, Math.min(1, p.k + falta * TOMA * dt));
  if (p.k >= 1) p.de = 1; else if (p.k <= -1) p.de = 0; else if (p.de === 1 ? p.k <= 0 : p.de === 0 && p.k >= 0) p.de = null;
  return p.de !== antes;
}
/** Quién ganó, `empate`, o null si todavía se pelea. */
export const finalDe = ([a, b]: readonly [number, number], t: number): Bando | 'empate' | null => {
  if (a < META && b < META && t < DURA) return null;
  return Math.abs(a - b) < 0.5 ? 'empate' : a > b ? 0 : 1;
};
/** Lo que aguantan de más quienes van a la guerra, para que una comarca cueste. */
export const AGUANTE = 3;
/** Los del otro lado aguantan un poco más cuantas más se hayan ganado, con tope. */
export const vidaDe = (rival: boolean, ganadas: number, guerra = false): number => 6 + (rival ? 1 + (guerra ? AGUANTE : 0) + Math.min(4, Math.floor(ganadas / 2)) : 0);

/** Segundos que alguien se queda sentado: menos si su lado va perdiendo, más si va ganando. Así una ventaja no se vuelve paliza. */
export const descanso = (propios: number, otros: number): number => 9 + Math.max(-5, Math.min(5, (propios - otros) / 6));

/** Dónde se pelea: el medio, y hacia dónde queda la casa de quien defiende. */
export interface Sitio { centro: Vec3; hacia: [number, number] }
export interface Guardado {
  calma: number;
  /** Mañanas que faltan; null si no hay ninguna anunciada. */
  faltan: number | null;
  /** La rivalidad de la que viene, o la última. */
  cual: string;
  ataca: Reino | null;
  sitio: Sitio | null;
  /** Si es por una comarca del tablero, cuál. Null si es una de frontera. */
  guerra: Guerra | null;
  /** La última fue de la guerra: ahora le toca a una frontera. */
  seguida: boolean;
  /** Quién ganó la última vez en cada rivalidad. */
  ganan: Partial<Record<string, Reino>>;
  /** Las que ganó quien juega. */
  ganadas: number;
  /** Los dominios que ya regalaron su estandarte. */
  premios: Reino[];
  /** No se quiere saber de batallas. */
  paz: boolean;
  /** Hoy ya hubo una. */
  hoy: boolean;
}
export const nuevo = (): Guardado => ({ calma: 0, faltan: null, cual: '', ataca: null, sitio: null, guerra: null, seguida: false, ganan: {}, ganadas: 0, premios: [], paz: false, hoy: false });
export const parejaCon = (id: string) => RIVALIDADES.find((p) => p.id === id);
export function leer(d: unknown): Guardado {
  const n = nuevo(), x = (d && typeof d === 'object' ? d : {}) as Partial<Guardado>, num = (v: unknown, s: number) => (typeof v === 'number' && Number.isFinite(v) ? v : s), p = parejaCon(x.cual ?? '');
  const s = x.sitio, sano = !!s && [s.centro, s.hacia].every((l, i) => Array.isArray(l) && l.length === 3 - i && l.every(Number.isFinite)), conocido = (q: unknown): q is Reino => q === 'propio' || DOMINIOS.some((y) => y.id === q && q !== 'costura'), w = x.guerra, guerra = w && typeof w === 'object' && w.tipo in TIEMPO && typeof w.zona === 'string' && conocido(w.defiende) && conocido(x.ataca) && w.defiende !== x.ataca ? { tipo: w.tipo, zona: w.zona, defiende: w.defiende } : null, viene = typeof x.faltan === 'number' && sano && (guerra ? true : !x.guerra && !!p && (x.ataca === p.a || x.ataca === p.b));
  for (const q of RIVALIDADES) { const w = x.ganan?.[q.id]; if (w === q.a || w === q.b) n.ganan[q.id] = w; }
  return { ...n, calma: num(x.calma, 0), ganadas: num(x.ganadas, 0), cual: p?.id ?? '', paz: !!x.paz, hoy: !!x.hoy, seguida: !!x.seguida, premios: Array.isArray(x.premios) ? x.premios.filter((q) => RIVALIDADES.some((y) => y.a === q || y.b === q)) : [], ...(viene ? { faltan: x.faltan!, ataca: x.ataca!, sitio: s!, guerra } : {}) };
}
/** Quien defiende es el que ganó la última: el otro va a buscar el desquite a su orilla. */
export const quienes = (g: Guardado, id: string): [ataca: Reino, defiende: Reino] => { const p = parejaCon(id)!, d = g.ganan[id] ?? p.b; return [d === p.a ? p.b : p.a, d]; };
export const defiende = (g: Guardado): Reino | null => { if (g.guerra) return g.guerra.defiende; const p = parejaCon(g.cual); return p && g.ataca ? (g.ataca === p.a ? p.b : p.a) : null; };
/** La que sigue, en ronda, entre las que se pueden pelear. */
export const proxima = (g: Guardado, puede: readonly string[]): string | null => { const l = RIVALIDADES.map((p) => p.id), i = l.indexOf(g.cual); return l.map((_, k) => l[(i + 1 + k) % l.length]!).find((id) => puede.includes(id)) ?? null; };

export type Aviso = 'toca' | 'faltan' | 'hoy' | 'sola' | 'tregua' | null;
/** Una mañana más. `guerra`: si hay una comarca por la que pelear, y si la anunciada sigue en pie. `puede`: las rivalidades sin tregua de las que ya se conoce a alguien. `toca` quiere decir que hay que buscar campo y anunciar. */
export function amanecer(g: Guardado, puede: readonly string[], guerra = { hay: false, sigue: false }): Aviso {
  g.hoy = false;
  // Mientras quien juega sale a conquistar, los demás también hacen planes.
  if (g.ataca === 'propio') g.calma++;
  if (g.paz) { olvidar(g); return null; }
  if (g.faltan === null) return ++g.calma >= CADA && (puede.length || guerra.hay) ? 'toca' : null;
  if (g.guerra ? !guerra.sigue : !puede.includes(g.cual)) { olvidar(g); return 'tregua'; }
  if (g.faltan <= 0) return 'sola';
  return --g.faltan ? 'faltan' : 'hoy';
}
export function anunciar(g: Guardado, id: string, sitio: Sitio, dias = AVISA): void { g.guerra = null; g.seguida = false; g.cual = id; g.ataca = quienes(g, id)[0]; g.sitio = sitio; g.faltan = dias; g.calma = 0; }
/** Una por una comarca. La ronda de las fronteras sigue donde estaba. */
export function anunciarGuerra(g: Guardado, ataca: Reino, guerra: Guerra, sitio: Sitio, dias = AVISA): void { g.guerra = guerra; g.seguida = true; g.ataca = ataca; g.sitio = sitio; g.faltan = dias; if (ataca !== 'propio') g.calma = 0; }
/** Ya no hay ninguna anunciada. */
export function olvidar(g: Guardado): void { if (g.ataca !== 'propio') g.calma = 0; g.faltan = null; g.ataca = null; g.sitio = null; g.guerra = null; }
export function terminar(g: Guardado, gana: Reino | null): void { if (gana && !g.guerra) g.ganan[g.cual] = gana; olvidar(g); g.hoy = true; }

/** Lo que comparte con otros paquetes, en `juego.datos.fronteras`. */
export interface FronterasVivas { /** Se está peleando: no es momento para patrullas. */ readonly pelea: boolean; /** Dónde está armado el campo, si se ve. */ readonly campo: Readonly<Vec3> | null; /** Elegir por dónde sale a pelear un reino. */ salir(d: Reino, nombre: string, volver: () => void): void }
export const fronterasDe = (j: Juego): FronterasVivas | undefined => j.datos.fronteras as FronterasVivas | undefined;
