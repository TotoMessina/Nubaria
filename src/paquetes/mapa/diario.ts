import type { Juego } from '../../motor/juego';

/** Algo que hay que hacer, con sus pasos. */
export interface Anotacion {
  titulo: string;
  texto: string;
  pasos: { texto: string; ya: boolean }[];
  premio: string;
  /** Id del lugar del mapa a donde hay que ir ahora. */
  lugar?: string;
  dejar?(): void;
}
export interface Diario {
  curso: Anotacion[];
  /** Lo que se lee cuando no hay nada en curso. */
  vacio: string;
  /** Lo que se lleva ganado, y lo que falta para lo siguiente. `parte` va de 0 a 1. */
  rango: { nombre: string; texto: string; parte: number };
  hechas: { titulo: string; detalle: string }[];
}
/** La solapa de misiones de la carta. La llena otro paquete; si nadie lo hace, no aparece. */
export const diario: { leer: ((j: Juego) => Diario) | null } = { leer: null };
