import type { Juego } from '../../motor/juego';
import type { Dialogo, Interactuable, Vec3 } from '../../motor/tipos';
import type { Cosas, Faena } from './economia';
import type { Visto } from './figura';
import type { Datos } from './gente';
import type { Poblador } from './poblador';
import type { DatosPueblo, DatosReino } from './reino';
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
/** Un pueblo visto desde el trabajo. */
export interface Taller { g: DatosPueblo; puestos: readonly Vec3[] }
export interface Manera { visto(d: Datos, p: DatosPueblo): Visto | undefined; dice(p: DatosPueblo): readonly string[]; opciones(j: Juego, p: DatosPueblo): Dialogo['opciones'] }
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
  /** Trabajos que otros paquetes le dan a quien ya está en su puesto. Un texto es por qué espera; undefined, que siga con lo suyo. */
  faena: ((j: Juego, p: Taller, d: Datos) => Faena | string | undefined)[];
  /** Casas propias fuera de un pueblo: ahí se puede dormir. */
  propias: ((pos: Vec3) => boolean)[];
  /** Dónde anda la gente de otros paquetes: las puertas se les abren. */
  pasan: (() => readonly Vec3[])[];
  /** Quien juega usa esa cama. */
  dormir(j: Juego, pos: Vec3): boolean;
  vecino(id: number): Datos | undefined;
  /** La gente del pueblo que manda en ese lugar, como anda ahora. */
  gente(pos: Vec3): readonly { p: Poblador; charla: Interactuable }[];
  /** Los que hoy tienen celos de quien juega. */
  readonly celosos: Set<number>;
  /** Quienes están de novios con quien juega: no buscan pareja en el pueblo. */
  readonly reservados: Set<number>;
  /** Si está, sólo se puede proponer casamiento a quien diga. */
  propone: ((d: Datos) => boolean) | null;
  /** Un hijo acaba de crecer: otro paquete decide su oficio y cuenta cómo salió. */
  crece: ((d: Datos) => string) | null;
  /** Opciones que otros paquetes suman a «Tu vida». */
  diario: ((j: Juego) => Dialogo['opciones'])[];
  /** Quien juega acaba de casarse: el pueblo entero festeja. */
  festejar(j: Juego, pueblo: number): void;
  /** Quien estaba de viaje aparece otra vez en su pueblo. */
  volver(j: Juego, id: number): void;
  /** Cómo vive cada pueblo, si otro paquete lo decide: qué ropa usa alguien, qué se dice y qué se suma al estandarte. */
  estilo: Manera | null;
  /** Le cambia la ropa a todos, después de elegir otro estilo. */
  revestir(): void;
  /** Suma un viaje a lo que recuerda alguien. */
  viajo(d: Datos, que: string): void;
}
export const puenteDe = (j: Juego): Puente => j.datos.pueblo as Puente;
