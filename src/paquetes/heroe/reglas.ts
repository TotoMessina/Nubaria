import type { Juego } from '../../motor/juego';
import type { Rol } from '../poderes/reglas';

/** Lo que piensa la gente de quien lleva el traje. Es aparte de la fama: es de otra persona, hasta que se sepa. */
export const NIVELES = [
  { desde: 0, nombre: 'Alguien con disfraz', junta: 0 },
  { desde: 8, nombre: 'La novedad del barrio', junta: 40 },
  { desde: 24, nombre: 'Máscara conocida', junta: 80 },
  { desde: 60, nombre: 'Orgullo de la ciudad', junta: 160 },
  { desde: 130, nombre: 'Leyenda con antifaz', junta: 320 },
] as const;
/** Renombre por auxilio: el misterio también suma. */
export const RINDE = { secreta: 3, publica: 2 } as const;
/** Auxilios por día, segundos patrullando hasta el primero, y entre uno y otro. */
export const POR_DIA = 6, PRIMERO = 18, ENTRE = [100, 170] as const;
/** Lo que suma cada persona que mira, cuántas cuentan como mucho, y lo que se olvida por día. */
export const VEN = 12, MIRAN = 3, OLVIDAN = 8, CUBRE = 6, AMIGOS = 3;
export const SE_SUPO = 100;
/** Corazones para contarle el secreto a alguien. */
export const CONFIANZA = 4;

export type Clase = 'monstruos' | 'ladron' | 'techo' | 'incendio';
export interface Guardado {
  renombre: number;
  /** El nivel más alto que se festejó. */
  mejor: number;
  publica: boolean;
  sospecha: number;
  /** A quiénes se les contó. */
  saben: string[];
  hechos: Record<Clase, number>;
  hoy: number;
}
const sinHechos = (): Record<Clase, number> => ({ monstruos: 0, ladron: 0, techo: 0, incendio: 0 });
export const nuevo = (): Guardado => ({ renombre: 0, mejor: 0, publica: false, sospecha: 0, saben: [], hechos: sinHechos(), hoy: 0 });
const numero = (x: unknown, max = Infinity): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(max, x)) : 0);
export function leer(x: unknown): Guardado {
  const d = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof Guardado, unknown>>, h = (d.hechos && typeof d.hechos === 'object' ? d.hechos : {}) as Record<string, unknown>, g = nuevo();
  g.renombre = numero(d.renombre); g.mejor = Math.floor(numero(d.mejor, NIVELES.length - 1)); g.publica = d.publica === true;
  g.sospecha = g.publica ? 0 : numero(d.sospecha, SE_SUPO - 1);
  g.saben = Array.isArray(d.saben) ? d.saben.filter((s): s is string => typeof s === 'string') : [];
  for (const k of Object.keys(g.hechos) as Clase[]) g.hechos[k] = numero(h[k]);
  g.hoy = numero(d.hoy, POR_DIA);
  return g;
}
export const nivelDe = (g: Guardado): number => NIVELES.reduce((n, x, i) => (g.renombre >= x.desde ? i : n), 0);

/** Anota un auxilio hecho con el traje. Devuelve lo que junta la gente si subió de nivel, o 0. */
export function ayudar(g: Guardado, clase: Clase): number {
  g.hechos[clase]++;
  return crecer(g, g.publica ? RINDE.publica : RINDE.secreta);
}
/** Suma renombre. Devuelve la colecta si subió de nivel, o 0. */
export function crecer(g: Guardado, suma: number): number {
  g.renombre += suma;
  const n = nivelDe(g);
  if (n <= g.mejor) return 0;
  g.mejor = n;
  return NIVELES[n]!.junta;
}
/** Lo vieron cambiarse. Devuelve true si con eso se terminó el secreto. */
export function sospechar(g: Guardado, testigos: number): boolean {
  if (g.publica || testigos <= 0) return false;
  g.sospecha += VEN * Math.min(MIRAN, testigos);
  if (g.sospecha < SE_SUPO) return false;
  contar(g);
  return true;
}
export function contar(g: Guardado): void { g.publica = true; g.sospecha = 0; }
/** Quien lo sabe inventa excusas: con amigos, se olvida más rápido. */
export function amanecer(g: Guardado): void { g.hoy = 0; g.sospecha = Math.max(0, g.sospecha - OLVIDAN - CUBRE * Math.min(AMIGOS, g.saben.length)); }
/** De 1 a 3: cuántos monstruos o fuegos, y lo rápido que corre un ladrón. */
export const dificultad = (nivel: number): number => 1 + Math.min(2, Math.floor(nivel / 1.5));
/** Hasta qué altura de techo llega cada rol. Quien no sube solo, no recibe esos pedidos. */
export const SUBE: Readonly<Record<Rol, number>> = { hilo: 24, coloso: 7, centella: 30, armazon: 30, baluarte: 0, iman: 0 };

/** Lo que comparte con otros paquetes, en `juego.datos.heroe`. */
export interface HeroeVivo {
  /** Va de traje y nadie sabe quién es: la fama de siempre no cuenta. */
  readonly oculto: boolean;
  readonly publica: boolean;
  readonly nivel: number;
  readonly renombre: number;
  /** Hay un auxilio en curso. */
  readonly ocupado: boolean;
  /** Suma renombre y entrega la colecta, si la hubo. Devuelve cuánto se juntó. */
  sumar(n: number): number;
}
export const heroeDe = (j: Juego): HeroeVivo | undefined => j.datos.heroe as HeroeVivo | undefined;
