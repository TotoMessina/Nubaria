import { ANCHO, LUZ_FUERTE, type Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Lo más grande que puede ser una casa, en bloques de aire; el piso mínimo, y cuánto piso necesita cada cama. */
export const MAXIMO = 500, PISO_MINIMO = 6, PISO_POR_CAMA = 4;
const LADOS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] as const;

export type Falta = 'cerrar' | 'puerta' | 'piso' | 'luz';
export interface Casa {
  /** Lo primero que le falta para ser una casa; null si está lista. */
  falta: Falta | null;
  /** Por dónde está abierta, si se sabe. */
  fuga: Vec3 | null;
  /** Celdas de adentro. */
  celdas: Set<number>;
  piso: number;
  camas: Vec3[];
  puertas: Vec3[];
}

/** Recorre el aire desde una cama hasta las paredes. Una puerta cierra su celda y la de arriba. */
export function reconocer(m: Mundo, [x0, y0, z0]: Vec3, cama: number, puerta: number): Casa {
  const casa: Casa = { falta: null, fuga: null, celdas: new Set([m.indice(x0, y0, z0)]), piso: 0, camas: [], puertas: [] }, cola: Vec3[] = [[x0, y0, z0]], puertas = new Set<string>();
  let luz = false;
  const alumbra = (p: Vec3) => (m.luces.get(m.indice(...p))?.radio ?? 0) >= LUZ_FUERTE;
  for (let i = 0; i < cola.length; i++) {
    const p = cola[i]!, [x, y, z] = p;
    if (y > m.techo[x + ANCHO * z]! || !m.dentro(x, y + 1, z)) { casa.falta = 'cerrar'; casa.fuga = p; return casa; }
    if (cola.length > MAXIMO) { casa.falta = 'cerrar'; return casa; }
    if (m.solido(x, y - 1, z)) casa.piso++;
    if (m.get(x, y, z) === cama) casa.camas.push(p);
    luz ||= alumbra(p);
    for (const [dx, dy, dz] of LADOS) {
      const q: Vec3 = [x + dx, y + dy, z + dz], c = m.indice(...q);
      if (!m.dentro(...q) || casa.celdas.has(c)) continue;
      // Una lámpara puesta en la pared o en el techo también cuenta.
      if (m.solido(...q)) { luz ||= alumbra(q); continue; }
      const baja: Vec3 | null = m.get(...q) === puerta ? q : m.get(q[0], q[1] - 1, q[2]) === puerta ? [q[0], q[1] - 1, q[2]] : null;
      if (baja) { if (!puertas.has(baja.join())) { puertas.add(baja.join()); casa.puertas.push(baja); } continue; }
      casa.celdas.add(c);
      cola.push(q);
    }
  }
  casa.falta = !casa.puertas.length ? 'puerta' : casa.piso < PISO_MINIMO || casa.piso < casa.camas.length * PISO_POR_CAMA ? 'piso' : !luz ? 'luz' : null;
  return casa;
}

const RUMBOS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
/** Hacia dónde van los pies de una cama: donde haya lugar, y con la cabecera contra una pared si se puede. En radianes, 0 es +z. */
export function rumboCama(m: Mundo, [x, y, z]: Vec3): number {
  let mejor = 0, puntos = -1;
  RUMBOS.forEach(([dx, dz], i) => {
    const libre = !m.solido(x + dx, y, z + dz), vacio = !m.get(x + dx, y, z + dz), p = (libre ? 4 : 0) + (vacio ? 1 : 0) + (m.solido(x - dx, y, z - dz) ? 2 : 0);
    if (p > puntos) { puntos = p; mejor = i; }
  });
  return Math.atan2(RUMBOS[mejor]![0], RUMBOS[mejor]![1]);
}
/** La puerta se alinea con las paredes que tiene a los costados. */
export function rumboPuerta(m: Mundo, [x, y, z]: Vec3): number {
  const n = (dx: number, dz: number) => [0, 1].reduce((s, k) => s + Number(m.solido(x + dx, y + k, z + dz)) + Number(m.solido(x - dx, y + k, z - dz)), 0);
  return n(0, 1) > n(1, 0) ? Math.PI / 2 : 0;
}
