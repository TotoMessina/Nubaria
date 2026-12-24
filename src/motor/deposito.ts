import type { Archipielago } from './guardado';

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
/** Deja en ese modo sólo estos, o ninguno: los de una partida anterior ya no sirven. */
export async function reemplazar(creativo: boolean, semilla: number, lista: Record<string, Archipielago> = {}): Promise<void> {
  await hacer('readwrite', (t) => {
    t.delete(rango(prefijo(creativo)));
    for (const [k, a] of Object.entries(lista)) t.put(a, prefijo(creativo, semilla) + k);
  });
}
