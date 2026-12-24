import type { Juego } from '../../motor/juego';
import type { Dialogo } from '../../motor/tipos';
import type { Vecino } from './vecino';

/** Lo que los pueblos vecinos dejan completar a otros paquetes. */
export const pueblosVecinos: { lista: () => readonly Vecino[]; /** Opciones que se suman a la charla con cualquiera del pueblo. */ charla: ((j: Juego, v: Vecino) => Dialogo['opciones']) | null } = { lista: () => [], charla: null };
