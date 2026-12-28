import { crearAzar, hashTexto } from '../../motor/azar';
import { ALTO, ANCHO, DESDE, HASTA, type Mundo, type Zona } from '../../motor/mundo';
import type { ContextoGeneracion, Vec3 } from '../../motor/tipos';
import type { Corriente } from '../corrientes/trazado';
import { abandonada } from './abandonada';
import { mazmorra } from './mazmorra';
import { mina } from './mina';
import { type Cual, type Estructura, Plano, RADIO } from './plano';
import { templo } from './templo';

/** La fortaleza no va acá: la levanta el paquete `brasas` en su dimensión. */
const HACER: Record<Exclude<Cual, 'fortaleza'>, (p: Plano) => Estructura> = { mina, abandonada, templo, mazmorra };
/** Aire hasta la isla más cercana, lo mínimo que se acepta, y aire hasta el fin del mundo. */
const AIRE = 6, JUSTO = 3, MARGEN = 5;
/** Alturas del suelo donde entra todo, por abajo y por arriba. */
const BAJO = 28, ALTURA = 40;
/** Las corrientes del centro, que al hacer el borde ya no están en `datos`. */
const delCentro = new WeakMap<Mundo, Corriente[]>();

/** Va última de todas, en el aire que quedó libre: no cambia nada de lo que ya había. */
export function levantar(ctx: ContextoGeneracion, existe: (id: string) => boolean): void {
  const { mundo: m, datos, lejos, vecinas, semilla, cosido } = ctx, corrientes = (datos.corrientes as Corriente[] | undefined) ?? [];
  if (!lejos && !vecinas.length && !cosido) { delCentro.set(m, corrientes); return; }
  const aire = distancias(m, [...corrientes, ...(delCentro.get(m) ?? [])]), suelos = tierras(ctx), hechas: Estructura[] = [];
  const orden = Object.keys(HACER) as (keyof typeof HACER)[];
  for (let i = orden.length - 1; i > 0; i--) { const k = Math.floor(ctx.azar() * (i + 1)); [orden[i], orden[k]] = [orden[k]!, orden[i]!]; }
  for (const id of orden) {
    const s = sitio(m, aire, suelos, ctx.zona);
    if (!s) break;
    const p = new Plano(ctx, id, s.x, s.y, s.z, crearAzar(semilla ^ hashTexto(`estructura/${id}`)), existe);
    p.isla(s.cima, suelos.get(s.cima)!, id === 'mazmorra');
    HACER[id](p);
    if (s.puente) puente(p, s.puente);
    hechas.push(p.terminar());
    ocupar(aire, s.x, s.z);
  }
  datos.estructuras = hechas;
}

/** Bloques que son suelo de alguna isla, con lo que va debajo de cada uno. */
function tierras({ biomas, num }: ContextoGeneracion): Map<number, number> {
  const l = new Map<number, number>();
  for (const { suelo } of biomas) l.set(num(suelo.cima), num(suelo.relleno));
  return l;
}

/** Metros desde cada columna hasta la más cercana que tenga algo. */
function distancias(m: Mundo, corrientes: Corriente[]): Float32Array {
  const d = new Float32Array(ANCHO * ANCHO).fill(999);
  for (let z = DESDE; z < HASTA; z++) for (let x = DESDE; x < HASTA; x++) for (let y = ALTO - 1; y >= 0; y--) if (m.celdas[m.indice(x, y, z)]) { d[m.columna(x, z)] = 0; break; }
  for (const { x, z, radio } of corrientes) for (let c = Math.floor(z - radio); c <= z + radio; c++) for (let a = Math.floor(x - radio); a <= x + radio; a++) if (m.dentro(a, 0, c)) d[m.columna(a, c)] = 0;
  const pasar = (desde: number, paso: number, l: readonly (readonly [number, number, number])[]) => {
    for (let n = 0; n < ANCHO * ANCHO; n++) {
      const i = desde + n * paso, x = i % ANCHO, z = Math.floor(i / ANCHO);
      for (const [a, c, k] of l) { const X = x + a, Z = z + c; if (X >= 0 && Z >= 0 && X < ANCHO && Z < ANCHO) d[i] = Math.min(d[i]!, d[X + ANCHO * Z]! + k); }
    }
  };
  pasar(0, 1, [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.41], [1, -1, 1.41]]);
  pasar(ANCHO * ANCHO - 1, -1, [[1, 0, 1], [0, 1, 1], [1, 1, 1.41], [-1, 1, 1.41]]);
  return d;
}
function ocupar(d: Float32Array, x: number, z: number): void {
  for (let c = 0; c < ANCHO; c++) for (let a = 0; a < ANCHO; a++) { const i = a + ANCHO * c; d[i] = Math.min(d[i]!, Math.max(0, Math.hypot(a + DESDE - x, c + DESDE - z) - RADIO)); }
}

