import { ALTO, ANCHO, CENTRO, DESDE } from './mundo';
import type { ContextoGeneracion, Vec3 } from './tipos';

export type Poner = (x: number, y: number, z: number, b: number) => void;
/** Un hueco de aire para algo redondo que se suma cuando el mundo ya está hecho. */
export interface Hueco {
  radio: number;
  /** Alto del suelo al que se llega. */
  suelo: number;
  /** Aire alrededor, lo más lejos que puede quedar la orilla del puente y la distancia hasta el fin de la zona. */
  aire: number;
  puente: number;
  margen: number;
  /** Cuántos lugares hacen falta: el primero y los de repuesto. */
  cuantos: number;
}
interface Corriente { x: number; z: number; radio: number }

/** Lugares libres de arriba a abajo, del más cercano a casa al más lejano, cada uno con la orilla de donde sale su puente. */
export function lugaresLibres({ mundo: m, biomas, num, zona: { desde, hasta }, datos, previos }: ContextoGeneracion, { radio, suelo, aire, puente, margen, cuantos }: Hueco): [centro: Vec3, orilla: Vec3 | null][] {
  // En constantes: se leen millones de veces.
  const lado = ANCHO, area = lado * lado, { celdas } = m;
  // Lo más alto de cada columna, y -1 donde no hay nada.
  const alto = new Int16Array(area).fill(-1), d = new Float32Array(area).fill(999), suelos = new Set(biomas.map((b) => num(b.suelo.cima)));
  for (let y = 0, i = 0; y < ALTO; y++) for (let c = 0; c < area; c++, i++) if (celdas[i]) { alto[c] = y; d[c] = 0; }
  for (const { x, z, radio } of [previos.corrientes, datos.corrientes].flatMap((l) => (l as Corriente[] | undefined) ?? []))
    for (let c = Math.floor(z - radio); c <= z + radio; c++) for (let a = Math.floor(x - radio); a <= x + radio; a++) if (m.dentro(a, 0, c)) d[m.columna(a, c)] = 0;
  const ida = [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.41], [1, -1, 1.41]] as const;
  for (const s of [1, -1]) for (let n = 0; n < area; n++) {
    const i = s > 0 ? n : area - 1 - n, x = i % lado, z = Math.floor(i / lado);
    for (const [a, c, k] of ida) { const X = x + a * s, Z = z + c * s; if (X >= 0 && Z >= 0 && X < lado && Z < lado) d[i] = Math.min(d[i]!, d[X + lado * Z]! + k); }
  }
  const orillaDe = (x: number, z: number): Vec3 | null => {
    let mejor = Infinity, o: Vec3 | null = null;
    const R = radio + puente;
    for (let c = Math.max(DESDE, z - R); c <= z + R; c++) for (let a = Math.max(DESDE, x - R); a <= x + R; a++) {
      if (!m.dentro(a, 0, c)) continue;
      const y = alto[m.columna(a, c)]!, k = Math.hypot(a - x, c - z);
      if (y >= 0 && k <= R && k + Math.abs(y - suelo) < mejor && Math.abs(y - suelo) < k - radio - 1 && suelos.has(m.get(a, y, c))) { mejor = k + Math.abs(y - suelo); o = [a, y, c]; }
    }
    return o;
  };
  const libres: [x: number, z: number, lejos: number][] = [], borde = radio + margen;
  for (let z = desde + borde; z < hasta - borde; z++) for (let x = desde + borde; x < hasta - borde; x++) if (d[m.columna(x, z)]! >= radio + aire) libres.push([x, z, Math.hypot(x - CENTRO, z - CENTRO)]);
  libres.sort((a, b) => a[2] - b[2]);
  // Uno que tenga una orilla a mano; si no hay, el más cercano, sin puente.
  const vistos = new Set<string>(), elegidos: [Vec3, Vec3 | null][] = [];
  for (const [x, z] of libres) {
    const k = `${x >> 2},${z >> 2}`;
    if (vistos.has(k) || elegidos.some(([c]) => Math.hypot(c[0] - x, c[2] - z) < radio * 2 + aire)) continue;
    vistos.add(k);
    const orilla = orillaDe(x, z);
    if (orilla) elegidos.push([[x, suelo, z], orilla]);
    if (elegidos.length === cuantos) break;
  }
  return elegidos.length || !libres[0] ? elegidos : [[[libres[0][0], suelo, libres[0][1]], null]];
}

/** Tablas desde la orilla hasta el suelo del lugar. Sólo ocupa aire. */
export function tenderPuente(ver: (x: number, y: number, z: number) => number, poner: Poner, [cx, cy, cz]: Vec3, [ox, oy, oz]: Vec3, tabla: number): void {
  const l = Math.hypot(ox - cx, oz - cz), dx = (cx - ox) / l, dz = (cz - oz) / l, hechas = new Set<string>();
  // Hasta dónde llega de verdad la isla en esa dirección.
  let largo = 1;
  while (largo < l && !ver(Math.round(ox + dx * largo), cy, Math.round(oz + dz * largo))) largo += 0.25;
  largo = Math.max(largo, Math.abs(cy - oy) + 1.5);
  for (let t = 0; t <= largo + 0.5; t += 0.25) for (const s of [0, -1, 1]) {
    const x = Math.round(ox + dx * t - dz * s), z = Math.round(oz + dz * t + dx * s), y = Math.round(oy + (cy - oy) * Math.min(1, Math.max(0, (t - 0.5) / (largo - 1)))), k = `${x},${z}`;
    if (hechas.has(k)) continue;
    hechas.add(k);
    if (!ver(x, y, z) && !ver(x, y + 1, z)) poner(x, y, z, tabla);
  }
}
