import { hash2 } from '../../motor/azar';
import type { Mundo } from '../../motor/mundo';
import { Planilla } from '../../motor/planilla';
import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';
import type { Corriente } from '../corrientes/trazado';
import { GENTES } from './gentes';

export const CAMA = 'vecindad:cama', PUERTA = 'vecindad:puerta', PUESTO = 'vecindad:puesto', MUELLE = 'vecindad:muelle';
/** Cuántos pueblos en el borde, y otros tantos en el anillo; radio del terreno que se empareja, y el de la bajada hasta el suelo de siempre. */
export const PUEBLOS = 4, RADIO = 11, BAJADA = 6;
/** Cuántos pueblos hay por lo menos, si se puede. Metros al medio desde los que puede faltar suelo, cuántas columnas, y cuánto se busca alrededor del centro de la isla. */
const MINIMO = 3, FIRME = 7, FALTAN = 45, BUSCA = 11;
/** Bloques de aire que se despejan encima, y lo que sobresale una copa de su tronco. */
const DESPEJA = 18, COPA = 4.5;

export interface Poblado {
  nombre: string;
  bioma: string;
  /** El medio de la plaza, a la altura de los pies. Ahí está el farol. */
  centro: Vec3;
  /** Dónde estaba el medio de la plaza antes de que el pueblo creciera. Con esto se lo reconoce en lo guardado. */
  origen?: Vec3;
  camas: Vec3[];
  puesto: Vec3;
  muelle: Vec3;
  /** Qué había en cada celda antes de construirlo, y lo que se construyó. */
  antes: [celda: number, num: number][];
  obra: [celda: number, num: number][];
}

/** Con qué nombre se guarda lo de cada pueblo. */
export const claveDe = (t: Pick<Poblado, 'centro' | 'origen'>): string => (t.origen ?? t.centro).join();

/** Con qué se construye en cada tierra. */
const MATERIAL: Record<string, { pared: string; poste: string; techo: string }> = {
  bosque: { pared: 'base:tabla', poste: 'base:tronco', techo: 'base:ladrillo' }, escarcha: { pared: 'base:pizarra', poste: 'base:tronco', techo: 'base:tabla' },
  hongos: { pared: 'hongos:tallo', poste: 'base:tronco', techo: 'hongos:sombrero' }, prisma: { pared: 'prisma:arenisca', poste: 'base:ladrillo', techo: 'base:tabla' },
};

/** Va última: todo lo demás ya está en su lugar, así las partidas empezadas no notan más cambio que éste. */
export function poblar(ctx: ContextoGeneracion, ventanas: boolean): void {
  const lista: Poblado[] = [], previos = (ctx.previos.vecindad as Poblado[] | undefined) ?? [], usadas = new Set<Isla>(), grandes = ctx.islas.filter((I) => (I.tipo === 'grande' || I.tipo === 'comarca') && GENTES[I.bioma!.id] && !GENTES[I.bioma!.id]!.aparte);
  const tope = cuidados(ctx);
  // Primero uno en cada tierra; si falta alguna, se repite. Si aun así son pocos, se acepta un lugar con más repisa.
  for (const [repite, faltan, hasta] of [[false, FALTAN, PUEBLOS], [true, FALTAN, PUEBLOS], [true, FALTAN * 3, MINIMO]] as const) for (const I of grandes) {
    const bioma = I.bioma!.id, iguales = lista.filter((p) => p.bioma === bioma).length;
    if (lista.length >= hasta || usadas.has(I) || (iguales && !repite)) continue;
    const nombre = GENTES[bioma]!.nombres[iguales + previos.filter((p) => p.bioma === bioma).length], p = nombre && asentar(ctx, I, nombre, ventanas, faltan, tope);
    if (p) { lista.push(p); usadas.add(I); }
  }
  ctx.datos.vecindad = lista;
}

/** Lo más alto que tocó una ruina o una cueva en cada columna y las de al lado. Eso no se pisa, ni la entrada de las cuevas. */
function cuidados({ mundo: m, datos }: ContextoGeneracion): Planilla {
  const tope = new Planilla(), cuidar = (x: number, y: number, z: number, r: number) => { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const k = m.columna(x + dx, z + dz); if ((tope.get(k) ?? -1) < y) tope.set(k, y); } };
  for (const { antes } of [...((datos.ruinas as Pick<Poblado, 'antes'>[] | undefined) ?? []), ...((datos.cuevas as Pick<Poblado, 'antes'>[] | undefined) ?? [])])
    for (const [c] of antes) cuidar(...m.posicion(c), 1);
  for (const { boca } of (datos.cuevas as { boca: Vec3 }[] | undefined) ?? []) cuidar(...boca, 3);
  return tope;
}

