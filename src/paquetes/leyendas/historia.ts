import { crearAzar } from '../../motor/azar';
import { alcanza, type Cosas } from '../pueblo/economia';
import { HISTORIAS, RAREZAS, type Capitulo, type Cual, type Historia } from './historias';

/** Cómo va una historia. `cap` es el capítulo que sigue; `obra`, el que se está construyendo. */
export interface Estado { visto: boolean; cap: number; aceptado: boolean; obra: number | null }
export interface Guardado {
  /** Lugares que no están, porque ahí ya había algo construido. */
  sin: Cual[];
  estados: Partial<Record<Cual, Estado>>;
  dia: number;
  /** Lo que ya se compró hoy en el mercado. */
  comprado: string[];
}
export const estadoNuevo = (): Estado => ({ visto: false, cap: 0, aceptado: false, obra: null });
export const guardadoNuevo = (): Guardado => ({ sin: [], estados: {}, dia: 0, comprado: [] });

export const actual = (h: Historia, e: Estado): Capitulo | undefined => h.capitulos[e.cap];
export const completa = (h: Historia, e: Estado): boolean => e.cap >= h.capitulos.length;
/** Se puede entregar: están las cosas y no hay una obra a medio hacer. */
export const lista = (h: Historia, e: Estado, hay: Cosas): boolean => { const c = actual(h, e); return !!c && e.obra === null && alcanza(hay, c.pide); };
/** Pasa al capítulo siguiente y deja empezada la obra. */
export function avanzar(e: Estado): void { e.obra = e.cap; e.cap++; e.aceptado = false; }

/** Las historias con lo que esté instalado: lo que nombra un paquete que no está no se pide ni se regala. */
export function disponibles(existe: (id: string) => boolean): Historia[] {
  const quedan = (c: Cosas): Cosas => Object.fromEntries(Object.entries(c).filter(([id]) => existe(id)));
  return HISTORIAS.map((h) => ({ ...h, capitulos: h.capitulos.map((c) => ({ ...c, pide: quedan(c.pide), premio: quedan(c.premio) })) }));
}

/** Cosas distintas por día: dos en la primera balsa y dos más por cada una que vuelve. */
export const surtido = (balsas: number): number => 2 + balsas * 2;
/** Lo que hay hoy en el mercado. Siempre lo mismo para el mismo día del mismo mundo. */
export function mercaderia(semilla: number, dia: number, cuantas: number, existe: (id: string) => boolean): (typeof RAREZAS)[number][] {
  const azar = crearAzar(semilla ^ Math.imul(dia + 1, 0x9e3779b1)), mazo = RAREZAS.filter(([id]) => existe(id)), l: (typeof RAREZAS)[number][] = [];
  while (l.length < cuantas && mazo.length) l.push(...mazo.splice(Math.floor(azar() * mazo.length), 1));
  return l;
}
