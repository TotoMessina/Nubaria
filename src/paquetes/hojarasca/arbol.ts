import type { Vec3 } from '../../motor/tipos';

/** Cómo es la copa: un paraguas chato o una nube redonda. */
export type Forma = 'paraguas' | 'nube';
export interface Arbol { tronco: Vec3[]; hojas: Vec3[] }
/** Bloques libres que hacen falta desde el brote para arriba, como mínimo. */
export const MIN_ALTO = 4;
const MAS_ALTO = 3, SOBRE = 2;

/** Los bloques de un árbol que nace en `pos`. No mira qué hay ahí. */
export function dibujar([x, y, z]: Vec3, forma: Forma, alto: number, azar: () => number): Arbol {
  const tronco = Array.from({ length: alto }, (_, i): Vec3 => [x, y + i, z]), hojas: Vec3[] = [], punta = y + alto - 1;
  const R = 4, copa = (forma === 'nube' ? 2.6 : 2.2) + azar() * 1.1, corre = forma === 'nube' ? 1 : 0;
  for (let b = -2; b <= 3; b++) for (let c = -R; c <= R; c++) for (let a = -R; a <= R; a++) {
    const d = Math.hypot(a, c);
    const va = forma === 'nube' ? Math.hypot(a, (b - corre) * 1.7, c) <= copa
      : b === 1 ? d <= copa : b === 2 ? d <= copa - 1.3 : b === 0 && d > copa - 0.8 && d <= copa + 0.7 && azar() > 0.35;
    if (va && !(a === 0 && c === 0 && b <= 0)) hojas.push([x + a, punta + b, z + c]);
  }
  return { tronco, hojas };
}
/**
 * El árbol más alto que entra ahí, sin pasarse de lo que salió sorteado; null si no hay lugar. `libre` dice si una
 * celda se puede ocupar. Las hojas que no entran se pierden, pero el tronco y lo que tiene justo encima tienen que caber.
 */
export function crecer(pos: Vec3, forma: Forma, libre: (p: Vec3) => boolean, azar: () => number = Math.random): Arbol | null {
  const quiere = MIN_ALTO + Math.floor(azar() * MAS_ALTO);
  let hay = 1;
  while (hay < quiere + SOBRE && libre([pos[0], pos[1] + hay, pos[2]])) hay++;
  const alto = Math.min(quiere, hay - SOBRE);
  if (alto < MIN_ALTO) return null;
  const { tronco, hojas } = dibujar(pos, forma, alto, azar);
  return { tronco, hojas: hojas.filter(libre) };
}
