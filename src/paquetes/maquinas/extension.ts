import type { Juego } from '../../motor/juego';
import type { DefBloque, Vec3 } from '../../motor/tipos';
import type { Tipo } from './clases';
import type { Cosas } from './faenas';
import type { Puesta } from './taller';

/* Por acá otros paquetes suman piezas y trabajos sin que las máquinas sepan de ellos. */

/** Una máquina que actúa sobre lo que tiene alrededor, en vez de transformar lo que le ponen. */
export interface Oficio {
  /** Segundos por vez, a pleno. */
  tarda: number;
  /** Suelta lo que junta por atrás. */
  atras?: boolean;
  /** Por qué no tiene nada que hacer, o '' si tiene. */
  falta(j: Juego, p: Puesta): string;
  hacer(j: Juego, p: Puesta): Cosas | null;
}
export const oficios: Partial<Record<Tipo, Oficio>> = {};

/** Un bloque de otro paquete en el que las cintas y las tolvas pueden dejar y sacar cosas. */
export interface Enchufe {
  /** Devuelve cuántas entraron. */
  meter(pos: Vec3, id: string, k: number): number;
  /** Lo que se puede sacar. */
  hay(pos: Vec3): string[];
  sacar(pos: Vec3, id: string): void;
}
/** Por id de bloque. */
export const enchufes = new Map<string, Enchufe>();

export interface OpcionesPieza { rumbos?: number; on?: Partial<DefBloque>; coloca?: DefBloque['alColocar'] }
/** Registra una pieza en todas sus posiciones. `maquina: true` le da la ventana con lo que tiene adentro. Lo completa el paquete al instalarse. */
export const colocar: { pieza: (tipo: Tipo, def: Omit<DefBloque, 'id'> & { maquina?: boolean }, op?: OpcionesPieza) => void } = { pieza: () => { throw Error('Falta "maquinas" en "requiere".'); } };
