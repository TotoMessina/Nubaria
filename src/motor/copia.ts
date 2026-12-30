import { type Hecho, vivos } from './generador';
import type { Forma } from './mundo';
import type { Registro } from './registro';
import type { DefBioma } from './tipos';

/**
 * El mundo recién hecho, antes de que nadie toque nada, guardado en el navegador para no volver a hacerlo cada vez que se abre la partida.
 * Es sólo una copia: si falta, si es de otra versión del juego o si algo sale mal, el mundo se hace de nuevo desde la semilla y sale igual.
 * Va en una base aparte de la de las partidas, así nada de lo que pase acá las puede tocar.
 */
const BASE = 'nubaria-copias', TABLA = 'mundos', CUANTAS = 6;
/** Cambia con cualquier cambio del código (ver `vite.config.ts`). Mientras se desarrolla no hay, y no se guarda nada. */
export const VERSION = import.meta.env.VITE_HUELLA as string | undefined;

/* ---- De un mundo a algo que se puede guardar ---- */
/** Lo que no es un dato suelto va adentro de una de éstas. */
type Ficha = { bioma: string } | { pares: Int32Array } | { lista: unknown[] } | { mapa: [unknown, unknown][] } | { grupo: unknown[] } | { objeto: [string, unknown][] } | { ya: number };
export interface Plano { islas: unknown; /** En su orden. Las que tienen funciones van sin nada: las vuelve a hacer su etapa. */ datos: [clave: string, valor: unknown][]; zona: [number, number]; largo: number }

const entero = (v: unknown): v is number => typeof v === 'number' && (v | 0) === v && !Object.is(v, -0);
/** Listas largas de [celda, bloque]: son casi todo lo que hay, y juntas ocupan mucho menos. */
const dePares = (l: unknown[]): boolean => l.length > 8 && l.every((p) => Array.isArray(p) && p.length === 2 && entero(p[0]) && entero(p[1]));
class ConFunciones extends Error {}

/** Pasa todo a datos sueltos. Lo que aparece en dos lugares se anota una vez, para que al volver siga siendo lo mismo. */
function aplanar(biomas: ReadonlySet<unknown>): (v: unknown) => { valor: unknown } | null {
  const vistos = new Map<object, number>();
  const pasar = (v: unknown): unknown => {
    if (typeof v === 'function') throw new ConFunciones();
    if (v === null || typeof v !== 'object') return v;
    if (biomas.has(v)) return { bioma: (v as DefBioma).id } satisfies Ficha;
    const ya = vistos.get(v);
    if (ya !== undefined) return { ya } satisfies Ficha;
    vistos.set(v, vistos.size);
    if (Array.isArray(v)) {
      if (!dePares(v)) return { lista: v.map(pasar) } satisfies Ficha;
      const pares = new Int32Array(v.length * 2);
      v.forEach(([a, b], k) => { pares[k * 2] = a; pares[k * 2 + 1] = b; });
      return { pares } satisfies Ficha;
    }
    if (v instanceof Map) return { mapa: [...v].map(([a, b]) => [pasar(a), pasar(b)]) } satisfies Ficha;
    if (v instanceof Set) return { grupo: [...v].map(pasar) } satisfies Ficha;
    // Un objeto de una clase perdería lo que sabe hacer.
    if (Object.getPrototypeOf(v) !== Object.prototype) throw new ConFunciones();
    return { objeto: Object.entries(v).map(([k, x]) => [k, pasar(x)]) } satisfies Ficha;
  };
  // Lo que tenía funciones no se guarda: es como si no se hubiera visto.
  return (v) => { const antes = vistos.size; try { return { valor: pasar(v) }; } catch (e) { if (!(e instanceof ConFunciones)) throw e; for (const [o, n] of vistos) if (n >= antes) vistos.delete(o); return null; } };
}
function levantar(biomas: ReadonlyMap<string, DefBioma>): (v: unknown) => unknown {
  // En el mismo orden en que se anotaron.
  const vistos: unknown[] = [];
  const anotar = <T>(v: T): T => { vistos.push(v); return v; };
  const pasar = (v: unknown): unknown => {
    if (v === null || typeof v !== 'object') return v;
    const f = v as Ficha;
    if ('ya' in f) return vistos[f.ya];
    if ('bioma' in f) { const b = biomas.get(f.bioma); if (!b) throw Error(`No está el bioma ${f.bioma}.`); return b; }
    if ('pares' in f) { const { pares: p } = f, l = anotar(new Array<[number, number]>(p.length / 2)); for (let k = 0; k < l.length; k++) l[k] = [p[k * 2]!, p[k * 2 + 1]!]; return l; }
    if ('lista' in f) { const l = anotar([] as unknown[]); for (const x of f.lista) l.push(pasar(x)); return l; }
    if ('mapa' in f) { const m = anotar(new Map<unknown, unknown>()); for (const [a, b] of f.mapa) { const k = pasar(a); m.set(k, pasar(b)); } return m; }
    if ('grupo' in f) { const s = anotar(new Set<unknown>()); for (const x of f.grupo) s.add(pasar(x)); return s; }
    const o = anotar({} as Record<string, unknown>);
    for (const [k, x] of f.objeto) o[k] = pasar(x);
    return o;
  };
  return pasar;
}
const deTodos = (r: Registro): DefBioma[] => [...r.biomas, ...r.tierras, ...r.confines];