function asentar(ctx: ContextoGeneracion, I: Isla, nombre: string, ventanas: boolean, repisa: number, tope: Planilla): Poblado | null {
  const { mundo: m, num, datos, semilla } = ctx, bioma = I.bioma!, cima = num(bioma.suelo.cima), relleno = num(bioma.suelo.relleno), L = Math.ceil(I.r * 1.2);
  /* ---- Dónde ---- */
  const piso = (x: number, z: number) => { let y = m.cima(x, z); while (y >= 0 && m.get(x, y, z) !== cima) y--; return y; };
  const suelo = new Planilla();
  for (let z = I.z - L; z <= I.z + L; z++) for (let x = I.x - L; x <= I.x + L; x++) suelo.set(m.columna(x, z), piso(x, z));
  const aires = (datos.corrientes as Corriente[] | undefined) ?? [];
  let mejor: { x: number; z: number; h: number } | null = null, costo = Infinity;
  for (let cz = I.z - BUSCA; cz <= I.z + BUSCA; cz++) for (let cx = I.x - BUSCA; cx <= I.x + BUSCA; cx++) {
    if (aires.some((a) => Math.hypot(a.x - cx, a.z - cz) < RADIO + a.radio)) continue;
    const alturas: number[] = [];
    let faltan = 0, alto = -1;
    for (const [dx, dz, firme] of CLARO) {
      const k = m.columna(cx + dx, cz + dz), y = suelo.get(k) ?? -1;
      if (y >= 3) alturas.push(y); else if ((faltan += firme ? repisa + 1 : 1) > repisa) break;
      alto = Math.max(alto, tope.get(k) ?? -1);
      // El piso no pasa de 40, y tiene que quedar más arriba que todo esto.
      if (alto > 36) break;
    }
    if (faltan > repisa || alto > 36) continue;
    const h = alturas.sort((a, b) => a - b)[Math.floor(alturas.length / 2)]!;
    if (alto > h - 4 || h > 40) continue;
    const c = alturas.reduce((s, y) => s + Math.abs(y - h), faltan * 6);
    if (c < costo) { costo = c; mejor = { x: cx, z: cz, h }; }
  }
  if (!mejor) return null;

  /* ---- El terreno ---- */
  const { x: X, z: Z, h } = mejor, antes = new Map<number, number>(), obra = new Map<number, number>();
  const cambiar = (x: number, y: number, z: number, b: number) => {
    if (!m.dentro(x, y, z)) return;
    const i = m.indice(x, y, z);
    if (m.celdas[i] === b) return;
    if (!antes.has(i)) antes.set(i, m.celdas[i]!);
    m.celdas[i] = b;
  };
  // Donde a la isla le falta orilla, se completa con una repisa.
  disco(RADIO, (dx, dz, d) => {
    const x = X + dx, z = Z + dz, k = m.columna(x, z);
    if ((suelo.get(k) ?? -1) >= 0) return;
    for (let y = h - 1 - Math.round((RADIO - d) * 0.8); y < h; y++) if (!m.get(x, y, z)) cambiar(x, y, z, relleno);
    cambiar(x, h, z, cima);
    suelo.set(k, h);
  });
  const troncos: [number, number][] = [], copas: Vec3[] = [], hojas = ['base:fronda', ...(bioma.id === 'hongos' ? ['hongos:sombrero', 'hongos:laminilla'] : [])].map(num), madera = [num('base:tronco'), ...(bioma.id === 'hongos' ? [num('hongos:tallo')] : [])];
  disco(RADIO + BAJADA + 6, (dx, dz, d) => {
    const x = X + dx, z = Z + dz, k = m.columna(x, z), g = suelo.get(k) ?? -1;
    if (g < 0 || d > RADIO + BAJADA) {
      for (let y = h - 6; y < h + DESPEJA; y++) { const b = m.get(x, y, z); if (madera.includes(b)) { troncos.push([x, z]); break; } }
      for (let y = h - 6; y < h + DESPEJA; y++) if (hojas.includes(m.get(x, y, z))) copas.push([x, y, z]);
      return;
    }
    const suelta = Math.max(0, Math.ceil(d - RADIO)), y1 = Math.max(h - suelta, Math.min(h + suelta, g));
    // Cerca de una ruina o de la boca de una cueva, el terreno queda como estaba.
    if ((tope.get(k) ?? -1) > Math.min(g, y1) - 4) return;
    for (let y = g + 1; y < y1; y++) cambiar(x, y, z, relleno);
    if (y1 !== g) cambiar(x, g, z, y1 > g ? relleno : 0);
    cambiar(x, y1, z, cima);
    for (let y = y1 + 1; y < h + DESPEJA; y++) cambiar(x, y, z, 0);
  });
  // Las copas que se quedaron sin tronco no quedan flotando.
  for (const [x, y, z] of copas) if (!troncos.some(([a, c]) => Math.hypot(a - x, c - z) <= COPA)) cambiar(x, y, z, 0);

  /* ---- Lo construido ---- */
  const poner = (dx: number, dy: number, dz: number, b: number) => { cambiar(X + dx, h + dy, Z + dz, b); obra.set(m.indice(X + dx, h + dy, Z + dz), b); };
  const { pared, poste, techo } = MATERIAL[bioma.id]!, P = num(pared), E = num(poste), T = num(techo), piedra = num('base:pizarra'), ladrillo = num('base:ladrillo'), tabla = num('base:tabla'), luz = num('base:lampara'), vidrio = ventanas ? num('muebles:ventana') : 0;
  const camas: Vec3[] = [];
  const camino = (dx: number, dz: number) => poner(dx, 0, dz, hash2(X + dx, Z + dz, semilla) > 0.4 ? piedra : ladrillo);
  const casa = (cx: number, cz: number, px: number, pz: number, cuantas: number) => {
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const borde = Math.max(Math.abs(dx), Math.abs(dz)) === 2, punta = Math.abs(dx) + Math.abs(dz) === 4;
      poner(cx + dx, 0, cz + dz, tabla);
      if (borde) for (let y = 1; y <= 3; y++) poner(cx + dx, y, cz + dz, punta ? E : P);
      poner(cx + dx, 4, cz + dz, dx || dz ? T : luz);
      if (!borde) poner(cx + dx, 5, cz + dz, T);
    }
    poner(cx + 2 * px, 1, cz + 2 * pz, num(PUERTA));
    poner(cx + 2 * px, 2, cz + 2 * pz, 0);
    for (const k of [-2, 2]) poner(cx + pz * k, 2, cz + px * k, vidrio);
    for (const k of cuantas > 1 ? [-1, 1] : [1]) { const c: Vec3 = [cx - px + pz * k, 1, cz - pz + px * k]; poner(...c, num(CAMA)); camas.push([X + c[0], h + 1, Z + c[2]]); }
  };
  disco(3.3, (dx, dz) => camino(dx, dz));
  for (let k = 3; k <= 8; k++) { camino(0, k); if (k < 6) camino(0, -k); }
  for (const s of [-1, 1]) for (let k = 3; k < 5; k++) camino(s * k, -3);
  casa(-7, -3, 1, 0, 1);
  casa(7, -3, -1, 0, 1);
  casa(0, -8, 0, 1, 2);
  for (const [dx, dz] of [[0, 0], [2, 8]] as const) { poner(dx, 1, dz, E); poner(dx, 2, dz, E); poner(dx, 3, dz, luz); }
  poner(3, 1, 2, num(PUESTO));
  poner(0, 1, 8, num(MUELLE));
  for (const [dx, dz] of [[-3, 2], [-3, 0], [3, -1]] as const) poner(dx, 1, dz, num(GENTES[bioma.id]!.arte));
  return { nombre, bioma: bioma.id, centro: [X, h + 1, Z], camas, puesto: [X + 3, h + 1, Z + 2], muelle: [X, h + 1, Z + 8], antes: [...antes], obra: [...obra] };
}

