import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import type { Hogar } from './lugares';

export type Tipo = Hogar['tipo'];
/** Lo que le gusta comer a cada uno. */
export const gusta: Record<Tipo, (id: string) => boolean> = {
  gallinas: (id) => id.startsWith('jardin:semilla-') || id === 'jardin:trigo',
  conejos: (id) => id === 'jardin:nabo' || id === 'jardin:baya',
};
export interface Adoptado { tipo: Tipo; variante: number; pos: Vec3; rumbo: number }
/** Quién se queda con un animal silvestre al que le dieron de comer. Devuelve false si no lo quiere. */
export const adopcion: { recibir: ((j: Juego, a: Adoptado) => boolean) | null } = { recibir: null };
