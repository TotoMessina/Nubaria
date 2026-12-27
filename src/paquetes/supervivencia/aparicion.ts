import { choca } from '../../motor/fisica';
import type { Registro } from '../../motor/registro';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Clase } from './monstruo';

/** Metros a los que aparecen: ni encima ni donde no se los va a ver. */
const CERCA = 8, LEJOS = 21, INTENTOS = 40;
/** Bloques de tierra encima para contar como bajo tierra, y desde los que ya es lo hondo. */
export const BAJO_TIERRA = 5, HONDO = 9;
/** Hasta dónde se busca un techo. */
const TECHO = 9;

export interface Sitio { pos: Vec3; /** Bloques bajo la superficie; 0 es al aire libre. */ hondo: number }

/** Cuánto hay hasta la superficie, o 0 si está a cielo abierto o el techo no es de una cueva. */
export function hondura(m: Mundo, x: number, y: number, z: number): number {
  if (!m.dentro(x, y, z)) return 0;
  // En una dimensión con techo todo es adentro, pero sin gólems.
  if (m.techado) return HONDO - 1;
  const h = m.cielo[m.columna(x, z)]! - y;
  if (h < BAJO_TIERRA) return 0;
  for (let k = 1; k <= TECHO; k++) if (m.solido(x, y + k, z)) return h;
  return 0;
}

/** Un lugar oscuro, con piso que nadie construyó, cerca de quien juega. Afuera, sólo de noche. */
export function buscarSitio(m: Mundo, r: Registro, [px, py, pz]: Vec3, noche: boolean, azar: () => number = Math.random): Sitio | null {
  for (let n = 0; n < INTENTOS; n++) {
    const a = azar() * Math.PI * 2, d = CERCA + azar() * (LEJOS - CERCA), x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
    for (let y = Math.floor(py) + 5; y >= Math.max(1, py - 8); y--) {
      if (!m.dentro(x, y, z) || !m.solido(x, y - 1, z) || m.solido(x, y, z)) continue;
      const piso = r.bloques[m.get(x, y - 1, z)], hondo = hondura(m, x, y, z), abierto = y > m.cielo[m.columna(x, z)]!;
      if (!piso || m.cambios.has(m.indice(x, y - 1, z)) || !(hondo ? piso.pisada === 'dura' : abierto && noche && piso.pisada !== 'madera')) continue;
      const pos: Vec3 = [x + 0.5, y, z + 0.5];
      if (m.liquido(x, y, z) || choca(m, ...pos, 0.43, 1.95) || m.luzFuerte(pos, 1)) continue;
      return { pos, hondo };
    }
  }
  return null;
}
/** Cuanto más hondo, peor. */
export function quien(hondo: number, azar: () => number = Math.random): Clase {
  const n = azar();
  return hondo >= HONDO && n < 0.35 ? 'golem' : n < 0.65 ? 'errante' : 'esqueleto';
}
