import type { Golpe, Herramienta, Pisada } from '../../motor/tipos';

export const CANA = 'pesca:cana';
/** Lo que cuesta cada grado, en niveles y en diamantes, y los estantes con libros que tiene que haber cerca de la mesa. */
export const NIVELES = [2, 4, 7, 11, 16] as const, DIAMANTES = [1, 2, 3, 4, 5] as const, ESTANTES = [0, 0, 2, 4, 7] as const;
/** Lo que suma cada grado. */
const MAS_RAPIDO = 0.35, MAS_EMPUJE = 0.7, MAS_HIELO = 0.8;

export interface Encanto {
  id: string;
  nombre: string;
  max: number;
  detalle: string;
  /** En qué herramientas se puede poner. */
  va(h: Herramienta, id: string): boolean;
  /** Cómo queda la herramienta. Los que no lo tienen actúan en otra parte y preguntan por su grado. */
  aplicar?(h: Herramienta, grado: number): Partial<Herramienta>;
}
export type Grados = Record<string, number>;

const pica = (h: Herramienta) => Object.values(h.pica ?? {}).some((v) => v > 1);
/** Espadas, lanza y maza, y también el hacha. */
const pega = (h: Herramienta) => !!h.golpe || (h.pica?.madera ?? 0) >= 2;
const golpe = (h: Herramienta, mas: Partial<Golpe>): Partial<Herramienta> => ({ golpe: { ...h.golpe, ...mas } });

/** Sumar uno es agregar un renglón. Los `id` quedan en las partidas guardadas. */
export const ENCANTOS: readonly Encanto[] = [
  {
    id: 'eficiencia', nombre: 'Eficiencia', max: 5, detalle: 'Pica más rápido', va: pica,
    aplicar: (h, g) => ({ pica: Object.fromEntries(Object.entries(h.pica!).map(([k, v]) => [k, v > 1 ? v * (1 + MAS_RAPIDO * g) : v])) as Partial<Record<Pisada, number>> }),
  },
  { id: 'fortuna', nombre: 'Fortuna', max: 3, detalle: 'Los minerales sueltan más', va: (h) => (h.pica?.dura ?? 0) > 1 || (h.pica?.cristal ?? 0) > 1 },
  { id: 'filo', nombre: 'Filo', max: 3, detalle: 'Cada golpe lastima más', va: pega, aplicar: (h, g) => golpe(h, { dano: (h.golpe?.dano ?? 1) + g }) },
  { id: 'empuje', nombre: 'Empuje', max: 2, detalle: 'Los golpes mandan más lejos', va: pega, aplicar: (h, g) => golpe(h, { empuje: (h.golpe?.empuje ?? 1) + MAS_EMPUJE * g }) },
  { id: 'hielo', nombre: 'Aspecto helado', max: 2, detalle: 'Los golpes congelan un momento', va: pega, aplicar: (h, g) => golpe(h, { congela: (h.golpe?.congela ?? 0) + MAS_HIELO * g }) },
  { id: 'arrasador', nombre: 'Filo arrasador', max: 3, detalle: 'También pega a los que estén al lado', va: pega, aplicar: (h, g) => ({ barrido: Math.max(h.barrido ?? 0, 1.5) + g * 0.7 }) },
  { id: 'botin', nombre: 'Botín', max: 3, detalle: 'Las criaturas vencidas a veces dejan un diamante más', va: pega },
  { id: 'atraccion', nombre: 'Atracción', max: 3, detalle: 'Los peces pican antes', va: (_, id) => id === CANA },
  { id: 'suerte', nombre: 'Suerte marina', max: 3, detalle: 'Los tesoros tardan menos en salir', va: (_, id) => id === CANA },
];

export const romano = (n: number): string => ['', 'I', 'II', 'III', 'IV', 'V'][n] ?? String(n);
export const rotular = (g: Grados): string[] => ENCANTOS.filter((e) => g[e.id]).map((e) => `${e.nombre}${e.max > 1 ? ` ${romano(g[e.id]!)}` : ''}`);
export const posibles = (h: Herramienta, id: string): Encanto[] => ENCANTOS.filter((e) => e.va(h, id));
/** La herramienta con todo lo que tiene puesto. La original no cambia. */
export function mejorar(h: Herramienta, g: Grados): Herramienta {
  let queda = h;
  for (const e of ENCANTOS) if (g[e.id] && e.aplicar) queda = { ...queda, ...e.aplicar(queda, g[e.id]!) };
  return queda;
}
/** De más que suelta un mineral: entre 0 y el grado, así que en promedio la mitad. */
export const deMas = (grado: number, azar: () => number = Math.random): number => Math.floor(azar() * (grado + 1));
export const saleBotin = (grado: number, azar: () => number = Math.random): boolean => azar() < grado * 0.25;
