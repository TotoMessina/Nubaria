import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import type { Cosido } from '../cosido/tejido';
import type { Poblado } from '../vecindad/trazado';
import { SECTORES } from './sectores';
import type { Suelos } from './siembra';

/** De qué bioma es suelo cada bloque, y cuáles son hojas. */
export function conocer(r: Registro): Suelos {
  const de: (string | undefined)[] = [];
  for (const b of r.tierras) if (SECTORES[b.id]) de[r.num(b.suelo.cima)] ??= b.id;
  return { de, hojas: Uint8Array.from(r.bloques, (b) => (b?.follaje === 'hojas' ? 1 : 0)) };
}
/** Ruedos donde no crece nada porque hay otra cosa, en `datos.claros`: los pone quien los necesita. */
export type Claros = readonly (readonly [x: number, z: number, radio: number])[];
/** Metros alrededor de un pueblo y de la casa de quien juega. */
const PUEBLO = 22, CASA = 46;
/** Si un punto está lejos de donde vive gente. `ciudad`: a cuántos metros de una. */
export function abierto(j: Juego, c: Cosido, ciudad: number): (x: number, z: number) => boolean {
  const l: [x: number, z: number, r: number][] = [[c.tela.casa.x, c.tela.casa.z, CASA]], sumar = (p: Vec3, q: number) => l.push([p[0], p[2], q]);
  for (const q of (j.datos.ciudades as Ciudad[] | undefined) ?? []) sumar(q.centro, ciudad);
  for (const q of (j.datos.vecindad as Poblado[] | undefined) ?? []) sumar(q.centro, PUEBLO);
  return (x, z) => l.every(([a, b, q]) => Math.hypot(a - x, b - z) > q);
}
