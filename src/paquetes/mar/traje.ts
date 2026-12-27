import type { Vec3 } from '../../motor/tipos';
import { HONDO_BAJADA, HONDO_FOSA } from './plano';

export const CASCO = 'mar:casco', TANQUE = 'mar:tanque', CINTURON = 'mar:cinturon', ALETAS = 'mar:aletas';
export const reforzado = (id: string): `mar:${string}` => `${id as `mar:${string}`}-reforzado`;
/** Segundos de aire de más, velocidad y luz de cada pieza: la común y la reforzada. */
const AIRE: Record<string, readonly [number, number]> = { [CASCO]: [74, 150], [TANQUE]: [60, 120] };
const NADA = [1.4, 1.8] as const;
const LUZ: readonly { color: Vec3; radio: number }[] = [{ color: [1, 0.88, 0.62], radio: 13 }, { color: [0.86, 0.97, 1], radio: 19 }];
/** Cuánto más rápido gasta el aire la presión en la bajada y en la fosa: sin casco, con el común y con el reforzado. */
const PRESION = [[1.5, 3], [1, 2], [1, 1]] as const;

export interface Traje { aire: number; aletas: number; lastre: boolean; /** 0 sin casco, 1 común, 2 reforzado. */ casco: 0 | 1 | 2; luz: { color: Vec3; radio: number } | null }
/** Lo que dan entre todas las piezas puestas. */
export function vestido(puesto: readonly string[]): Traje {
  const nivel = (id: string): 0 | 1 | 2 => (puesto.includes(reforzado(id)) ? 2 : puesto.includes(id) ? 1 : 0), de = (id: string) => { const n = nivel(id); return n ? AIRE[id]![n - 1]! : 0; };
  const aletas = nivel(ALETAS), luz = nivel(CINTURON);
  return { aire: de(CASCO) + de(TANQUE), aletas: aletas ? NADA[aletas - 1]! : 1, lastre: nivel(TANQUE) > 0 || luz > 0, casco: nivel(CASCO), luz: luz ? LUZ[luz - 1]! : null };
}
/** Cuánto más rápido se gasta el aire a esos metros de hondura. */
export const presionA = (hondo: number, casco: 0 | 1 | 2): number => (hondo > HONDO_FOSA ? PRESION[casco][1] : hondo > HONDO_BAJADA ? PRESION[casco][0] : 1);
export const detalles: Record<string, readonly [string, string]> = {
  [CASCO]: ['Puesto, suma 74 segundos de aire. En la bajada no te aprieta el agua', 'Puesto, suma 150 segundos de aire. Aguanta la presión de la fosa'],
  [TANQUE]: ['Puesto, suma 60 segundos de aire. Se recarga donde haya aire', 'Puesto, suma 120 segundos de aire. Se recarga donde haya aire'],
  [CINTURON]: ['Puesto, alumbra abajo del agua y te deja quedarte quieto sin flotar', 'Puesto, alumbra mucho más lejos abajo del agua'],
  [ALETAS]: ['Puestas, nadás un 40 % más rápido', 'Puestas, nadás un 80 % más rápido'],
};
