import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import type { Cual } from '../cosido/dominios';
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
/** Los del otro lado aguantan un poco más cuantas más se hayan ganado, con tope. */
export const vidaDe = (rival: boolean, ganadas: number): number => 6 + (rival ? 1 + Math.min(4, Math.floor(ganadas / 2)) : 0);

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
  ataca: Cual | null;
  sitio: Sitio | null;
  /** Quién ganó la última vez en cada rivalidad. */
  ganan: Partial<Record<string, Cual>>;
  /** Las que ganó quien juega. */
  ganadas: number;
  /** Los dominios que ya regalaron su estandarte. */
  premios: Cual[];
  /** No se quiere saber de batallas. */
  paz: boolean;
  /** Hoy ya hubo una. */
  hoy: boolean;
}
export const nuevo = (): Guardado => ({ calma: 0, faltan: null, cual: '', ataca: null, sitio: null, ganan: {}, ganadas: 0, premios: [], paz: false, hoy: false });
export const parejaCon = (id: string) => RIVALIDADES.find((p) => p.id === id);
export function leer(d: unknown): Guardado {
  const n = nuevo(), x = (d && typeof d === 'object' ? d : {}) as Partial<Guardado>, num = (v: unknown, s: number) => (typeof v === 'number' && Number.isFinite(v) ? v : s), p = parejaCon(x.cual ?? '');
  const s = x.sitio, sano = !!s && [s.centro, s.hacia].every((l, i) => Array.isArray(l) && l.length === 3 - i && l.every(Number.isFinite)), viene = typeof x.faltan === 'number' && !!p && sano && (x.ataca === p.a || x.ataca === p.b);
  for (const q of RIVALIDADES) { const w = x.ganan?.[q.id]; if (w === q.a || w === q.b) n.ganan[q.id] = w; }
  return { ...n, calma: num(x.calma, 0), ganadas: num(x.ganadas, 0), cual: p?.id ?? '', paz: !!x.paz, hoy: !!x.hoy, premios: Array.isArray(x.premios) ? x.premios.filter((q) => RIVALIDADES.some((y) => y.a === q || y.b === q)) : [], ...(viene ? { faltan: x.faltan!, ataca: x.ataca!, sitio: s! } : {}) };
}
/** Quien defiende es el que ganó la última: el otro va a buscar el desquite a su orilla. */
export const quienes = (g: Guardado, id: string): [ataca: Cual, defiende: Cual] => { const p = parejaCon(id)!, d = g.ganan[id] ?? p.b; return [d === p.a ? p.b : p.a, d]; };
export const defiende = (g: Guardado): Cual | null => { const p = parejaCon(g.cual); return p && g.ataca ? (g.ataca === p.a ? p.b : p.a) : null; };
/** La que sigue, en ronda, entre las que se pueden pelear. */
export const proxima = (g: Guardado, puede: readonly string[]): string | null => { const l = RIVALIDADES.map((p) => p.id), i = l.indexOf(g.cual); return l.map((_, k) => l[(i + 1 + k) % l.length]!).find((id) => puede.includes(id)) ?? null; };

export type Aviso = 'toca' | 'faltan' | 'hoy' | 'sola' | 'tregua' | null;
/** Una mañana más. `puede`: las rivalidades sin tregua de las que ya se conoce a alguien. `toca` quiere decir que hay que buscar campo y anunciar. */
export function amanecer(g: Guardado, puede: readonly string[]): Aviso {
  g.hoy = false;
  if (g.paz) { olvidar(g); return null; }
  if (g.faltan === null) return ++g.calma >= CADA && puede.length ? 'toca' : null;
  if (!puede.includes(g.cual)) { olvidar(g); return 'tregua'; }
  if (g.faltan <= 0) return 'sola';
  return --g.faltan ? 'faltan' : 'hoy';
}
export function anunciar(g: Guardado, id: string, sitio: Sitio, dias = AVISA): void { g.cual = id; g.ataca = quienes(g, id)[0]; g.sitio = sitio; g.faltan = dias; g.calma = 0; }
/** Ya no hay ninguna anunciada. */
export function olvidar(g: Guardado): void { g.faltan = null; g.ataca = null; g.sitio = null; g.calma = 0; }
export function terminar(g: Guardado, gana: Cual | null): void { if (gana) g.ganan[g.cual] = gana; olvidar(g); g.hoy = true; }

/** Lo que comparte con otros paquetes, en `juego.datos.fronteras`. */
export interface FronterasVivas { /** Se está peleando: no es momento para patrullas. */ readonly pelea: boolean }
export const fronterasDe = (j: Juego): FronterasVivas | undefined => j.datos.fronteras as FronterasVivas | undefined;
