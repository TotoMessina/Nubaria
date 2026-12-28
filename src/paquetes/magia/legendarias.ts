import type { Color } from '../../motor/tipos';

export const LEGENDARIAS = ['lucero', 'sol', 'guardian', 'circulo'] as const;
export type Legendaria = (typeof LEGENDARIAS)[number];
export interface DefVarita { id: Legendaria; nombre: string; punta: Color; madera: Color; cuero: Color; hilo: Color; detalle: string; pista: string }
/** Varitas que además hacen algo por su cuenta, mientras se las lleva en la mano. */
export const VARITAS: readonly DefVarita[] = [
  { id: 'lucero', nombre: 'Varita de lucero', punta: '#bfe0ff', madera: '#5a6a94', cuero: '#2f3a5c', hilo: '#e8f2ff', detalle: 'De noche, a cielo abierto, el fulgor vuelve tan rápido como al sol', pista: 'Se hace con una varita y dos estrellas caídas.' },
  { id: 'sol', nombre: 'Varita del sol', punta: '#ffcf4a', madera: '#c9973f', cuero: '#7a4a1f', hilo: '#3f8f8a', detalle: 'Cada hechizo gasta una cuarta parte menos', pista: 'La guarda el Faraón, en el templo.' },
  { id: 'guardian', nombre: 'Varita del Guardián', punta: '#c9a0ff', madera: '#6f6a7c', cuero: '#3b3346', hilo: '#9a8ab0', detalle: 'La Chispa y la Bola de fuego pegan más fuerte', pista: 'La guarda el Guardián, en el último piso de una mazmorra.' },
  { id: 'circulo', nombre: 'Varita del Círculo', punta: '#ff9ad0', madera: '#2f2a44', cuero: '#e9e0c9', hilo: '#ffd36b', detalle: 'Cada hechizo sale como si tuviera un grado más', pista: 'La lleva quien paró las piedras del Círculo, en la sabana.' },
];
export const idDe = (l: Legendaria): `magia:${string}` => `magia:varita-${l}`;
/** Qué varita suelta cada jefe. */
export const DE_JEFE: Readonly<Record<string, Legendaria>> = { templo: 'sol', mazmorra: 'guardian' };
/** Lo que hace la que se lleva en la mano. */
export const poderDe = (l: Legendaria | undefined) => ({ cuesta: l === 'sol' ? 0.75 : 1, dano: l === 'guardian' ? 1 : 0, grado: l === 'circulo' ? 1 : 0, noche: l === 'lucero' });
