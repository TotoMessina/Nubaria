import type { Vec3 } from '../../motor/tipos';
import { COMIDA, meter, porciones, sacar, total, type Cosas } from './economia';

/** Lo que cuesta abrir una ruta, en soles, y las cosas que entran en cada viaje. */
export const ABRIR = 20, BODEGA = 24;
/** Segundos amarrado en cada muelle, metros por segundo y segundos que suman subir y bajar. */
const ESPERA = 12, RAPIDEZ = 6, MANIOBRA = 6;
/** Días de comida que no se mandan nunca. */
const RESERVA = 2;
/** Metros sobre lo más alto que cruza, y altura a la que queda amarrado sobre el muelle. */
const AIRE = 4, AMARRE = 2.3;

/** Un barco de carga que va y viene entre dos pueblos. */
export interface Ruta {
  a: number;
  b: number;
  /** Qué se manda desde cada pueblo. */
  manda: Record<number, string[]>;
  /** De qué pueblo salió, o en cuál está amarrado. */
  desde: number;
  /** Segundos de espera o de vuelo, según `vuela`. */
  t: number;
  vuela: boolean;
  bodega: Cosas;
}
export interface Puerto { deposito: Cosas; cupo: number; vecinos: number }

export const rutaNueva = (a: number, b: number): Ruta => ({ a, b, manda: { [a]: [], [b]: [] }, desde: a, t: 0, vuela: false, bodega: {} });
export const destino = (x: Ruta): number => (x.desde === x.a ? x.b : x.a);
export const entre = (rutas: readonly Ruta[], a: number, b: number): Ruta | undefined => rutas.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
export const duracion = (metros: number): number => metros / RAPIDEZ + MANIOBRA;

/** Llena la bodega con lo elegido, repartido parejo, sin tocar la comida de dos días. */
export function cargar(x: Ruta, p: Puerto): void {
  const elegidos = x.manda[x.desde] ?? [];
  for (let sigue = true; sigue && total(x.bodega) < BODEGA;) {
    sigue = false;
    for (const id of elegidos) {
      if (total(x.bodega) >= BODEGA || !(p.deposito[id]! > 0)) continue;
      if (COMIDA[id] && porciones(p.deposito) - COMIDA[id]! < p.vecinos * RESERVA) continue;
      sacar(p.deposito, { [id]: 1 });
      meter(x.bodega, { [id]: 1 });
      sigue = true;
    }
  }
}
/** Deja lo que entre. Lo demás se queda a bordo. */
export function descargar(x: Ruta, p: Puerto): number {
  let dejo = 0;
  for (const [id, k] of Object.entries(x.bodega)) {
    const n = Math.min(k, p.cupo - total(p.deposito));
    if (n <= 0) break;
    sacar(x.bodega, { [id]: n });
    meter(p.deposito, { [id]: n });
    dejo += n;
  }
  return dejo;
}

/** Avanza el barco. Si falta un muelle, espera amarrado. Devuelve lo que pasó. */
export function avanzar(x: Ruta, dt: number, metros: number, puerto: (id: number) => Puerto | null): { sale?: true; llega?: number } {
  const aqui = puerto(x.desde), alla = puerto(destino(x));
  if (!aqui || !alla) { if (!x.vuela) x.t = 0; return {}; }
  x.t += dt;
  if (!x.vuela) {
    if (x.t < ESPERA) return {};
    cargar(x, aqui);
    x.vuela = true;
    x.t = 0;
    return { sale: true };
  }
  if (x.t < duracion(metros)) return {};
  x.desde = destino(x);
  x.vuela = false;
  x.t = 0;
  return { llega: descargar(x, alla) };
}
/** Segundos hasta que esté amarrado en ese pueblo. */
export const falta = (x: Ruta, en: number, metros: number): number => {
  const d = duracion(metros);
  if (x.vuela) return destino(x) === en ? d - x.t : d - x.t + ESPERA + d;
  return x.desde === en ? 0 : ESPERA - x.t + d;
};
/** Sale ya, sin esperar. */
export const apurar = (x: Ruta): void => { if (!x.vuela) x.t = ESPERA; };

/** Altura para pasar por encima de todo entre dos muelles. `techo` es el bloque más alto de una columna. */
export function crucero(a: Vec3, b: Vec3, techo: (x: number, z: number) => number): number {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(l)), [px, pz] = [-(b[2] - a[2]) / (l || 1), (b[0] - a[0]) / (l || 1)];
  let alto = Math.max(a[1], b[1]) + AMARRE;
  for (let i = 0; i <= n; i++) for (let k = -3; k <= 3; k++) alto = Math.max(alto, techo(Math.floor(a[0] + ((b[0] - a[0]) * i) / n + px * k), Math.floor(a[2] + ((b[2] - a[2]) * i) / n + pz * k)));
  return alto + AIRE;
}
const suave = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** Dónde está el barco en la parte `u` del viaje, de 0 a 1: sube derecho, cruza y baja derecho. */
export function lugar(a: Vec3, b: Vec3, alto: number, u: number): Vec3 {
  const s = suave((u - 0.14) / 0.72), y = u < 0.5 ? a[1] + AMARRE + (alto - a[1] - AMARRE) * suave(u / 0.16) : b[1] + AMARRE + (alto - b[1] - AMARRE) * suave((1 - u) / 0.16);
  return [a[0] + 0.5 + (b[0] - a[0]) * s, y, a[2] + 0.5 + (b[2] - a[2]) * s];
}
