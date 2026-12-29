import type { Juego } from '../../motor/juego';
import type { Dialogo, Vec3 } from '../../motor/tipos';
import type { Poblado } from './trazado';
import type { Vecino } from './vecino';

/** Quien maneja a la gente de un pueblo en lugar de los cuatro de siempre. */
export interface Vida { /** Quien tiene ese oficio, si vive ahí. */ quien?(rol: string): unknown; actualizar(j: Juego, dt: number, v: Vecino): void; readonly caminan: Vec3[]; /** Segundos que le quedan a una fiesta en la plaza. */ fiesta?: number; /** Hay mercado: buena parte de la gente va a mirar. */ mercado?: boolean }
/** Lo que alguien en particular dice y ofrece. */
export interface Propio { dice: string; opciones: Dialogo['opciones']; oficio: string }

/** Lo que los pueblos vecinos dejan completar a otros paquetes. */
export const pueblosVecinos: { lista: () => readonly Vecino[]; /** Opciones que se suman a la charla con cualquiera del pueblo. */ charla: ((j: Juego, v: Vecino) => Dialogo['opciones']) | null; /** La vida propia de un pueblo, si tiene. */ vida: ((t: Poblado) => Vida | undefined) | null; /** Lo que ahí se vende, para la charla. */ ventas: ((j: Juego, v: Vecino) => { texto: string; accion(j: Juego): void }[]) | null; /** Si ese lugar está adentro de una casa que compró quien juega. */ mio: ((p: Vec3) => boolean) | null; /** De qué habla hoy alguien de esa ciudad, si hay algo para contar. */ comenta: ((ciudad: string, quien: string) => string | null) | null } = { lista: () => [], charla: null, vida: null, ventas: null, mio: null, comenta: null };
