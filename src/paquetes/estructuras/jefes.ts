import type { Extra } from '../supervivencia/criadero';
import type { Clase } from '../supervivencia/monstruo';
import type { Cual } from './plano';

export interface Jefe { clase: Clase; extra: Extra; /** A quiénes llama cuando le queda un tercio menos de vida. */ llama: Clase; momias?: boolean; avisa: string; gana: string }
export const MOMIA: Extra = { id: 'momia', tono: '#f3dfae', rasgos: { nombre: 'Momia', vida: 8, rapidez: 2, dano: 3 } };
export const JEFES: Record<Cual, Jefe> = {
  mina: { clase: 'golem', llama: 'errante', extra: { id: 'golem', escala: 1.12, rasgos: { nombre: 'Gólem de la geoda', vida: 28, medio: 0.45, alto: 1.95 } }, avisa: 'La geoda tiene dueño: un gólem. Pega fuerte, pero avisa levantando los brazos.', gana: 'El gólem se desarmó. La geoda es tuya.' },
  abandonada: { clase: 'errante', llama: 'esqueleto', extra: { id: 'capataz', escala: 1.12, tono: '#c9b48f', rasgos: { nombre: 'Capataz perdido', vida: 30, dano: 4, rapidez: 2.8, liviano: 0.35, audaz: true, ve: 20 } }, avisa: 'El capataz nunca dejó la mina. No le teme a la luz y llama a los suyos.', gana: 'El capataz por fin descansa. Lo que guardaba quedó en el cofre.' },
  templo: { clase: 'errante', llama: 'errante', momias: true, extra: { id: 'faraon', escala: 1.25, tono: '#ffd76a', rasgos: { nombre: 'Faraón', vida: 48, dano: 5, rapidez: 2.9, alcance: 1.7, aviso: 0.55, liviano: 0.15, audaz: true, ve: 26 } }, avisa: 'El faraón se levantó y la puerta se cerró. Correte cuando alce los brazos.', gana: 'El faraón volvió a dormirse. Se abrió la bóveda.' },
  mazmorra: { clase: 'golem', llama: 'esqueleto', extra: { id: 'guardian', escala: 1.5, tono: '#c9a0ff', rasgos: { nombre: 'Guardián', vida: 70, dano: 6, rapidez: 2.2, alcance: 2.9, aviso: 0.9, descanso: 1.3, medio: 0.6, alto: 2.8, liviano: 0.04, audaz: true, ve: 26 } }, avisa: 'El Guardián de la mazmorra. Las columnas tapan las flechas, y él tarda en levantar los brazos.', gana: 'Venciste al Guardián. Se abrió la bóveda.' },
  fortaleza: { clase: 'forjado', llama: 'errante', extra: { id: 'maestro-fragua', escala: 1.45, tono: '#ffb08a', rasgos: { nombre: 'Maestro de la fragua', vida: 110, dano: 5, rapidez: 2.6, alcance: 2.7, aviso: 0.95, descanso: 1.5, medio: 0.55, alto: 2.7, liviano: 0.05, audaz: true, ve: 26 } }, avisa: 'El Maestro de la fragua. Cuando el piso se ponga al rojo, salí del círculo: ahí sale fuego.', gana: 'La fragua quedó en silencio. Se abrió la bóveda.' },
};
