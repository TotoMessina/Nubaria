import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Todos los modelos miran hacia +z: ese es el rumbo 0. */
const RUMBOS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
const angulo = ([dx, dz]: readonly [number, number]) => Math.atan2(dx, dz);

/** Con la espalda contra una pared y el frente libre, si se puede. */
export function rumboFrente(m: Mundo, [x, y, z]: Vec3): number {
  let mejor: readonly [number, number] = RUMBOS[0], puntos = -1;
  for (const r of RUMBOS) {
    const p = (m.cubo(x - r[0], y, z - r[1]) ? 4 : m.solido(x - r[0], y, z - r[1]) ? 1 : 0) + (m.solido(x + r[0], y, z + r[1]) ? 0 : 2);
    if (p > puntos) { puntos = p; mejor = r; }
  }
  return angulo(mejor);
}
/** Una silla mira a la mesa que tenga al lado, o al fuego si está a menos de cuatro bloques; si no, da la espalda a la pared. */
export function rumboSilla(m: Mundo, pos: Vec3, mesa: number, fuego: number): number {
  const hay = (num: number, lejos: number) => RUMBOS.find(([dx, dz]) => {
    for (let k = 1; k <= lejos; k++) { const x = pos[0] + dx * k, z = pos[2] + dz * k; if (m.get(x, pos[1], z) === num) return true; if (m.solido(x, pos[1], z)) return false; }
    return false;
  });
  const r = hay(mesa, 1) ?? hay(fuego, 3);
  return r ? angulo(r) : rumboFrente(m, pos);
}
/** Una ventana sigue la línea de la pared. */
export function rumboVentana(m: Mundo, [x, y, z]: Vec3): number {
  const n = (dx: number, dz: number) => Number(m.solido(x + dx, y, z + dz)) + Number(m.solido(x - dx, y, z - dz));
  return n(0, 1) > n(1, 0) ? Math.PI / 2 : 0;
}
