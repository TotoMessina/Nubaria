import { RUMBOS } from '../../motor/formas';
import type { Vec3 } from '../../motor/tipos';

/** Todas las piezas que se colocan. Los nombres son parte del id: no se cambian. */
export const TIPOS = ['eje', 'engranaje', 'embrague', 'molino', 'rueda', 'cinta', 'elevador', 'tolva', 'caja', 'sierra', 'prensa', 'horno', 'taladro', 'cosechadora', 'ordenadora', 'esquiladora',
  'cable', 'palanca', 'boton', 'pisador', 'luz', 'paso', 'llenado', 'inversor', 'lampara', 'puerta', 'compuerta'] as const;
export type Tipo = (typeof TIPOS)[number];
/** Qué pieza es un bloque: su tipo, hacia dónde mira (0 a 3; en los ejes, 0 es z, 1 es x y 2 es y) y si está prendida. */
export interface Clase { tipo: Tipo; rumbo: number; on: boolean }

export const idDe = (tipo: Tipo, rumbo = 0, on = false): `maquinas:${string}` => `maquinas:${tipo}${on ? '-on' : ''}${rumbo ? `-${rumbo}` : ''}`;
export const HACIA: readonly Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const frente = (rumbo: number): Vec3 => [RUMBOS[rumbo]![0], 0, RUMBOS[rumbo]![1]];
export const mas = (p: Readonly<Vec3>, d: Readonly<Vec3>): Vec3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
/** Los modelos miran a +z. */
export const giroDe = (rumbo: number): number => Math.atan2(RUMBOS[rumbo]![0], RUMBOS[rumbo]![1]);

/** Lo que gasta cada una andando a pleno. El horno no la necesita: con fuerza sólo va más rápido. */
export const GASTA: Partial<Record<Tipo, number>> = { cinta: 0.4, elevador: 1, sierra: 4, prensa: 6, taladro: 7, horno: 2, cosechadora: 5, ordenadora: 4, esquiladora: 4 };
/** Las que llevan fuerza. Todas se la pasan a lo que tienen al lado, también las máquinas. */
const LLEVA = new Set<Tipo>(['eje', 'engranaje', 'embrague', 'molino', 'rueda']);
export const usaFuerza = (c: Clase): boolean => LLEVA.has(c.tipo) || GASTA[c.tipo] !== undefined;
/** ¿Se puede conectar por ese lado? */
export function conecta({ tipo, rumbo }: Clase, d: Readonly<Vec3>): boolean {
  if (tipo === 'eje') return d[[2, 0, 1][rumbo]!] !== 0;
  const f = frente(tipo === 'molino' || tipo === 'rueda' ? rumbo : 0), igual = (k: 1 | -1) => f.every((v, e) => v === d[e]! * k);
  if (tipo === 'molino') return !igual(1); // adelante giran las aspas
  if (tipo === 'rueda') return igual(1) || igual(-1); // sólo por el eje
  return true;
}

export const FUENTES = new Set<Tipo>(['palanca', 'boton', 'pisador', 'luz', 'paso', 'llenado', 'inversor']);
/** Lo que cambia cuando le llega una señal. A las máquinas las frena. */
export const OYEN = new Set<Tipo>(['lampara', 'puerta', 'compuerta', 'embrague', 'sierra', 'prensa', 'horno', 'taladro', 'tolva', 'cosechadora', 'ordenadora', 'esquiladora']);
export const GUARDAN = new Set<Tipo>(['caja', 'sierra', 'prensa', 'horno', 'taladro', 'cosechadora', 'ordenadora', 'esquiladora']);
