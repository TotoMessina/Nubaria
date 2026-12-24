import type { Juego } from '../../motor/juego';
import type { Dialogo, Vec3 } from '../../motor/tipos';
import type { Cosas } from './economia';
import type { Datos } from './gente';
import type { DatosReino } from './reino';
import type { Puerto } from './rutas';

/** Un lugar donde paran los barcos: un pueblo propio o el de otra gente. */
export interface Escala {
  g: { id: number; nombre: string; estandarte: Vec3 | null; deposito: Cosas };
  muelle: Vec3 | null;
  puerto: Puerto | null;
  /** Lo que se hace ahí. */
  productos: string[];
  /** Si está, sólo reciben lo que diga. */
  recibe?(id: string): boolean;
  revisar(j: Juego): void;
}
/** Lo que el paquete del pueblo comparte con otros. Queda en `juego.datos` con cada mundo. */
export interface Puente {
  reino: DatosReino;
  pueblos(): readonly Escala[];
  /** Opciones que otros paquetes suman a la charla de los muelles. */
  muelle: ((j: Juego, p: Escala) => Dialogo['opciones'])[];
  /** Lugares donde no se puede fundar: devuelven por qué. */
  vedado: ((pos: Vec3) => string | null)[];
  /** Opciones que otros paquetes suman a la charla con un vecino adulto. */
  charla: ((j: Juego, d: Datos) => Dialogo['opciones'])[];
  vecino(id: number): Datos | undefined;
  /** Quien estaba de viaje aparece otra vez en su pueblo. */
  volver(j: Juego, id: number): void;
  /** Suma un viaje a lo que recuerda alguien. */
  viajo(d: Datos, que: string): void;
}
export const puenteDe = (j: Juego): Puente => j.datos.pueblo as Puente;
