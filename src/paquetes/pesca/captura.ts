import type { Registro } from '../../motor/registro';

export const BRUMINA = 'pesca:brumina', FAROLITO = 'pesca:farolito', MANTA = 'pesca:manta', COMETA = 'pesca:cometa', LUNA = 'pesca:luna';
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
  /** Sólo sale cuando pasa eso (ver `aguas.evento`). */
  evento?: string;
  /** Una sola vez por partida. */
  unica?: boolean;
}

/** Qué tan seguido sale cada clase. La pesca no se agota: si da mucho, deja de tener sentido buscar cofres (hay una prueba que lo cuida). */
const CLASES: Record<Clase, number> = { pez: 62, material: 30, tesoro: 8 };
/** Capturas seguidas sin tesoro para que el próximo sea seguro. */
export const SEQUIA = 14;

export const CAPTURAS: readonly Captura[] = [
  { id: BRUMINA, clase: 'pez', cantidad: [1, 1], peso: 6, fuerza: 0.25 },
  { id: FAROLITO, clase: 'pez', cantidad: [1, 1], peso: 7, fuerza: 0.5, noche: true },
  { id: MANTA, clase: 'pez', cantidad: [1, 1], peso: 1.6, fuerza: 1 },
  { id: COMETA, clase: 'pez', cantidad: [1, 1], peso: 8, fuerza: 0.7, evento: 'peces' },
  { id: LUNA, clase: 'pez', cantidad: [1, 1], peso: 3, fuerza: 0.95, evento: 'peces' },
  { id: 'base:tronco', clase: 'material', cantidad: [2, 4], peso: 3, fuerza: 0 },
  { id: 'base:tabla', clase: 'material', cantidad: [4, 8], peso: 3, fuerza: 0 },
  { id: 'base:nubita', clase: 'material', cantidad: [2, 4], peso: 3, fuerza: 0 },
  { id: 'escarcha:hielo', clase: 'material', cantidad: [2, 4], peso: 1, fuerza: 0 },
  { id: 'hongos:espora', clase: 'material', cantidad: [1, 3], peso: 1, fuerza: 0 },
  { id: 'prisma:cristal', clase: 'material', cantidad: [1, 3], peso: 1, fuerza: 0 },
  { id: 'base:esquirla', clase: 'tesoro', cantidad: [2, 4], peso: 5, fuerza: 0.35 },
  { id: 'base:lampara', clase: 'tesoro', cantidad: [2, 3], peso: 3, fuerza: 0.35 },
  { id: 'cofres:engranaje', clase: 'tesoro', cantidad: [1, 1], peso: 1.5, fuerza: 0.6 },
  { id: 'cofres:latido', clase: 'tesoro', cantidad: [1, 1], peso: 0.3, fuerza: 0.9, unica: true },
];

function sortear<T>(lista: readonly T[], peso: (t: T) => number, azar: () => number): T {
  let n = azar() * lista.reduce((s, t) => s + peso(t), 0);
  return lista.find((t) => (n -= peso(t)) < 0) ?? lista[lista.length - 1]!;
}

/** Decide qué picó. `sinTesoro` son las capturas seguidas sin uno, y `sacadas`, las únicas que ya salieron. */
export function elegir(r: Registro, noche: boolean, sinTesoro: number, sacadas: ReadonlySet<string>, azar: () => number = Math.random, evento: string | null = null): Captura {
  const hay = CAPTURAS.filter((c) => r.existe(c.id) && (c.noche ?? noche) === noche && (c.evento ?? evento) === evento && !(c.unica && sacadas.has(c.id)));
  const clase = sinTesoro >= SEQUIA ? 'tesoro' : sortear(Object.keys(CLASES) as Clase[], (c) => CLASES[c], azar);
  return sortear(hay.filter((c) => c.clase === clase), (c) => c.peso, azar);
}
export const cuantos = ({ cantidad: [min, max] }: Captura, azar: () => number = Math.random): number => min + Math.floor(azar() * (max - min + 1));
