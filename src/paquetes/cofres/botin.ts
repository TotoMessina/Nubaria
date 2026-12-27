import { crearAzar } from '../../motor/azar';
import type { Registro } from '../../motor/registro';

export const ENGRANAJE = 'cofres:engranaje', LATIDO = 'cofres:latido';
const MAPA = 'estructuras:mapa-tesoro';
type Fila = [id: string, min: number, max: number];

const COMUN: Fila[] = [
  ['base:moneda', 8, 15], ['base:lampara', 2, 3], ['base:tabla', 8, 14], ['base:ladrillo', 6, 10], ['base:nubita', 3, 5],
  ['jardin:baya', 2, 4], ['jardin:compota', 1, 2], ['jardin:semilla-trigo', 3, 5], ['jardin:semilla-papa', 2, 4], ['prisma:cristal', 2, 4], ['hongos:espora', 2, 3],
];
const ESPECIAL: Fila[] = [[LATIDO, 1, 1], [ENGRANAJE, 2, 2], ['base:moneda', 25, 40]];

/** Lo que hay en un cofre. Siempre lo mismo para el mismo cofre del mismo mundo; `orden` es su lugar en la lista. */
export function botin(r: Registro, semilla: number, orden: number, antiguo: boolean): [id: string, cantidad: number][] {
  const azar = crearAzar(semilla ^ Math.imul(orden + 1, 0x9e3779b1)), mazo = COMUN.filter(([id]) => r.existe(id)), filas = antiguo ? [...ESPECIAL] : [];
  // Uno de cada dos trae un engranaje: no depende de la suerte.
  if (!antiguo && orden % 2 === 0) filas.push([ENGRANAJE, 1, 1]);
  for (let k = 0; k < (antiguo ? 1 : 2) && mazo.length; k++) filas.push(...mazo.splice(Math.floor(azar() * mazo.length), 1));
  // Uno de cada cuatro trae además un mapa del tesoro, sin cambiar lo que ya había en los demás.
  if (orden % 4 === 1 && r.existe(MAPA)) filas.push([MAPA, 1, 1]);
  return filas.map(([id, min, max]) => [id, min + Math.floor(azar() * (max - min + 1))]);
}
