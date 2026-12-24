import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Un bit por lado: +x, −x, +z y −z. */
export const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Hacia qué lados se une una cerca: otras cercas, portones y paredes. */
export const uniones = (m: Mundo, [x, y, z]: Vec3, porton: number): number =>
  LADOS.reduce((n, [dx, dz], i) => n + (m.cerca(x + dx, y, z + dz) || m.cubo(x + dx, y, z + dz) || m.get(x + dx, y, z + dz) === porton ? 1 << i : 0), 0);
/** El portón sigue la línea de lo que tiene a los costados. */
export function rumboPorton(m: Mundo, [x, y, z]: Vec3): number {
  const n = (dx: number, dz: number) => Number(m.solido(x + dx, y, z + dz)) + Number(m.solido(x - dx, y, z - dz));
  return n(0, 1) > n(1, 0) ? Math.PI / 2 : 0;
}
