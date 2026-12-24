import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

export type Paso = [pos: Vec3, id: string];
/** Lo más largo que hace un puente de una vez, y de qué lo hace: usa lo que más haya. */
export const LARGO = 28;
export const MATERIALES = ['base:tabla', 'base:tronco', 'base:pizarra', 'base:ladrillo', 'base:arcilla'];

/** El punto cardinal hacia el que se mira. */
export function frente(yaw: number): [dx: number, dz: number] {
  const x = Math.sin(yaw), z = -Math.cos(yaw);
  return Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z) || -1];
}

/**
 * Un puente de dos de ancho, a la altura del piso, desde el borde que haya adelante hasta la primera tierra firme.
 * `pies` es la celda donde está parado quien juega. `llega` es false si no se ve la otra orilla. null si no hay borde cerca o algo tapa.
 */
export function puente(m: Mundo, [x, y, z]: Vec3, [dx, dz]: readonly [number, number], id: string): { pasos: Paso[]; llega: boolean } | null {
  const en = (k: number, lado: number, alto: number): Vec3 => [x + dx * k - dz * lado, y + alto, z + dz * k + dx * lado], solido = (k: number, alto: number) => m.solido(...en(k, 0, alto));
  let k = 1;
  while (k <= 6 && solido(k, -1) && !solido(k, 0)) k++;
  // Un escalón hacia abajo no es un borde: por ahí se sigue a pie.
  if (k > 6 || solido(k, 0) || solido(k, -2)) return null;
  const pasos: Paso[] = [];
  for (let n = 0; n < LARGO; n++, k++) {
    if (!m.dentro(...en(k, 0, -1)) || solido(k, 0) || solido(k, 1)) return pasos.length ? { pasos, llega: solido(k, 0) && !solido(k, 1) } : null;
    if (solido(k, -1) || (n > 1 && solido(k, -2))) return { pasos, llega: true };
    for (const lado of [0, 1]) if (!m.get(...en(k, lado, -1))) pasos.push([en(k, lado, -1), id]);
  }
  return { pasos, llega: false };
}

/** Un refugio de tres por tres por dentro, con techo, y con puerta y lámpara si hay. null si no entra. */
export function refugio(m: Mundo, [x, y, z]: Vec3, [dx, dz]: readonly [number, number], de: { pared: string; puerta: string | null; lampara: string | null }): Paso[] | null {
  const cx = x + dx * 4, cz = z + dz * 4, piso: Paso[] = [], paredes: Paso[] = [], techo: Paso[] = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    const px = cx + a, pz = cz + b, borde = Math.abs(a) === 2 || Math.abs(b) === 2, entrada = a === -dx * 2 && b === -dz * 2;
    if (!m.dentro(px, y + 3, pz)) return null;
    for (let h = 0; h <= 2; h++) if (m.solido(px, y + h, pz) || m.liquido(px, y + h, pz)) return null;
    if (!m.solido(px, y - 1, pz)) piso.push([[px, y - 1, pz], de.pared]);
    if (borde && !entrada) paredes.push([[px, y, pz], de.pared], [[px, y + 1, pz], de.pared]);
    techo.push([[px, y + 2, pz], de.pared]);
  }
  // Sobre el vacío no se apoya nada: hace falta que al menos la mitad tenga suelo.
  if (piso.length > 12) return null;
  paredes.sort((p, q) => p[0][1] - q[0][1]);
  return [...piso, ...(de.lampara ? [[[cx + dx + dz, y, cz + dz + dx], de.lampara] as Paso] : []), ...paredes, ...techo, ...(de.puerta ? [[[cx - dx * 2, y, cz - dz * 2], de.puerta] as Paso] : [])];
}
/** Cuánto lleva de cada cosa. */
export const cuenta = (l: readonly Paso[]): Record<string, number> => { const c: Record<string, number> = {}; for (const [, id] of l) c[id] = (c[id] ?? 0) + 1; return c; };
