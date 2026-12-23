import type { Registro } from '../../motor/registro';

export const BRUMINA = 'pesca:brumina', FAROLITO = 'pesca:farolito', MANTA = 'pesca:manta';
export type Clase = 'pez' | 'material' | 'tesoro';

export interface Captura {
  id: string;
  clase: Clase;
  cantidad: readonly [min: number, max: number];
  peso: number;
  /** De 0, que no pelea, a 1. */
  fuerza: number;
  /** Si está, sólo sale de noche (true) o de día (false). */
  noche?: boolean;
  /** Una sola vez por partida. */
  unica?: boolean;
}

/** Qué tan seguido sale cada clase. */
const CLASES: Record<Clase, number> = { pez: 60, material: 27, tesoro: 13 };
/** Capturas seguidas sin tesoro para que el próximo sea seguro. */
export const SEQUIA = 9;

export const CAPTURAS: readonly Captura[] = [
  { id: BRUMINA, clase: 'pez', cantidad: [1, 2], peso: 6, fuerza: 0.25 },
  { id: FAROLITO, clase: 'pez', cantidad: [1, 1], peso: 7, fuerza: 0.5, noche: true },
  { id: MANTA, clase: 'pez', cantidad: [1, 1], peso: 1.6, fuerza: 1 },
  { id: 'base:tronco', clase: 'material', cantidad: [2, 4], peso: 3, fuerza: 0 },
  { id: 'base:tabla', clase: 'material', cantidad: [4, 8], peso: 3, fuerza: 0 },
  { id: 'base:nubita', clase: 'material', cantidad: [2, 4], peso: 3, fuerza: 0 },
  { id: 'escarcha:hielo', clase: 'material', cantidad: [2, 4], peso: 1, fuerza: 0 },
  { id: 'hongos:espora', clase: 'material', cantidad: [1, 3], peso: 1, fuerza: 0 },
  { id: 'prisma:cristal', clase: 'material', cantidad: [1, 3], peso: 1, fuerza: 0 },
  { id: 'base:esquirla', clase: 'tesoro', cantidad: [3, 5], peso: 5, fuerza: 0.35 },
  { id: 'base:lampara', clase: 'tesoro', cantidad: [2, 4], peso: 2, fuerza: 0.35 },
  { id: 'cofres:engranaje', clase: 'tesoro', cantidad: [1, 1], peso: 4, fuerza: 0.6 },
  { id: 'cofres:latido', clase: 'tesoro', cantidad: [1, 1], peso: 0.8, fuerza: 0.9, unica: true },
];

function sortear<T>(lista: readonly T[], peso: (t: T) => number, azar: () => number): T {
  let n = azar() * lista.reduce((s, t) => s + peso(t), 0);
  return lista.find((t) => (n -= peso(t)) < 0) ?? lista[lista.length - 1]!;
}

/** Decide qué picó. `sinTesoro` son las capturas seguidas sin uno, y `sacadas`, las únicas que ya salieron. */
export function elegir(r: Registro, noche: boolean, sinTesoro: number, sacadas: ReadonlySet<string>, azar: () => number = Math.random): Captura {
  const hay = CAPTURAS.filter((c) => r.existe(c.id) && (c.noche ?? noche) === noche && !(c.unica && sacadas.has(c.id)));
  const clase = sinTesoro >= SEQUIA ? 'tesoro' : sortear(Object.keys(CLASES) as Clase[], (c) => CLASES[c], azar);
  return sortear(hay.filter((c) => c.clase === clase), (c) => c.peso, azar);
}
export const cuantos = ({ cantidad: [min, max] }: Captura, azar: () => number = Math.random): number => min + Math.floor(azar() * (max - min + 1));
