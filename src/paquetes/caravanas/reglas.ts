import type { Compra, Venta } from '../plaza/reglas';

/** Segundos que para en cada pueblo, los que descansa a mitad de camino, y los que descansa si va con escolta. */
export const PARADA = 110, DESCANSO = 75, CORTO = 14;
/** Metros por segundo, y segundos que tarda en subir o en bajar. */
export const RAPIDEZ = 6, SUBE = 4;
export const SACOS = 4;
/** Lo que cuesta ir de pasajero, pedir perdón y llamar a la próxima. */
export const PASAJE = 3, PERDON = 15, LLAMAR = 5;
/** Lo que se puede poner en la carga, y los días que se acuerdan de un asalto. */
export const APUESTAS = [20, 60] as const, ENOJO = 3;

export type Fase = 'parada' | 'viaja' | 'descansa';
export interface Caravana {
  id: number; guia: string; semilla: number;
  /** De dónde salió, o dónde está parada, y a dónde va. */
  de: string; a: string;
  fase: Fase;
  /** Segundos en esta fase, y en qué parte del viaje va: antes o después del descanso. */
  t: number; tramo: 0 | 1;
  sacos: number;
  /** Lo que busca para llevar, y lo que trae. */
  compras: Compra[]; cosas: Venta[];
}
export interface Inversion { id: number; a: string; monedas: number }
export interface Guardado { lista: Caravana[]; numero: number; escoltas: number; asaltos: number; /** Días que les queda de enojo. */ enojo: number; hoy: boolean; inversiones: Inversion[]; llamada: boolean; /** En cuál iba quien juega al guardar. */ arriba: number | null }
export const nuevo = (): Guardado => ({ lista: [], numero: 0, escoltas: 0, asaltos: 0, enojo: 0, hoy: false, inversiones: [], llamada: false, arriba: null });
export const leer = (d: unknown): Guardado => ({ ...nuevo(), ...(d && typeof d === 'object' ? (d as Partial<Guardado>) : {}) });
export function amanecer(g: Guardado): boolean { g.hoy = false; return g.enojo > 0 && --g.enojo === 0; }

/** Cuántas andan: hacen falta dos paradas por cada una. */
export const cuantas = (paradas: number): number => Math.min(2, Math.floor(paradas / 2));
/** A dónde sigue. La parada propia sale más seguido, y si se la llamó, seguro. */
export function siguiente(paradas: readonly string[], aqui: string, propia: string | null, llamada: boolean, azar: () => number): string | null {
  const l = paradas.filter((p) => p !== aqui);
  if (!l.length) return null;
  if (propia && propia !== aqui && l.includes(propia) && (llamada || azar() < 0.3)) return propia;
  return l[Math.floor(azar() * l.length)]!;
}
/** Los destinos a los que se llega sin cruzar una pelea. Si no queda ninguno, se arriesgan a cualquiera; a donde los llamaron van igual. */
export function seguros(paradas: readonly string[], aqui: string, fija: string | null, peligra: (p: string) => boolean): string[] {
  const l = paradas.filter((p) => p === aqui || p === fija || !peligra(p));
  return l.some((p) => p !== aqui) ? l : [...paradas];
}
/** Lo que se paga de más por cuidarla donde hay pelea, y los que aparecen de más. */
export const RIESGO = { paga: 1.4, vienen: 1 } as const;
export const dura = (metros: number): number => metros / RAPIDEZ + SUBE * 2;
export type Paso = 'sale' | 'descansa' | 'sigue' | 'llega' | null;
/** Avanza una caravana. `tramos` son los metros de cada parte: si es una sola, no descansa. */
export function avanzar(c: Caravana, dt: number, tramos: readonly number[], conEscolta: boolean): Paso {
  c.t += dt;
  if (c.fase === 'parada') { if (c.t < PARADA) return null; c.fase = 'viaja'; c.t = 0; c.tramo = 0; return 'sale'; }
  if (c.fase === 'descansa') { if (c.t < (conEscolta ? CORTO : DESCANSO)) return null; c.fase = 'viaja'; c.t = 0; c.tramo = 1; return 'sigue'; }
  if (c.t < dura(tramos[c.tramo] ?? 0)) return null;
  c.t = 0;
  if (c.tramo === 0 && tramos.length > 1) { c.fase = 'descansa'; return 'descansa'; }
  c.fase = 'parada';
  return 'llega';
}
/** Segundos que faltan para que llegue. */
export function falta(c: Caravana, tramos: readonly number[]): number {
  const total = tramos.reduce((s, m) => s + dura(m), 0) + (tramos.length > 1 ? DESCANSO : 0);
  if (c.fase === 'parada') return PARADA - c.t + total;
  if (c.fase === 'descansa') return DESCANSO - c.t + dura(tramos[1] ?? 0);
  return dura(tramos[c.tramo] ?? 0) - c.t + (c.tramo === 0 && tramos.length > 1 ? DESCANSO + dura(tramos[1]!) : 0);
}

/* ---- Monedas ---- */
/** Lo que vuelve de lo que se puso en la carga: con todos los sacos se gana, sin ninguno se pierde algo menos de la mitad. */
export const vuelve = (monedas: number, sacos: number, amigo = false): number => Math.round(monedas * (0.6 + 0.7 * (sacos / SACOS) + (amigo && sacos ? 0.1 : 0)));
/** Sin escolta, a veces llega con menos. */
export const merma = (azar: () => number): number => (azar() < 0.3 ? 1 + Math.floor(azar() * 2) : 0);
export const paga = (metros: number, escoltas: number): number => Math.round(12 + metros * 0.06 + Math.min(8, escoltas));
/** Lo que se cobra al llegar: por cada saco que quedó, y un poco más si no falta ninguno. */
export const cobra = (promesa: number, sacos: number): number => Math.round((promesa * sacos) / SACOS) + (sacos === SACOS ? 5 : 0);
/** Cuántos atacan en un viaje, y a qué altura del viaje aparece cada uno, de 0 a 1. */
export const atacan = (escoltas: number, amigos: boolean): number => { const n = 2 + Math.min(4, Math.floor(escoltas / 2)); return amigos ? Math.ceil(n / 2) : n; };
export const cuando = (n: number): number[] => Array.from({ length: n }, (_, i) => (i + 0.7) / (n + 0.6));
export const custodios = (asaltos: number): number => 2 + Math.min(2, Math.floor(asaltos / 2));
/** Lo que hay en un saco. */
export const botin = (cosas: readonly Venta[], saco: number, azar: () => number): { monedas: number; cosa: { id: string; cantidad: number } | null } => { const v = cosas[saco % Math.max(1, cosas.length)]; return { monedas: 5 + Math.floor(azar() * 5), cosa: v ? { id: v.id, cantidad: Math.max(1, Math.ceil(v.cantidad / 2)) } : null }; };
