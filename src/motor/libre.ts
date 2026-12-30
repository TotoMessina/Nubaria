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

/** Metros hasta la columna más cercana que esté en cero, en una grilla cuadrada. Pasa una vez de ida y otra de vuelta. */
export function alejar(d: Float32Array, lado: number): void {
  for (let z = 0, i = 0; z < lado; z++) for (let x = 0; x < lado; x++, i++) {
    let v = d[i]!;
    if (!v) continue;
    if (x) v = Math.min(v, d[i - 1]! + 1);
    if (z) { v = Math.min(v, d[i - lado]! + 1); if (x) v = Math.min(v, d[i - lado - 1]! + 1.41); if (x < lado - 1) v = Math.min(v, d[i - lado + 1]! + 1.41); }
    d[i] = v;
  }
  for (let z = lado - 1, i = lado * lado - 1; z >= 0; z--) for (let x = lado - 1; x >= 0; x--, i--) {
    let v = d[i]!;
    if (!v) continue;
    if (x < lado - 1) v = Math.min(v, d[i + 1]! + 1);
    if (z < lado - 1) { v = Math.min(v, d[i + lado]! + 1); if (x < lado - 1) v = Math.min(v, d[i + lado + 1]! + 1.41); if (x) v = Math.min(v, d[i + lado - 1]! + 1.41); }
    d[i] = v;
  }
}

/** Lugares libres de arriba a abajo, del más cercano a casa al más lejano, cada uno con la orilla de donde sale su puente. */
export function lugaresLibres({ mundo: m, biomas, num, zona: { desde, hasta }, datos, previos }: ContextoGeneracion, { radio, suelo, aire, puente, margen, cuantos }: Hueco): [centro: Vec3, orilla: Vec3 | null][] {
  // En constantes: se leen millones de veces.
  const lado = ANCHO, area = lado * lado, { celdas, pares } = m;
  // Lo más alto de cada columna, y -1 donde no hay nada.
  const alto = new Int16Array(area).fill(-1), d = new Float32Array(area).fill(999), suelos = new Set(biomas.map((b) => num(b.suelo.cima)));
  for (let c = 0; c < area; c++) for (let pie = c * ALTO, q = (pie + ALTO) / 2 - 1; q >= pie / 2; q--) if (pares[q]) { alto[c] = q * 2 - pie + (celdas[q * 2 + 1] ? 1 : 0); d[c] = 0; break; }
  for (const { x, z, radio } of [previos.corrientes, datos.corrientes].flatMap((l) => (l as Corriente[] | undefined) ?? []))
    for (let c = Math.floor(z - radio); c <= z + radio; c++) for (let a = Math.floor(x - radio); a <= x + radio; a++) if (m.dentro(a, 0, c)) d[m.columna(a, c)] = 0;
  alejar(d, lado);
  // Dónde hay suelo del que pueda salir un puente.
  const orillas = new Uint8Array(area);
  for (let c = 0; c < area; c++) if (alto[c]! >= 0 && suelos.has(celdas[c * ALTO + alto[c]!]!)) orillas[c] = 1;
  const orillaDe = (x: number, z: number): Vec3 | null => {
    let mejor = Infinity, o: Vec3 | null = null;
    const R = radio + puente;
    for (let c = Math.max(DESDE, z - R); c <= z + R; c++) for (let a = Math.max(DESDE, x - R); a <= x + R; a++) {
      const q = a - DESDE + lado * (c - DESDE);
      if (!orillas[q] || !m.dentro(a, 0, c)) continue;
      const y = alto[q]!, k = Math.hypot(a - x, c - z);
      if (k <= R && k + Math.abs(y - suelo) < mejor && Math.abs(y - suelo) < k - radio - 1) { mejor = k + Math.abs(y - suelo); o = [a, y, c]; }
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
