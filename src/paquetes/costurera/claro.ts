import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Cosido } from '../cosido/tejido';
import { alcanzar, celdaDe, parable } from '../pueblo/caminos';

/** Un claro listo: se llega a pie a todos los puestos. */
export interface Claro { centro: Vec3; /** Dónde se para cada señor, en ronda. */ puestos: Vec3[]; /** Donde espera la Costurera. */ suya: Vec3 }
/** Metros del medio a cada puesto y hasta donde se mira, según cuántos sean; y a cuánto de Retal se busca. */
const rondaDe = (n: number): readonly [ronda: number, ancho: number] => (n > 8 ? [8, 10.5] : [6.5, 9]), DESDE = 14, HASTA = 135;
/** Los lugares para los que se midió `EXIGE`: con una ronda más grande hacen falta más. */
const AREA = 81;
/** Primero se busca bien parejo; si no hay, con más lomas. */
const EXIGE = [{ lugares: 215, alto: 2 }, { lugares: 180, alto: 4 }, { lugares: 140, alto: 7 }] as const;
const plano = (a: Readonly<Vec3>, x: number, z: number) => Math.hypot(a[0] - x, a[2] - z);

/** Mira si en ese lugar entra la ronda, sin cambiar ningún bloque. */
export function medir(m: Mundo, centro: Readonly<Vec3>, n = 8, exige: (typeof EXIGE)[number] = EXIGE[2]): Claro | null {
  const [RONDA, ANCHO] = rondaDe(n), de = celdaDe(m, [centro[0] + 0.5, centro[1], centro[2] + 0.5]), abierto = (x: number, y: number, z: number) => m.techo[m.columna(x, z)]! < y;
  // La aguja es alta: arriba no puede haber nada.
  if (!de || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !abierto(de[0] + a!, de[1] + 2, de[2] + b!))) return null;
  const l = alcanzar(m, de, 900, undefined, (x, y, z) => Math.hypot(x - de[0], z - de[2]) > ANCHO || m.cerca(x, y - 1, z)).lugares.filter((p) => abierto(...p) && !m.liquido(...p));
  if (l.length < (exige.lugares * ANCHO ** 2) / AREA) return null;
  const cerca = (x: number, z: number): Vec3 | null => { let mejor: Vec3 | null = null, d = 1.7; for (const p of l) { const e = plano(p, x, z); if (e < d) { d = e; mejor = p; } } return mejor; };
  const puestos = Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * Math.PI * 2; return cerca(de[0] + Math.cos(a) * RONDA, de[2] + Math.sin(a) * RONDA); }), suya = cerca(de[0], de[2] + 2.6);
  if (!suya || puestos.some((p) => !p)) return null;
  const altos = [...(puestos as Vec3[]), suya, de].map((p) => p[1]);
  return Math.max(...altos) - Math.min(...altos) > exige.alto ? null : { centro: de, puestos: puestos as Vec3[], suya };
}
/** El claro más cercano a Retal, sin salir de La Costura. `evita` dice dónde no: pueblos y lo que construyó quien juega. */
export function buscar(m: Mundo, c: Cosido, [x0, , z0]: Readonly<Vec3>, evita: (x: number, z: number) => boolean, n = 8): Claro | null {
  const sitios: Vec3[] = [], [, ANCHO] = rondaDe(n);
  for (let d = DESDE; d <= HASTA; d += 3) for (let k = 0, v = Math.round((d * 6.3) / 4); k < v; k++) {
    const a = (k / v) * Math.PI * 2 + d, x = Math.round(x0 + Math.cos(a) * d), z = Math.round(z0 + Math.sin(a) * d), p = c.tela.en(x, z);
    if (p.dominio.id !== 'costura' || p.borde < ANCHO + 1 || evita(x, z)) continue;
    const y = m.cima(x, z);
    if (y >= 0) sitios.push([x, y + 1, z]);
  }
  for (const exige of EXIGE) for (const s of sitios) { const q = medir(m, s, n, exige); if (q) return q; }
  return null;
}
/** Donde alguien puede pararse, en ese lugar o lo más cerca posible. */
export function pieCerca(m: Mundo, [x, y, z]: Readonly<Vec3>): Vec3 | null {
  let mejor: Vec3 | null = null, d = Infinity;
  for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) for (const h of [0, 1, -1]) { const e = Math.hypot(a, b) + Math.abs(h) * 0.5; if (e < d && parable(m, x + a, y + h, z + b)) { d = e; mejor = [x + a, y + h, z + b]; } }
  return mejor;
}
