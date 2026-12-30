import * as THREE from 'three';
import type { Color } from '../motor/tipos';

/**
 * De qué está hecha cada cosa. Va punto por punto, en cuatro números de 0 a 1: qué tan metálica es, cuánto brilla,
 * cuánto se aclara de costado por la pelusa, y la trama (casi nada: grano; 0,3 a 0,5: tela lisa; 1: tejido a mano).
 */
const MATERIAS = {
  algodon: [0, 0.05, 0.16, 0.32], lino: [0, 0.04, 0.1, 0.5], lana: [0, 0, 0.62, 1], pelaje: [0, 0.02, 0.9, 0.1], terciopelo: [0, 0.16, 1, 0.05], seda: [0, 0.66, 0.5, 0.02],
  /** Piedra, barro, madera: sin brillo ni trama. */
  mate: [0, 0.08, 0, 0.12], cuero: [0, 0.5, 0, 0.07], metal: [1, 0.76, 0, 0.012], hierro: [1, 0.5, 0, 0.06], loza: [0, 0.8, 0, 0], piel: [0, 0.42, 0.12, 0], pelo: [0, 0.56, 0, 0.025],
  /** Da luz propia. Metal con pelusa no hay: por esa seña lo reconoce el material. */
  fuego: [1, 0, 1, 0],
} as const;
export type Materia = keyof typeof MATERIAS;

const deColor = new Map<string, Materia>();
/** De qué es ese color, si se dijo con `como`. */
export const materiaDe = (c: string): Materia | undefined => deColor.get(c);
/** El mismo color, pero de ese material: todo lo que se pinte con él brilla y tiene la textura que le toca. Devuelve un tono apenas distinto si el mismo ya era de otra cosa. */
export function como(m: Materia, c: string): Color {
  const n = parseInt(c.slice(1), 16);
  // Hay menos materiales que tonos de azul para probar: siempre encuentra uno.
  for (let k = 0; ; k++) {
    const x: Color = `#${(n ^ k).toString(16).padStart(6, '0')}`, ya = deColor.get(x);
    if (!ya) deColor.set(x, m);
    if (!ya || ya === m) return x;
  }
}
/** Lo mismo, sin tocar ese tono: siempre devuelve otro, para cuando el mismo color también se usa en otra cosa. */
export const otroComo = (m: Materia, c: string): Color => como(m, `#${(parseInt(c.slice(1), 16) ^ 0x100).toString(16).padStart(6, '0')}`);
/** Pasa el material de un color a otro que sale de él, más claro o más oscuro. */
export const igualQue = (de: string, c: Color): Color => { const m = deColor.get(de); return m ? como(m, c) : c; };

const BYTES = Object.fromEntries(Object.entries(MATERIAS).map(([k, v]) => [k, v.map((x) => Math.round(x * 255))])) as Record<Materia, number[]>;
/** Anota el material de cada punto. `cual` devuelve undefined donde no se dijo: ahí queda en cero hasta `completar`. */
export function anotar(g: THREE.BufferGeometry, n: number, cual: (i: number) => Materia | undefined): void {
  let a: Uint8Array | null = null;
  for (let i = 0; i < n; i++) { const m = cual(i); if (m) (a ??= new Uint8Array(n * 4)).set(BYTES[m], i * 4); }
  if (a) g.setAttribute('materia', new THREE.BufferAttribute(a, 4, true));
}
/** Le pone ese material a todo lo que no tenía uno. */
export function completar(g: THREE.BufferGeometry, m: Materia): THREE.BufferGeometry {
  const n = g.getAttribute('position').count, ya = g.getAttribute('materia') as THREE.BufferAttribute | undefined, a = ya ? (ya.array as Uint8Array) : new Uint8Array(n * 4), b = BYTES[m];
  for (let i = 0; i < a.length; i += 4) if (!(a[i]! | a[i + 1]! | a[i + 2]! | a[i + 3]!)) a.set(b, i);
  if (!ya) g.setAttribute('materia', new THREE.BufferAttribute(a, 4, true));
  return g;
}
/** Para juntar piezas, todas tienen que traer los mismos datos. */
export function emparejar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry[] {
  if (piezas.some((g) => g.getAttribute('materia'))) for (const g of piezas) if (!g.getAttribute('materia')) g.setAttribute('materia', new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count * 4), 4, true));
  return piezas;
}
