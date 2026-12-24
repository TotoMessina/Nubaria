import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Pasos de hoja en hoja, también en diagonal, a los que un tronco sostiene la copa. */
export const ALCANCE = 5;
export type Es = (num: number) => boolean;

const VECINOS: Vec3[] = [];
for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) VECINOS.push([x, y, z]);

/** Las hojas a las que se llega desde esos troncos, hasta ALCANCE pasos. */
function sostenidas(m: Mundo, troncos: Vec3[], esHoja: Es): Set<number> {
  const vistas = new Set<number>();
  let borde = troncos;
  for (let paso = 0; paso < ALCANCE && borde.length; paso++) {
    const sigue: Vec3[] = [];
    for (const [x, y, z] of borde) for (const [a, b, c] of VECINOS) {
      const p: Vec3 = [x + a, y + b, z + c];
      if (!m.dentro(...p) || !esHoja(m.get(...p))) continue;
      const i = m.indice(...p);
      if (vistas.has(i)) continue;
      vistas.add(i);
      sigue.push(p);
    }
    borde = sigue;
  }
  return vistas;
}
function buscar(m: Mundo, [x, y, z]: Vec3, radio: number, es: Es): Vec3[] {
  const l: Vec3[] = [];
  for (let b = y - radio; b <= y + radio; b++) for (let c = z - radio; c <= z + radio; c++) for (let a = x - radio; a <= x + radio; a++) if (m.dentro(a, b, c) && es(m.get(a, b, c))) l.push([a, b, c]);
  return l;
}
/** Las hojas que quedaron sin ningún tronco que las sostenga alrededor de uno que ya no está. */
export function sinTronco(m: Mundo, donde: Vec3, esHoja: Es, esTronco: Es): Vec3[] {
  const hojas = buscar(m, donde, ALCANCE, esHoja);
  if (!hojas.length) return [];
  const firmes = sostenidas(m, buscar(m, donde, ALCANCE * 2, esTronco), esHoja);
  return hojas.filter((p) => !firmes.has(m.indice(...p)));
}
