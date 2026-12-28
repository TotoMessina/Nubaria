import type { Juego } from '../../motor/juego';
import type { Dialogo } from '../../motor/tipos';

/** Quien manda la hueste. */
export const RIVAL = 'el Barón Cardo';
/** Días de calma entre un asedio y otro, y con cuántos avisa. */
export const CADA = 5, AVISA = 3;
/** Parte del día en la que empieza solo, si quien juega está cerca. */
export const DESDE = 0.04, HASTA = 0.3;
/** Sacos que hay en el cofre, y qué parte de lo juntado va en cada uno. Se pierde todo cuando se llevan los cuatro. */
export const SACOS = 4, PARTE = 0.2, MAXIMO = 50;
/** Segundos que insiste la hueste, y los que hay entre una oleada y la siguiente. */
export const DURA = 230, OLEADA = 50;
/** Gente de la hueste al mismo tiempo. */
export const JUNTOS = 14;
export type Tropa = 'infante' | 'ballestero' | 'escalador' | 'ariete' | 'catapulta';
export type Oleada = Partial<Record<Tropa, number>>;

export const oleadas = (nivel: number): Oleada[] => {
  const n = Math.max(0, Math.min(5, Math.floor(nivel) || 0));
  return [
    { infante: 2 + Math.ceil(n / 2), escalador: 1 },
    { infante: 3 + Math.floor(n / 2), ballestero: 1 + Math.floor(n / 2), escalador: n >= 2 ? 2 : 1, ariete: 1 },
    { infante: 3 + n, ballestero: 1 + Math.ceil(n / 2), escalador: 1, catapulta: 1, ...(n >= 3 ? { ariete: 1 } : {}) },
  ];
};
export const VIDA: Readonly<Record<Tropa, number>> = { infante: 5, ballestero: 4, escalador: 5, ariete: 16, catapulta: 18 };
export const vidaDe = (t: Tropa, nivel: number): number => VIDA[t] + Math.min(5, nivel) * (t === 'ariete' || t === 'catapulta' ? 2 : 1);
export const premio = (nivel: number): number => Math.min(100, 40 + 12 * nivel);
export const rescate = (nivel: number): number => Math.min(80, 25 + 8 * nivel);
/** Lo que se llevan de lo que hay juntado. */
export const perdida = (caja: number, sacos: number): number => Math.min(MAXIMO, Math.floor(caja * PARTE * Math.min(SACOS, sacos)));

export type Rotura = [x: number, y: number, z: number, num: string];
export interface Guardado {
  /** Días desde el último. */
  calma: number;
  /** Mañanas que faltan; null si no hay ninguno anunciado. */
  faltan: number | null;
  /** Asedios resistidos. */
  ganados: number;
  /** No se quieren más. */
  paz: boolean;
  /** Lo que rompieron y todavía no se arregló. */
  roturas: Rotura[];
  /** Se cerró el juego en el medio. */
  enCurso: boolean;
  /** Hoy ya hubo uno. */
  hoy: boolean;
}
export const nuevo = (): Guardado => ({ calma: 0, faltan: null, ganados: 0, paz: false, roturas: [], enCurso: false, hoy: false });
export const leer = (d: unknown): Guardado => {
  const g = { ...nuevo(), ...(d && typeof d === 'object' ? (d as Partial<Guardado>) : {}) };
  if (!Array.isArray(g.roturas)) g.roturas = [];
  // Quedó por la mitad: vuelven mañana, y empieza de cero.
  if (g.enCurso) { g.enCurso = false; g.faltan = 1; g.hoy = true; }
  return g;
};
export type Aviso = 'anuncia' | 'faltan' | 'hoy' | 'cansados' | null;
/** Una mañana más. `puede`: hay castillo, y quien juega ya es señor. */
export function amanecer(g: Guardado, puede: boolean, cada: number = CADA): Aviso {
  g.hoy = false; g.calma++;
  if (!puede || g.paz) { g.faltan = null; return null; }
  if (g.faltan === null) { if (g.calma < cada) return null; g.faltan = AVISA; return 'anuncia'; }
  // Vinieron y no hubo con quién pelear.
  if (g.faltan <= 0) { terminar(g); return 'cansados'; }
  return --g.faltan ? 'faltan' : 'hoy';
}
/** Se les complicó: tardan más en venir. */
export function demorar(g: Guardado, dias: number): void { if (g.faltan) g.faltan += dias; else if (g.faltan === null) g.calma -= dias; }
export function terminar(g: Guardado): void { g.faltan = null; g.calma = 0; g.hoy = true; g.enCurso = false; }

/** Lo que suma cada bando según cómo se lleva con quien juega. */
export interface Ayudas { /** Guardias que manda la Corona. */ refuerzos: number; /** Piedras de la catapulta que frenan los Candiles. */ burbuja: number; /** La Bandada cuenta por dónde vienen. */ espia: boolean; /** Y le afloja las ruedas a las máquinas. */ sabotaje: boolean }
export const ayudasDe = (corona: number, magos: number, bandada: number): Ayudas => ({ refuerzos: Math.max(0, corona), burbuja: Math.max(0, magos) * 2, espia: bandada >= 1, sabotaje: bandada >= 2 });

/** Lo que comparte con otros paquetes, en `juego.datos.asedio`. */
export interface AsedioVivo { demorar(dias: number): void; /** Se está peleando, o queda algo por arreglar: el castillo no se vuelve a medir. */ readonly activo: boolean; /** Se está peleando: la gente se guarda. */ readonly pelea: boolean; /** Hoy hubo uno, o está pasando: el dragón lo deja para otro día. */ readonly hoy: boolean; opciones(volver: () => void): Dialogo['opciones']; resumen(): string }
export const asedioDe = (j: Juego): AsedioVivo | undefined => j.datos.asedio as AsedioVivo | undefined;
