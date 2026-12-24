import type { DefBioma } from '../../motor/tipos';

/** Lo que otros paquetes le cambian al clima según la época: qué viene más seguido y si lo que cae es nieve. */
export const tendencia: { peso: (clima: string) => number; nieva: () => boolean } = { peso: () => 1, nieva: () => false };
export const NIEVE: NonNullable<DefBioma['precipitacion']> = { nombre: 'Nevada', color: '#ffffff', caida: 2.2, tamano: 0.13 };
