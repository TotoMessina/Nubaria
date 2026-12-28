import { rayo } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** De 0 a 3 estrellas. Por cada una: cuántos guardias salen, a cuántos bloques por segundo corren (quien juega corre a 7,2 y camina a 4,6) y la multa. */
export const MAX = 3, CUANTOS = [0, 1, 2, 4] as const, CORREN = [0, 5.4, 5.8, 6.2] as const, MULTA = [0, 10, 25, 50] as const;
/** La multa nunca pasa de esta parte de lo que se lleva encima. */
export const PARTE = 0.2;
/** Segundos sin que lo vean para que se vaya una estrella, y cuánto más rápido pasan agachado o lejos de la ciudad. */
export const ESCONDERSE = 9, AGACHADO = 1.6, AFUERA = 2;
/** Cosas rotas que se perdonan antes de llamar a la guardia, y sustos con un vehículo. */
export const ROTOS = 3, SUSTOS = 2;
/** Hojas para barrer en vez de pagar, por estrella. */
export const HOJAS = 3;

export interface Guardado {
  estrellas: number;
  /** De qué ciudad es la guardia que lo busca. */
  ciudad: string;
  /** Lo que se hizo hoy, para avisar antes de llamar a nadie. */
  rotos: number; sustos: number;
  /** Hojas que quedan por barrer, y en qué ciudad. */
  barrer: Vec3[]; deuda: string;
}
export const nuevo = (): Guardado => ({ estrellas: 0, ciudad: '', rotos: 0, sustos: 0, barrer: [], deuda: '' });

export const multaDe = (estrellas: number, lleva: number): number => Math.min(MULTA[estrellas] ?? 0, Math.floor(lleva * PARTE));
/** Las que quedan después de `seg` escondido, y lo que ya corre para la próxima. */
export function perder(estrellas: number, seg: number): { estrellas: number; seg: number } {
  while (estrellas > 0 && seg >= ESCONDERSE) { estrellas--; seg -= ESCONDERSE; }
  return { estrellas, seg: estrellas ? seg : 0 };
}
/** Si una travesura más ya llama a la guardia. */
export const llama = (g: Guardado, que: 'rotos' | 'sustos'): boolean => { if (++g[que] < (que === 'rotos' ? ROTOS : SUSTOS)) return false; g[que] = 0; return true; };
/** Qué tan fácil es que crean que fue sin querer: sólo por una estrella, y ayuda ser conocido. */
export const creen = (estrellas: number, fama: number): number => (estrellas === 1 ? Math.min(0.8, 0.35 + fama * 0.12) : 0);

const OJOS = 1.55;
/** Si entre dos lugares no hay nada que tape. Son los ojos de uno y el pecho del otro. */
export function libre(m: Mundo, de: Readonly<Vec3>, a: Readonly<Vec3>, alto = 1.1): boolean {
  const o: Vec3 = [de[0], de[1] + OJOS, de[2]], v: Vec3 = [a[0] - o[0], a[1] + alto - o[1], a[2] - o[2]], d = Math.hypot(...v);
  return d < 0.5 || !rayo(m, o, v.map((k) => k / d) as Vec3, d, true);
}
/** Si alguien parado en `de`, que mira hacia `rumbo`, ve a quien está en `a`. `medio` es la mitad de lo que abarca. */
export function ve(m: Mundo, de: Readonly<Vec3>, rumbo: number, a: Readonly<Vec3>, alcance: number, medio: number, alto = 1.1): boolean {
  const dx = a[0] - de[0], dz = a[2] - de[2], d = Math.hypot(dx, dz), giro = Math.atan2(dx, dz) - rumbo;
  if (d > alcance || Math.abs(a[1] - de[1]) > 5) return false;
  return Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro))) <= medio && libre(m, de, a, alto);
}

/** Lo que comparten con otros paquetes, en `juego.datos.guardias`. */
export interface GuardiasVivos {
  readonly estrellas: number;
  /** Los llama. `desde` es de dónde salen, si ya había alguno a la vista. */
  alerta(ciudad: string, estrellas: number, dice: string, desde?: readonly Vec3[]): void;
  /** Alguien se asustó por culpa de quien juega. Devuelve true si llamaron a la guardia; las primeras se perdonan. */
  susto(ciudad: string, dice: string): boolean;
  /** Se avisa cuando alcanzan a quien juega. Devuelve algo para sumar a lo que dice el guardia. */
  readonly alAtrapar: Set<() => string>;
}
export const guardiasDe = (j: Juego): GuardiasVivos | undefined => j.datos.guardias as GuardiasVivos | undefined;
