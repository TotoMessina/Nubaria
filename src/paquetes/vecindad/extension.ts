import type { Juego } from '../../motor/juego';
import type { Dialogo, Vec3 } from '../../motor/tipos';
import type { Poblado } from './trazado';
import type { Vecino } from './vecino';

/** Quien maneja a la gente de un pueblo en lugar de los cuatro de siempre. */
export interface Vida { actualizar(j: Juego, dt: number, v: Vecino): void; readonly caminan: Vec3[] }
/** Lo que alguien en particular dice y ofrece. */
export interface Propio { dice: string; opciones: Dialogo['opciones']; oficio: string }

/** Lo que los pueblos vecinos dejan completar a otros paquetes. */
export const pueblosVecinos: { lista: () => readonly Vecino[]; /** Opciones que se suman a la charla con cualquiera del pueblo. */ charla: ((j: Juego, v: Vecino) => Dialogo['opciones']) | null; /** La vida propia de un pueblo, si tiene. */ vida: ((t: Poblado) => Vida | undefined) | null } = { lista: () => [], charla: null, vida: null };
