import type { Montana } from '../altura/lugares';
import { VIDA } from './dragon';

/** Día en que ataca por primera vez, días entre un ataque y otro, y días que tarda en volver uno vencido. */
export const PRIMERO = 4, CADA = 6, VUELVE = 8;
/** Parte del día en que sale a cazar, siempre con luz. */
export const DESDE = 0.3, HASTA = 0.45;
/** Cuánta vida más tiene cada vez que vuelve, y hasta cuántas veces. */
const MAS_VIDA = 0.2, TOPE = 4;
/** Ataques que hace antes de irse, y parte de la vida que aguanta perder lejos de su cumbre. */
export const ATAQUES = 6, AGUANTA = 0.35;

export const ESCAMA = 'dragon:escama', ESCUDO = 'dragon:escudo', PETO = 'dragon:peto';

export interface Guardado {
  /** Días que pasaron en toda la partida, viaje por donde viaje. */
  dia: number;
  /** La montaña donde duerme. */
  monte?: string;
  /** Día del próximo ataque. */
  proximo: number;
  /** Veces que se lo venció, y el día en que hay otro. */
  veces: number;
  vuelve: number;
  /** Ya se sabe dónde vive: sale en el mapa. */
  sabido?: boolean;
  /** Último día en que se avisó que viene. */
  avisado?: number;
}
export const nuevo = (dia = 0): Guardado => ({ dia, proximo: dia + PRIMERO, veces: 0, vuelve: 0 });
export const vive = (g: Guardado): boolean => g.dia >= g.vuelve;
export const vidaDe = (veces: number): number => Math.round(VIDA * (1 + MAS_VIDA * Math.min(TOPE, veces)));
export function vencer(g: Guardado): void { g.veces++; g.vuelve = g.dia + VUELVE; g.proximo = g.vuelve + CADA / 2; }

/** La cumbre más alta donde nadie construyó. */
export function elegir(montes: readonly Montana[], tocado: (m: Montana) => boolean): Montana | undefined {
  return montes.filter((m) => !tocado(m)).sort((a, b) => b.cima[1] - a.cima[1] || a.id.localeCompare(b.id))[0];
}

/** Lo que deja. La primera vez, más: después alcanza para reponer. */
export function botin(veces: number, azar: () => number = Math.random): [id: string, cantidad: number][] {
  const de = (a: number, b: number) => a + Math.floor(azar() * (b - a + 1));
  return veces ? [[ESCAMA, de(5, 7)], ['base:moneda', de(35, 55)], ['horizonte:oro', de(3, 5)], ['base:esquirla', 1]] : [[ESCAMA, 10], ['base:moneda', de(80, 110)], ['horizonte:oro', de(8, 10)], ['base:esquirla', 3]];
}

const RUMBOS = ['norte', 'noreste', 'este', 'sudeste', 'sur', 'sudoeste', 'oeste', 'noroeste'] as const;
/** Para qué lado queda algo. El norte es −z, como en el mapa. */
export const rumboA = (dx: number, dz: number): string => RUMBOS[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8]!;
