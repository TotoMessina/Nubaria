import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import { type Casa, reconocer } from '../pueblo/casas';
import { alcanzar, parable } from '../pueblo/caminos';
import type { Medidas } from './reglas';

/** Metros alrededor del trono que son del castillo. */
export const ALCANCE = 32;
/** Bloques seguidos hacia arriba para que sea muralla o torre, columnas de una torre y lo más ancha que puede ser. */
const MURO = 3, TORRE = 7, GRUESA = 4, ANCHA = 9;
/** En cuántas partes se divide el horizonte. */
const RUMBOS = 72;
/** Una columna de la muralla o de una torre, y la altura de su bloque más alto. */
export interface Columna { x: number; z: number; cima: number }
export interface Vista { casa: Casa; medidas: Medidas; muro: Columna[] }
export interface Numeros { trono: number; puerta: number; pendones: ReadonlySet<number> }

/** Mira lo que construyó quien juega alrededor de un trono. Lo que ya estaba en la isla no cuenta. */
export function mirar(m: Mundo, r: Registro, pos: Readonly<Vec3>, n: Numeros): Vista {
  const casa = reconocer(m, [...pos], n.trono, n.puerta), medidas: Medidas = { piso: casa.piso, cerco: 0, torres: 0, almenas: 0, pendones: 0, luces: 0 };
  if (casa.falta === 'cerrar') return { casa, medidas: { ...medidas, piso: 0 }, muro: [] };
  const [px, , pz] = pos, clave = (x: number, z: number) => `${x},${z}`, salon = new Set<string>();
  for (const i of casa.celdas) { const [x, , z] = m.posicion(i); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) salon.add(clave(x + a, z + b)); }
  const columnas = new Map<string, { x: number; z: number; ys: number[] }>();
  for (const [i, b] of m.cambios) {
    if (!b) continue;
    const [x, y, z] = m.posicion(i);
    if (Math.max(Math.abs(x - px), Math.abs(z - pz)) > ALCANCE) continue;
    if (n.pendones.has(b)) medidas.pendones++;
    if ((r.bloques[b]?.luz?.radio ?? 0) >= 8) medidas.luces++;
    const k = clave(x, z);
    if (!r.solidos[b] || salon.has(k)) continue;
    let c = columnas.get(k);
    if (!c) columnas.set(k, (c = { x, z, ys: [] }));
    c.ys.push(y);
  }
  const tramos = new Set<number>(), muros = new Map<string, number>(), altas = new Map<string, { x: number; z: number }>();
  for (const [k, { x, z, ys }] of columnas) {
    ys.sort((a, b) => a - b);
    let largo = 0, mejor = 0, cima = 0;
    ys.forEach((y, i) => { largo = i && y === ys[i - 1]! + 1 ? largo + 1 : 1; if (largo >= mejor) { mejor = largo; cima = y; } });
    if (mejor < MURO) continue;
    muros.set(k, cima);
    if (mejor >= TORRE) altas.set(k, { x, z });
    // Cada columna tapa un pedazo del horizonte, más grande cuanto más cerca está.
    const d = Math.hypot(x - px, z - pz), a = Math.atan2(z - pz, x - px), medio = Math.atan2(0.5, d);
    for (let t = Math.round(((a - medio) / (Math.PI * 2)) * RUMBOS); t <= Math.round(((a + medio) / (Math.PI * 2)) * RUMBOS); t++) tramos.add(((t % RUMBOS) + RUMBOS) % RUMBOS);
  }
  medidas.cerco = tramos.size / RUMBOS;
  for (const [k, cima] of muros) { const [x, z] = k.split(',').map(Number) as [number, number]; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => muros.get(clave(x + a!, z + b!)) === cima - 1)) medidas.almenas++; }
  // Las columnas altas que se tocan son una sola torre; una pared larga y alta no es una torre.
  while (altas.size) {
    const [k0, p0] = altas.entries().next().value!, cola = [p0];
    altas.delete(k0);
    for (const { x, z } of cola) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = clave(x + a, z + b), q = altas.get(k); if (q) { altas.delete(k); cola.push(q); } }
    const ancho = (f: (p: { x: number; z: number }) => number) => { const l = cola.map(f); return Math.max(...l) - Math.min(...l) + 1; };
    if (cola.length >= GRUESA && ancho((p) => p.x) <= ANCHA && ancho((p) => p.z) <= ANCHA) medidas.torres++;
  }
  return { casa, medidas, muro: [...muros].map(([k, cima]) => { const [x, z] = k.split(',').map(Number) as [number, number]; return { x, z, cima }; }) };
}

/** Dónde se paran los guardias: afuera, cerca de la puerta y separados. */
export function puestos(m: Mundo, casa: Casa, cuantos: number): Vec3[] {
  const l: Vec3[] = [];
  for (const [x, y, z] of casa.puertas) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const de: Vec3 = [x + a, y, z + b];
    if (l.length >= cuantos || casa.celdas.has(m.indice(...de)) || !parable(m, ...de)) continue;
    for (const p of alcanzar(m, de, 400).lugares) if (l.length < cuantos && !casa.celdas.has(m.indice(...p)) && Math.hypot(p[0] - x, p[2] - z) >= 1.9 && l.every((q) => Math.hypot(p[0] - q[0], p[2] - q[2]) >= 2.6)) l.push(p);
  }
  return l;
}
