import type { Archipielago, Partida } from './guardado';

/**
 * Los archipiélagos en los que no se está. Van en la base de datos del navegador, que tiene mucho más lugar que
 * localStorage; ahí queda sólo la partida en curso. La clave lleva el modo, la semilla de la partida y el lugar.
 */
const BASE = 'nubaria', TABLA = 'archipielagos';
const prefijo = (creativo: boolean, semilla?: number) => `${creativo ? 'creativo' : 'normal'}/${semilla === undefined ? '' : `${semilla}/`}`;
/** Todas las claves que empiezan así. */
const rango = (p: string) => IDBKeyRange.bound(p, `${p}\uffff`);

let base: Promise<IDBDatabase> | null = null;
function abrir(): Promise<IDBDatabase> {
  return (base ??= new Promise<IDBDatabase>((bien, mal) => {
    const p = indexedDB.open(BASE, 1);
    p.onupgradeneeded = () => { p.result.createObjectStore(TABLA); };
    p.onsuccess = () => {
      p.result.onversionchange = () => { p.result.close(); base = null; };
      p.result.onclose = () => { base = null; };
      bien(p.result);
    };
    p.onerror = () => mal(p.error ?? Error('No se pudo abrir el depósito.'));
  }).catch((e: unknown) => { base = null; throw e; }));
}
/** Termina cuando quedó escrito de verdad. */
async function hacer<T>(modo: IDBTransactionMode, f: (t: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const t = (await abrir()).transaction(TABLA, modo);
  return new Promise((bien, mal) => {
    const p = f(t.objectStore(TABLA));
    t.oncomplete = () => bien(p ? p.result : undefined);
    t.onerror = t.onabort = () => mal(t.error ?? Error('No se pudo usar el depósito.'));
  });
}

let pedido = false;
export async function dejar(creativo: boolean, semilla: number, lugar: string, a: Archipielago): Promise<void> {
  await hacer('readwrite', (t) => t.put(a, prefijo(creativo, semilla) + lugar));
  // Que el navegador no lo borre cuando le falte espacio.
  if (!pedido) { pedido = true; void navigator.storage?.persist?.().catch(() => false); }
}
export const buscar = (creativo: boolean, semilla: number, lugar: string): Promise<Archipielago | undefined> =>
  hacer<Archipielago>('readonly', (t) => t.get(prefijo(creativo, semilla) + lugar));

export async function todos(creativo: boolean, semilla: number): Promise<Record<string, Archipielago>> {
  const p = prefijo(creativo, semilla), lista: Record<string, Archipielago> = {};
  await hacer('readonly', (t) => {
    t.openCursor(rango(p)).onsuccess = (e) => {
      const c = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
      if (!c) return;
      lista[String(c.key).slice(p.length)] = c.value as Archipielago;
      c.continue();
    };
  });
  return lista;
}
/** Deja en esa partida sólo estos, o ninguno. Los de las demás partidas no se tocan. */
export async function reemplazar(creativo: boolean, semilla: number, lista: Record<string, Archipielago> = {}): Promise<void> {
  await hacer('readwrite', (t) => {
    t.delete(rango(prefijo(creativo, semilla)));
    for (const [k, a] of Object.entries(lista)) t.put(a, prefijo(creativo, semilla) + k);
  });
}

/* ---- Los mundos que no se están jugando ---- */
/** Cada partida se reconoce por su semilla. Sus otros archipiélagos siguen en su lugar mientras está apartada. */
export interface Apartado { partida: Partida; /** Cuándo se dejó, en milisegundos. */ fecha: number }
const mundos = (creativo: boolean) => `mundos/${creativo ? 'creativo' : 'normal'}/`;
export const apartar = async (creativo: boolean, a: Apartado): Promise<void> => { await hacer('readwrite', (t) => t.put(a, mundos(creativo) + a.partida.semilla)); };
export const apartado = (creativo: boolean, semilla: number): Promise<Apartado | undefined> => hacer<Apartado>('readonly', (t) => t.get(mundos(creativo) + semilla));
/** Todos, del que se dejó último al más viejo. */
export async function apartados(creativo: boolean): Promise<Apartado[]> {
  const lista = await hacer<Apartado[]>('readonly', (t) => t.getAll(rango(mundos(creativo))) as IDBRequest<Apartado[]>);
  return (lista ?? []).sort((a, b) => b.fecha - a.fecha);
}
/** Ya se está jugando: deja de estar apartado, pero sus archipiélagos quedan. */
export const retomar = async (creativo: boolean, semilla: number): Promise<void> => { await hacer('readwrite', (t) => { t.delete(mundos(creativo) + semilla); }); };
/** Lo borra del todo, con sus archipiélagos. */
export const borrar = async (creativo: boolean, semilla: number): Promise<void> => { await hacer('readwrite', (t) => { t.delete(mundos(creativo) + semilla); t.delete(rango(prefijo(creativo, semilla))); }); };
