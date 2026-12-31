import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { alcanzar, parable } from '../pueblo/caminos';
import type { Tablero } from './tablero';
import { comarcaEn, type Trama } from './trama';

/** Más o menos dónde va un pendón: el lugar justo se busca al acercarse. `desde` y `hasta`: a cuántos metros de ahí. */
export interface Puesto { zona: string; x: number; z: number; desde: number; hasta: number; /** La altura de la calle ahí, si se sabe: no va ni en un techo ni en una muralla. */ y?: number }
/** Metros entre dos pendones de la misma comarca, y cuántos entran. */
const ENTRE = 42, TOPE = 6;
/** Lo que se entra desde una puntada, y lo que se corre para dejar libre el paso. */
const ADENTRO = 13, COSTADO = 4;
/** Lugares que se tienen que poder caminar alrededor: así no va arriba de un árbol ni de un techo. */
const SUELO = 140;

/** Uno en cada capital, uno en cada pueblo, uno a cada lado de las puntadas y uno en el medio de cada comarca. */
export function puestos(t: Tablero, tr: Trama, puntadas: readonly { x: number; z: number }[], pueblos: readonly Readonly<Vec3>[], sede: (z: string) => Vec3 | null): Puesto[] {
  const l: Puesto[] = [], nombre = (x: number, z: number) => t.zonas[comarcaEn(tr, x, z) - 1]?.id;
  const poner = (x: number, z: number, desde: number, hasta: number, zona = nombre(x, z), y?: number): void => {
    if (!zona) return;
    const suyos = l.filter((p) => p.zona === zona);
    if (suyos.length < TOPE && suyos.every((p) => Math.hypot(p.x - x, p.z - z) > ENTRE)) l.push({ zona, x: Math.round(x), z: Math.round(z), desde, hasta, ...(y === undefined ? {} : { y }) });
  };
  for (const z of t.zonas) if (z.capital) { const s = sede(z.id); if (s) poner(s[0], s[2], 5, 20, z.id, s[1]); }
  for (const p of pueblos) poner(p[0], p[2], 7, 18, undefined, p[1]);
  for (const { x, z } of puntadas) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const a = nombre(x + dx * ADENTRO, z + dz * ADENTRO), b = nombre(x - dx * ADENTRO, z - dz * ADENTRO);
    // Sólo hacia los lados que la puntada une: del otro hay otro reino, o La Costura.
    if (a && a.split(':')[0] !== b?.split(':')[0]) poner(x + dx * ADENTRO + dz * COSTADO, z + dz * ADENTRO + dx * COSTADO, 0, 7);
  }
  t.zonas.forEach((z, i) => { if (!z.capital && tr.fichas[i]![0] !== 0) poner(...tr.fichas[i]!, 0, 12, z.id); });
  return l;
}
/** El lugar justo: al aire libre, en suelo que se camina y donde no construyó nadie. */
export function clavar(m: Mundo, p: Puesto): Vec3 | null {
  for (let r = p.desde; r <= p.hasta; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
    if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
    const x = p.x + a, z = p.z + b, y = m.cima(x, z) + 1;
    if (y <= 0 || (p.y !== undefined && Math.abs(y - p.y) > 2) || !vale(m, [x, y, z])) continue;
    if (alcanzar(m, [x, y, z], SUELO).lugares.length >= SUELO) return [x, y, z];
  }
  return null;
}
/** Sigue sirviendo: nadie construyó encima ni debajo, y alrededor está parejo. */
export const vale = (m: Mundo, [x, y, z]: Readonly<Vec3>): boolean => m.cima(x, z) + 1 === y && parable(m, x, y, z) && !m.liquido(x, y, z) && !m.cambios.get(m.indice(x, y - 1, z)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => Math.abs(m.cima(x + a!, z + b!) + 1 - y) <= 1);
