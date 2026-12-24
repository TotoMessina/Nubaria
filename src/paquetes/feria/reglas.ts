import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { alcanzar, parable } from '../pueblo/caminos';
import { PRECIOS } from '../pueblo/economia';

/** Mañanas entre una feria y otra, y las que faltan para la primera desde que hay un mercado del puerto. */
export const CADA = 4, PRIMERA = 2;
/** Hora a la que se van. */
export const CIERRA = 0.47;
/** Cuánto más que un pueblo pagan los compradores, y soles que trae cada uno para cada cosa. */
export const PRIMA = 1.4, TRAE = 45;
const COMPRAN = 4, VENDEN = 5;
/** En la feria de la cosecha, que es la del otoño: cuántas cosas más buscan y venden, y cuántas veces más llevan. */
export const DE_MAS = 2, COSECHA = 2;

/** Lo que buscan. Nada de lo que venda algún mercader, para que revender no dé ganancia. */
export const BUSCAN: readonly string[] = [
  'molienda:harina', 'jardin:papa', 'jardin:tomate', 'jardin:frutilla', 'jardin:calabaza', 'corral:miel', 'granja:leche', 'granja:queso', 'pesca:brumina', 'pesca:manta', 'fauna:tortilla', 'jardin:compota',
  'cocina:pan', 'cocina:medialunas', 'cocina:empanadas', 'cocina:noquis', 'cocina:pastafrola', 'cocina:torta', 'cocina:pizza', 'maquinas:lingote-hierro', 'maquinas:lingote-cobre', 'maquinas:chapa',
];
export interface Rareza { da: [id: string, cantidad: number]; soles: number; /** Está en todas las ferias. */ siempre?: boolean }
export const RAREZAS: readonly Rareza[] = [
  { da: ['feria:cohete', 5], soles: 8, siempre: true },
  { da: ['feria:farolito-rojo', 2], soles: 10 }, { da: ['feria:farolito-azul', 2], soles: 10 }, { da: ['feria:farolito-amarillo', 2], soles: 10 }, { da: ['feria:molinete', 2], soles: 6 },
  { da: ['cofres:engranaje', 1], soles: 38 }, { da: ['noches:lucero', 1], soles: 28 }, { da: ['cuevas:farol', 2], soles: 20 }, { da: ['horizonte:oro', 3], soles: 38 }, { da: ['cofres:latido', 1], soles: 140 },
];

export interface Compra { id: string; /** Lotes que todavía quieren. */ lotes: number }
export interface Venta { id: string; cantidad: number; soles: number; vendida: boolean }
export interface Abierta { lugar: Vec3; compras: Compra[]; ventas: Venta[]; /** Ya se bailó en el pueblo. */ baile: boolean; /** Es la grande, la del otoño. */ cosecha?: boolean }
export interface Agenda { falta: number; abierta: Abierta | null }
export const agendaNueva = (): Agenda => ({ falta: PRIMERA, abierta: null });

export const paga = (id: string, lotes: number): number => Math.floor(lotes * PRECIOS[id]![1] * PRIMA);
/** Cuántos lotes de esos se venden con lo que hay. */
export const entran = (c: Compra, hay: number): number => Math.min(c.lotes, Math.floor(hay / PRECIOS[c.id]![0]));

export function abrir(lugar: Vec3, existe: (id: string) => boolean, azar: () => number, cosecha = false): Abierta {
  const sacar = <T>(mazo: T[], n: number): T[] => { const l: T[] = []; while (l.length < n && mazo.length) l.push(...mazo.splice(Math.floor(azar() * mazo.length), 1)); return l; };
  const hay = RAREZAS.filter((x) => existe(x.da[0])), fijas = hay.filter((x) => x.siempre);
  return {
    lugar, baile: false, ...(cosecha ? { cosecha } : {}),
    compras: sacar(BUSCAN.filter((id) => existe(id) && PRECIOS[id]), COMPRAN + (cosecha ? DE_MAS : 0)).map((id) => ({ id, lotes: Math.max(1, Math.round((TRAE * (cosecha ? COSECHA : 1)) / (PRECIOS[id]![1] * PRIMA))) })),
    ventas: [...fijas, ...sacar(hay.filter((x) => !x.siempre), VENDEN + (cosecha ? DE_MAS : 0) - fijas.length)].map(({ da: [id, cantidad], soles }) => ({ id, cantidad, soles, vendida: false })),
  };
}
/** Lo de cada mañana. Los días sin mercado del puerto no cuentan. */
export function amanecer(a: Agenda, lugar: Vec3 | undefined, existe: (id: string) => boolean, azar: () => number, cosecha = false): Agenda {
  if (!lugar) return { ...a, abierta: null };
  return a.falta > 1 ? { falta: a.falta - 1, abierta: null } : { falta: CADA, abierta: abrir(lugar, existe, azar, cosecha) };
}

/** Dónde se paran `n` feriantes: a cielo abierto, cerca del mercado y con lugar entre uno y otro. */
export function sitios(m: Mundo, [x, y, z]: Readonly<Vec3>, n: number): Vec3[] {
  const plano = (a: number, b: number, c: number) => { let k = 0; for (let i = -1; i <= 1; i++) for (let l = -1; l <= 1; l++) if (parable(m, a + i, b, c + l) && !m.canal(a + i, b - 1, c + l)) k++; return k; };
  const desde = [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([a, c]) => [0, 1, -1].map((b): Vec3 => [x + a!, y + b, z + c!])).find((p) => parable(m, ...p));
  if (!desde) return [];
  const sirven = alcanzar(m, desde, 500).lugares.map((p) => ({ p, d: Math.hypot(p[0] - x, p[2] - z) }))
    .filter(({ p, d }) => d >= 2.5 && d <= 9 && Math.abs(p[1] - y) <= 2 && m.cima(p[0], p[2]) < p[1] && !m.canal(p[0], p[1] - 1, p[2]) && !m.liquido(...p))
    .map(({ p, d }) => ({ p, v: plano(...p) - Math.abs(d - 4) * 1.5 - Math.abs(p[1] - y) })).sort((a, b) => b.v - a.v);
  const l: Vec3[] = [];
  for (const { p } of sirven) if (l.length < n && l.every((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) >= 3)) l.push(p);
  return l;
}
