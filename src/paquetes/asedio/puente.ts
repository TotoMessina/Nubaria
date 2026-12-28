import { RUMBOS } from '../../motor/formas';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Registro } from '../../motor/registro';
import type { DefBloque, Vec3 } from '../../motor/tipos';
import { HOJA } from './terreno';

export const PUENTE = 'asedio:puente', TABLON = 'asedio:tablon';
/** Tramos que baja como mucho, y bloques de alto que tapa levantado. */
export const LARGO = 4, ALTO = 3;
export const conRumbo = (id: string, k: number): DefBloque['id'] => (k ? `${id}-${k}` : id) as DefBloque['id'];
export const ejes = (r: Registro): number[] => RUMBOS.map((_, k) => r.num(conRumbo(PUENTE, k)));

/** Los ejes pegados que miran al mismo lado: se mueven juntos. */
export function juntos(m: Mundo, nums: readonly number[], pos: Vec3): Vec3[] {
  const num = m.get(...pos), [x, z] = RUMBOS[nums.indexOf(num)]!, l: Vec3[] = [pos];
  for (const s of [1, -1]) for (let k = 1; k < 8; k++) { const p: Vec3 = [pos[0] + z * k * s, pos[1], pos[2] + x * k * s]; if (m.get(...p) !== num) break; l.push(p); }
  return l;
}
const tramo = ([a, b]: readonly [number, number], [x, y, z]: Vec3, k: number): Vec3 => [x + a * k, y, z + b * k];
const alto = ([x, y, z]: Vec3, k: number): Vec3 => [x, y + k, z];
/** Saca lo que cuelga de un eje, bajo o levantado. */
export function plegar(m: Mundo, tablon: number, hoja: number, rumbo: number, p: Vec3): void {
  for (let k = 1; k <= LARGO; k++) { const q = tramo(RUMBOS[rumbo]!, p, k); if (m.get(...q) !== tablon) break; m.cambiar(...q, 0); }
  for (let k = 1; k <= ALTO; k++) { const q = alto(p, k); if (m.get(...q) === hoja) m.cambiar(...q, 0); }
}
/** Lo levanta si está bajo, y al revés. Devuelve por qué no se pudo, o ''. */
export function mover(m: Mundo, r: Registro, pos: Vec3, ocupa: (p: Vec3) => boolean): string {
  const nums = ejes(r), rumbo = nums.indexOf(m.get(...pos)), l = juntos(m, nums, pos), tablon = r.num(TABLON), hoja = r.num(HOJA), va = RUMBOS[rumbo]!;
  const arriba = l.some((p) => [1, 2, 3].some((k) => m.get(...alto(p, k)) === hoja));
  if (arriba) {
    for (const p of l) plegar(m, tablon, hoja, rumbo, p);
    for (const p of l) for (let k = 1; k <= LARGO; k++) { const q = tramo(va, p, k); if (!m.dentro(...q) || m.get(...q)) break; m.cambiar(...q, tablon); }
    return '';
  }
  const celdas = l.flatMap((p) => [1, 2, 3].map((k) => alto(p, k))), piso = l.flatMap((p) => [1, 2, 3, 4].map((k) => tramo(va, p, k))).filter((q) => m.get(...q) === tablon);
  if (celdas.some(ocupa) || piso.some((q) => ocupa(alto(q, 1)))) return 'No se puede levantar con vos encima.';
  if (l.some((p) => m.get(...alto(p, 1)))) return 'Hay algo en el medio: no se puede levantar.';
  for (const p of l) { plegar(m, tablon, hoja, rumbo, p); for (let k = 1; k <= ALTO; k++) { const q = alto(p, k); if (!m.dentro(...q) || m.get(...q)) break; m.cambiar(...q, hoja); } }
  return '';
}
/** Hacia dónde mira la hoja o el tablón: lo dice el eje del que cuelga. */
export function giroHoja(m: Mundo, r: Registro, [x, y, z]: Vec3): number { const n = ejes(r); for (let k = 1; k <= ALTO; k++) { const i = n.indexOf(m.get(x, y - k, z)); if (i >= 0) return (i * Math.PI) / 2; } return 0; }
export function giroTablon(m: Mundo, r: Registro, [x, y, z]: Vec3): number { const n = ejes(r); for (let i = 0; i < 4; i++) for (let k = 1; k <= LARGO; k++) if (m.get(x - RUMBOS[i]![0] * k, y, z - RUMBOS[i]![1] * k) === n[i]) return (i * Math.PI) / 2; return 0; }
export const usar = (r: Registro) => (j: Juego, pos: Vec3): boolean => {
  if (j.jugador.agachado) return false;
  const malo = mover(j.mundo, r, pos, (p) => j.jugador.ocupa(p));
  if (malo) j.avisar(malo, 2500);
  else for (const [i, tono] of [150, 135, 150, 120].entries()) sonar({ tono, hasta: tono * 0.7, dura: 0.14, onda: 'square', volumen: 0.05, demora: i * 0.11 });
  return true;
};
/** El eje del que cuelga una hoja o un tablón. */
export function ejeDe(m: Mundo, r: Registro, [x, y, z]: Vec3): Vec3 | null {
  const n = ejes(r);
  for (let k = 1; k <= ALTO; k++) if (n.includes(m.get(x, y - k, z))) return [x, y - k, z];
  for (let i = 0; i < 4; i++) for (let k = 1; k <= LARGO; k++) { const p: Vec3 = [x - RUMBOS[i]![0] * k, y, z - RUMBOS[i]![1] * k]; if (m.get(...p) === n[i]) return p; }
  return null;
}
