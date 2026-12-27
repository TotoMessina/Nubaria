import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import type { Actividad } from './actividad';
import type { Cual, Necesidades } from './reglas';

/** Lo que se comparte con otros paquetes, en `juego.datos.necesidades`. */
export interface NecesidadesVivas { /** Si está cansado, se acuesta un rato. */ siesta(j: Juego, cama: Vec3): boolean; /** De 0 a 1: cuánto se nota que hace falta un baño. */ readonly sucio: number; /** De −1 a 1. */ readonly animo: number; /** De 0 a 100. */ nivel(cual: Cual): number; /** Suma a todas las barras. */ mimar(puntos: number): void; /** Durmió muy bien: por ese rato se cansa menos. */ descansar(segundos: number): void; /** Lo que tarda cada una en vaciarse: 0.6 es bastante más lento. */ readonly alivio: Partial<Record<Cual, number>>; /** Cómo es quien juega: lo que gasta y llena distinto. */ natural(n: Necesidades['natural']): void; /** Quien se ocupa de que suene la música, si no es la de siempre. */ musico?: (a: Actividad, dt: number) => void }
export const necesidadesDe = (j: Juego): NecesidadesVivas | undefined => j.datos.necesidades as NecesidadesVivas | undefined;
/** Dormir un rato de día. Devuelve false si no tiene sueño o si no hay necesidades. */
export const siestaEn = (j: Juego, cama: Vec3): boolean => necesidadesDe(j)?.siesta(j, cama) ?? false;
