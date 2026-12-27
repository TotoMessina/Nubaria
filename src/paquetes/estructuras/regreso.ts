import type { Extra } from '../supervivencia/criadero';
import { JEFES, type Jefe } from './jefes';
import type { Cual } from './plano';

/** Días de juego que tarda en volver un jefe vencido, y veces que se sigue haciendo más fuerte. */
export const VUELVE = 5, TOPE = 5;
/** Lo que se sabe de un jefe que ya cayó: cuántas veces, y cuántos días faltan para que vuelva. */
export interface Vuelta { veces: number; faltan: number }
const MAS_VIDA = 0.3, MAS_RAPIDO = 0.04, MAS_DANO = 2;
const NUMEROS = ['', ' II', ' III', ' IV', ' V', ' VI'];

/** El jefe con el que toca pelear, después de haberlo vencido `veces`. */
export function jefeDe(id: Cual, veces: number): Jefe {
  const j = JEFES[id], n = Math.min(TOPE, veces), { rasgos } = j.extra;
  if (!n) return j;
  const extra: Extra = { ...j.extra, escala: j.extra.escala! * (1 + n * 0.02), rasgos: {
    ...rasgos, nombre: rasgos!.nombre! + NUMEROS[n], vida: Math.round(rasgos!.vida! * (1 + MAS_VIDA * n)),
    ...(rasgos!.rapidez ? { rapidez: rasgos!.rapidez * (1 + MAS_RAPIDO * n) } : {}), ...(rasgos!.dano ? { dano: rasgos!.dano + Math.min(MAS_DANO, Math.ceil(n / 2)) } : {}),
  } };
  return { ...j, extra, avisa: `Volvió: ${rasgos!.nombre}${NUMEROS[n]}. Ahora aguanta más${rasgos!.dano ? ' y pega más fuerte' : ''}.` };
}
export const enDias = (n: number): string => (n <= 1 ? 'mañana' : `en ${n} días`);