interface Orilla { x: number; y: number; z: number }
interface Sitio { x: number; y: number; z: number; cima: number; puente: Orilla | null }
/** El hueco más grande, corrido hasta dejarlo cerca de una orilla desde donde se pueda tender un puente. */
function sitio(m: Mundo, aire: Float32Array, suelos: Map<number, number>, { desde, hasta }: Zona): Sitio | null {
  let mejor = 0, x = 0, z = 0;
  const borde = RADIO + MARGEN;
  for (let c = desde + borde; c < hasta - borde; c++) for (let a = desde + borde; a < hasta - borde; a++) { const d = aire[m.columna(a, c)]!; if (d > mejor) { mejor = d; x = a; z = c; } }
  if (mejor < RADIO + JUSTO) return null;
  const R = Math.ceil(mejor + 9);
  let orilla: (Orilla & { cima: number }) | null = null, costo = Infinity;
  for (let c = z - R; c <= z + R; c++) for (let a = x - R; a <= x + R; a++) {
    const lejos = Math.hypot(a - x, c - z);
    if (lejos > R || !m.dentro(a, 0, c)) continue;
    let y = ALTO - 1;
    while (y >= 0 && !m.celdas[m.indice(a, y, c)]) y--;
    const cima = m.get(a, y, c);
    if (y < 0 || !suelos.has(cima)) continue;
    const falta = Math.max(BAJO - y, y - ALTURA, 0), k = lejos + falta * 3;
    if (falta < lejos - RADIO - 1 && k < costo) { costo = k; orilla = { x: a, y, z: c, cima }; }
  }
  if (!orilla) return { x, y: 32, z, cima: suelos.keys().next().value!, puente: null };
  const lejos = Math.hypot(orilla.x - x, orilla.z - z), y = Math.max(BAJO, Math.min(ALTURA, orilla.y));
  // Se acerca, pero sin salirse del hueco ni dejar un puente imposible de subir.
  const corre = Math.max(0, Math.min(mejor - RADIO - AIRE, lejos - RADIO - 2 - Math.abs(y - orilla.y))) / lejos;
  const en = (v: number, a: number) => Math.max(desde + borde, Math.min(hasta - borde - 1, Math.round(v + (a - v) * corre)));
  return { x: en(x, orilla.x), y, z: en(z, orilla.z), cima: orilla.cima, puente: orilla };
}

/** Tablas desde la orilla vecina hasta el suelo de la isla, con una antorcha en cada punta. */
function puente(p: Plano, o: Orilla): void {
  const ox = o.x - p.x, oy = o.y - p.y, oz = o.z - p.z, l = Math.hypot(ox, oz), hasta = l - RADIO + 5, dx = -ox / l, dz = -oz / l, tabla = p.num('base:tabla');
  // Hasta dónde llega de verdad la isla en esa dirección.
  let largo = 0;
  while (largo < hasta && !p.obra.get(p.m.indice(...p.en(Math.round(ox + dx * largo), 0, Math.round(oz + dz * largo))))) largo += 0.25;
  largo = Math.max(largo, Math.abs(oy) + 1);
  const columnas = new Set<string>();
  for (let t = 0; t <= largo + 0.5; t += 0.25) for (const s of [-1, 0, 1]) {
    const x = Math.round(ox + dx * t - dz * s), z = Math.round(oz + dz * t + dx * s), y = Math.round(oy * (1 - Math.min(1, Math.max(0, (t - 0.5) / Math.max(0.5, largo - 1)))));
    if (columnas.has(`${x},${z}`)) continue;
    columnas.add(`${x},${z}`);
    if (!p.ver(x, y, z) && !p.ver(x, y + 1, z)) p.poner(x, y, z, tabla);
  }
  p.e.entrada = [o.x, o.y + 1, o.z];
  for (const [t, y] of [[-1, oy], [largo + 1.5, 0]] as const) p.antorcha(Math.round(ox + dx * t - dz * 2), y + 1, Math.round(oz + dz * t + dx * 2));
}

/* ---- Partidas de antes ---- */
/** ¿Hay algo hecho por quien juega donde va este lugar? */
export function pisada(m: Mundo, e: Estructura): boolean {
  const suyas = new Set(e.antes.map(([i]) => i)), [x, , z] = e.centro;
  for (const i of m.cambios.keys()) { if (suyas.has(i)) return true; const [a, , c] = m.posicion(i); if (Math.hypot(a - x, c - z) < RADIO + 2) return true; }
  return false;
}
/** Deja todo como era, sin tocar lo que ya se cambió. */
export function quitar(m: Mundo, e: Estructura): void { for (const [i, b] of e.antes) if (!m.cambios.has(i)) { m.cambiar(...m.posicion(i), b); m.cambios.delete(i); } }
/** Celda libre y con piso para un cuerpo, cerca de un punto. */
export function lugarCerca(m: Mundo, [x, y, z]: Vec3, lejos: number, alto = 2, azar: () => number = Math.random): Vec3 | null {
  for (let k = 0; k < 24; k++) {
    const a = x + Math.round((azar() * 2 - 1) * lejos), c = z + Math.round((azar() * 2 - 1) * lejos);
    if (a === x && c === z) continue;
    for (const b of [y, y - 1, y + 1]) if (m.solido(a, b - 1, c) && Array.from({ length: alto }, (_, h) => h).every((h) => !m.solido(a, b + h, c))) return [a + 0.5, b, c + 0.5];
  }
  return null;
}
