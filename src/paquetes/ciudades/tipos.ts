import type { Vec3 } from '../../motor/tipos';
import type { Personaje } from '../habitantes/personajes';
import type { Ropa } from '../habitantes/persona';
import type { Pincel } from './pincel';

export type Celdas = [celda: number, num: number][];
export type Azar = () => number;

/** Con qué se construye en una ciudad. Son ids de bloques. */
export interface Paleta {
  /** Las dos piedras que se mezclan en las calles. */
  calle: readonly [string, string];
  muralla: string;
  almena: string;
  poste: string;
  /** Un techo inclinado de cuatro rumbos (`id`, `id-1`, `id-2`, `id-3`) y su bloque entero. */
  techo: string;
  teja: string;
  farol: string;
  escalera: string;
  estandarte: string;
}

/** Un edificio: cuánto ocupa y cómo se hace. La puerta queda en el medio del frente. */
export interface Plano {
  id: string;
  nombre: string;
  ancho: number;
  fondo: number;
  cuantos: number;
  /** A qué distancia de la plaza le gusta estar: 0 es pegado, 1 contra la muralla. */
  lejos: number;
  hacer(p: Pincel, azar: Azar): void;
}

/** Alguien de la ciudad. */
export interface Rol {
  id: string;
  /** Cómo se presenta su oficio. */
  oficio: string;
  /** El lugar donde trabaja, de los que marcan los planos. Si ese edificio no entró, esta persona no está. */
  puesto?: string;
  /** Lugares por los que pasea. */
  ronda?: readonly string[];
  /** De noche no duerme: vigila. */
  vela?: true;
  nino?: true;
  /** De qué lista sale su nombre. */
  ella?: true;
  dice: readonly string[];
}

export interface Cultura {
  id: string;
  paleta: Paleta;
  /** El edificio principal. Se prueban del más grande al más chico; `sotano` es cuánto cava. */
  salones: readonly Plano[];
  sotano: number;
  planos: readonly Plano[];
  /** Lo que hay en el medio de la plaza y alrededor. */
  plaza(p: Pincel, azar: Azar): void;
  /** Un árbol o un adorno para los patios. */
  patio(p: Pincel, azar: Azar): void;
  /** Bloques sin los que no se puede hacer. */
  usa: readonly string[];
  roles: readonly Rol[];
  nombres: { ella: readonly string[]; el: readonly string[] };
  /** Cómo se ve cada uno. `n` lo hace distinto de los demás. */
  aspecto(rol: Rol, n: number): Omit<Personaje, 'pinta'> & { pinta: (p: Personaje) => Ropa };
}

export interface Edificio { plano: string; giro: number; /** El medio del frente, a la altura del piso. */ pos: Vec3; ancho: number; fondo: number }
/** Una ciudad ya construida. */
export interface Ciudad {
  /** La del pueblo del que nació: el medio de la plaza que tenía. */
  clave: string;
  /** El medio de la plaza nueva, a la altura de los pies. */
  centro: Vec3;
  cultura: string;
  edificios: Edificio[];
  camas: Vec3[];
  puesto: Vec3;
  muelle: Vec3;
  /** Lugares con nombre. */
  lugares: Record<string, Vec3[]>;
  puertas: Vec3[];
  antes: Celdas;
  obra: Celdas;
}
