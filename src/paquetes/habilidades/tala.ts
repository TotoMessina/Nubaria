import type { Vec3 } from '../../motor/tipos';

/** Troncos que caen de una vez, como mucho. */
const TOPE = 40;
/**
 * Los troncos que siguen hacia arriba desde el que se cortó. Vacío si ninguno toca hojas: entonces no es un árbol,
 * es algo construido.
 */
export function arbolDesde([x, y, z]: Vec3, esTronco: (p: Vec3) => boolean, esHoja: (p: Vec3) => boolean): Vec3[] {
  const cola: Vec3[] = [[x, y, z]], van = new Set([cola[0]!.join()]), troncos: Vec3[] = [];
  let hojas = false;
  while (cola.length && troncos.length < TOPE) {
    const p = cola.shift()!;
    for (let b = 0; b <= 1; b++) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
      const q: Vec3 = [p[0] + a, p[1] + b, p[2] + c], k = q.join();
      if (van.has(k)) continue;
      van.add(k);
      if (esTronco(q)) { troncos.push(q); cola.push(q); } else if (esHoja(q)) hojas = true;
    }
  }
  return hojas ? troncos.slice(0, TOPE) : [];
}
