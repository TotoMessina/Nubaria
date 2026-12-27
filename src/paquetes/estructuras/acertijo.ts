import type { Vec3 } from '../../motor/tipos';

/** Qué pasa al prender un pebetero: `lugar` es el que le toca, y `van` cuántos hay bien prendidos. */
export type Paso = 'bien' | 'mal' | 'resuelto';
export const prender = (lugar: number, van: number, total: number): Paso => (lugar !== van + 1 ? 'mal' : lugar === total ? 'resuelto' : 'bien');
/** Un generador trabaja si hay alguien cerca, si no tiene una luz fuerte al lado y si no hizo ya bastantes. */
export const trabaja = (lejos: number, alumbrado: boolean, vivos: number): boolean => lejos < 15 && !alumbrado && vivos < 3;
/** ¿Está en la sala? `margen` la agranda o la achica hacia los costados; estar parado en el piso cuenta siempre. */
export const dentro = ({ desde, hasta }: { desde: Vec3; hasta: Vec3 }, p: Vec3, margen: number): boolean =>
  p.every((v, i) => { const k = i === 1 ? Math.max(0.1, margen) : margen; return v >= desde[i]! - k && v <= hasta[i]! + 1 + k; });
/** En cuántos tercios le bajó la vida. */
export const fase = (vida: number, total: number): number => (vida <= total / 3 ? 2 : vida <= (total * 2) / 3 ? 1 : 0);