function disco(r: number, f: (dx: number, dz: number, d: number) => void): void {
  const R = Math.ceil(r);
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = Math.hypot(dx, dz); if (d <= r) f(dx, dz, d); }
}

/** Las celdas del claro de un pueblo, y cuáles tienen que ser de tierra firme. */
const CLARO: [dx: number, dz: number, firme: boolean][] = [];
disco(RADIO, (dx, dz, d) => CLARO.push([dx, dz, d < FIRME]));

/** Lo que se puede haber picado o cosechado en un lugar sin que cuente como propio. */
const DE_PASO = 25;
const cerca = (m: Mundo, { centro: [x, y, z] }: Poblado): [celda: number, num: number][] =>
  [...m.cambios].filter(([i]) => { const [a, b, c] = m.posicion(i); return Math.hypot(a - x, c - z) <= RADIO + BAJADA && Math.abs(b - y) < DESPEJA; });
/** ¿Alguien construyó donde va este pueblo, o picó mucho? Haber pasado a buscar unas piedras no cuenta. */
export function pisado(m: Mundo, p: Poblado, planta: (num: number) => boolean): boolean {
  const l = cerca(m, p);
  return l.length > DE_PASO || l.some(([, num]) => num && !planta(num));
}
/** Se instala donde alguien estuvo de paso: tapa los pozos y saca las plantas que quedarían adentro de algo o en el aire. */
export function instalar(m: Mundo, p: Poblado): void {
  const obra = new Map(p.obra), tocadas = new Set(p.antes.map(([i]) => i));
  for (const [i, num] of cerca(m, p)) {
    const debe = obra.get(i) ?? (num && tocadas.has(i) ? 0 : num);
    if (debe !== num) m.cambiar(...m.posicion(i), debe);
    if (obra.has(i)) m.cambios.delete(i);
  }
}
/** Deja el lugar como era, sin tocar lo que ya se cambió. */
export function quitar(m: Mundo, p: Poblado): void { for (const [i, num] of p.antes) if (!m.cambios.has(i)) m.cambiar(...m.posicion(i), num); }
/** Vuelve a poner lo que falta de sus casas, menos en las que son de quien juega. Devuelve cuánto arregló. */
export function reparar(m: Mundo, p: Poblado, ajeno: ((p: Vec3) => boolean) | null = null): number {
  let n = 0;
  for (const [i, num] of p.obra) if (num && !m.celdas[i] && !ajeno?.(m.posicion(i))) { m.cambiar(...m.posicion(i), num); m.cambios.delete(i); n++; }
  return n;
}