/** Cuántas celdas seguidas hay de cada bloque: [cuántas, cuál]. */
export function enTiras(celdas: Uint16Array): Uint16Array {
  let l = new Uint16Array(1 << 20), n = 0;
  for (let i = 0; i < celdas.length;) {
    const que = celdas[i]!, tope = Math.min(celdas.length, i + 0xffff);
    let j = i + 1;
    while (j < tope && celdas[j] === que) j++;
    if (n + 2 > l.length) { const mas = new Uint16Array(l.length * 2); mas.set(l); l = mas; }
    l[n++] = j - i; l[n++] = que;
    i = j;
  }
  return l.slice(0, n);
}
export function deTiras(tiras: Uint16Array, celdas: Uint16Array): void {
  let i = 0;
  for (let k = 0; k < tiras.length; k += 2) {
    const fin = i + tiras[k]!, que = tiras[k + 1]!;
    if (fin - i > 24) { celdas.fill(que, i, fin); i = fin; } else while (i < fin) celdas[i++] = que;
  }
  if (i !== celdas.length) throw Error('La copia no es de un mundo de este tamaño.');
}

export function enPlano(r: Registro, { mundo, islas, datos }: Hecho): Plano {
  const pasar = aplanar(new Set(deTodos(r))), de = pasar(islas);
  if (!de) throw Error('Las islas no se pueden guardar.');
  return {
    islas: de.valor, zona: mundo.zona, largo: mundo.celdas.length,
    datos: Object.entries(datos).map(([k, v]) => [k, pasar(v)?.valor]),
  };
}
export function dePlano(r: Registro, semilla: number, f: Forma, lejos: number, p: Plano, tiras: Uint16Array): Hecho {
  const { mundo, datos: hechos } = vivos(r, semilla, f, lejos), pasar = levantar(new Map(deTodos(r).map((b) => [b.id, b]))), datos: Record<string, unknown> = {};
  if (p.largo !== mundo.celdas.length) throw Error('La copia no es de un mundo de este tamaño.');
  deTiras(tiras, mundo.celdas);
  mundo.limitar({ desde: p.zona[0], hasta: p.zona[1] });
  const islas = pasar(p.islas) as Hecho['islas'];
  for (const [k, v] of p.datos) {
    if (v === undefined && !(k in hechos)) throw Error(`Falta rehacer ${k}.`);
    datos[k] = v === undefined ? hechos[k] : pasar(v);
  }
  return { mundo, islas, datos };
}

/* ---- El navegador ---- */
interface Guardada { fecha: number; plano: Plano; tiras: ArrayBuffer }
const abrir = (): Promise<IDBDatabase> => new Promise((bien, mal) => {
  const p = indexedDB.open(BASE, 1);
  p.onupgradeneeded = () => { p.result.createObjectStore(TABLA).createIndex('fecha', 'fecha'); };
  p.onsuccess = () => bien(p.result);
  p.onerror = () => mal(p.error ?? Error('No se pudo abrir la base de las copias.'));
});
const pasarPor = (l: BufferSource, por: CompressionStream | DecompressionStream): Promise<ArrayBuffer> => new Response(new Blob([l]).stream().pipeThrough(por)).arrayBuffer();
const clave = (semilla: number, f: Forma, lejos: number) => `${VERSION}/${f}/${lejos}/${semilla}`;

/** El mundo de esa semilla, si hay una copia que sirva. */
export async function traer(r: Registro, semilla: number, f: Forma, lejos: number): Promise<Hecho | null> {
  if (!VERSION) return null;
  try {
    const base = await abrir();
    try {
      const g = await new Promise<Guardada | undefined>((bien, mal) => { const p = base.transaction(TABLA).objectStore(TABLA).get(clave(semilla, f, lejos)); p.onsuccess = () => bien(p.result as Guardada | undefined); p.onerror = () => mal(p.error); });
      return g ? dePlano(r, semilla, f, lejos, g.plano, new Uint16Array(await pasarPor(g.tiras, new DecompressionStream('gzip')))) : null;
    } finally { base.close(); }
  } catch (e) { console.warn('No se pudo usar la copia del mundo: se hace de nuevo.', e); return null; }
}
/** Si hay una copia de ese mundo. */
export async function hay(semilla: number, f: Forma, lejos: number): Promise<boolean> {
  if (!VERSION) return false;
  try {
    const base = await abrir();
    try { return await new Promise<boolean>((bien, mal) => { const p = base.transaction(TABLA).objectStore(TABLA).getKey(clave(semilla, f, lejos)); p.onsuccess = () => bien(p.result !== undefined); p.onerror = () => mal(p.error); }); } finally { base.close(); }
  } catch { return false; }
}
/** Hay que llamarla antes de que el mundo empiece a cambiar: lo que se guarda se junta en el momento, y se escribe después. */
export async function dejar(r: Registro, semilla: number, f: Forma, lejos: number, h: Hecho): Promise<void> {
  if (!VERSION) return;
  try {
    const plano = enPlano(r, h), tiras = enTiras(h.mundo.celdas);
    await escribir(clave(semilla, f, lejos), plano, tiras);
  } catch (e) { console.warn('No se pudo hacer la copia del mundo.', e); }
}
async function escribir(k: string, plano: Plano, tiras: Uint16Array): Promise<void> {
  const g: Guardada = { fecha: Date.now(), plano, tiras: await pasarPor(tiras as Uint16Array<ArrayBuffer>, new CompressionStream('gzip')) }, base = await abrir();
  try {
    await new Promise<void>((bien, mal) => {
      const t = base.transaction(TABLA, 'readwrite'), s = t.objectStore(TABLA);
      t.oncomplete = () => bien();
      t.onerror = t.onabort = () => mal(t.error);
      s.put(g, k);
      // Quedan las últimas, y ninguna de otra versión.
      let van = 0;
      const p = s.index('fecha').openKeyCursor(null, 'prev');
      p.onsuccess = () => { const c = p.result; if (!c) return; if (!String(c.primaryKey).startsWith(`${VERSION}/`) || ++van > CUANTAS) s.delete(c.primaryKey); c.continue(); };
    });
  } finally { base.close(); }
}
