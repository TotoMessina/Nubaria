import type { Color } from '../../motor/tipos';
import type { Tono } from '../../render/animales';

/** Los estampados que se le pueden pedir a una prenda. */
export const DIBUJOS = { liso: 'Liso', rayas: 'Rayas', bastones: 'Bastones', cuadros: 'Cuadros', lunares: 'Lunares', rombos: 'Rombos', flores: 'Flores', guarda: 'Guarda', franja: 'Franja', mitades: 'Dos mitades', manchas: 'Manchas', estrellas: 'Estrellas' } as const;
export type Dibujo = keyof typeof DIBUJOS;
/** Sobre qué parte del cuerpo cae: cambia dónde va la franja. */
export type Parte = 'torso' | 'manga' | 'pierna' | 'pollera';

const resto = (x: number, k: number) => ((x % k) + k) % k;
/** Un motivo repetido y trabado: cada fila corrida media posición. Da la distancia al centro del más cercano. */
const cerca = (u: number, y: number, k: number): [number, number, number] => { const fila = Math.floor(y / k), a = resto(u + (fila % 2 ? k / 2 : 0), k) - k / 2, b = resto(y, k) - k / 2; return [Math.hypot(a, b), a, b]; };
/** ¿Va del segundo color ahí? `u` da la vuelta al cuerpo e `y` sube, los dos en metros. */
function lleva(d: Dibujo, u: number, y: number, parte: Parte): boolean {
  switch (d) {
    case 'liso': return false;
    case 'rayas': return resto(y, 0.05) < 0.021;
    case 'bastones': return resto(u + 0.0045, 0.036) < 0.009;
    case 'cuadros': return resto(u, 0.07) < 0.022 !== resto(y, 0.07) < 0.022;
    case 'lunares': return parte === 'pollera' ? cerca(u, y, 0.08)[0] < 0.018 : cerca(u, y, 0.048)[0] < 0.0115;
    case 'rombos': { const k = 0.078, a = Math.abs(resto(u, k) - k / 2), b = Math.abs(resto(y, k * 1.5) - k * 0.75) / 1.5; return a + b < k * 0.36; }
    case 'flores': { const [r, a, b] = cerca(u, y, parte === 'pollera' ? 0.105 : 0.068), k = parte === 'pollera' ? 1.6 : 1; return r > 0.005 * k && r < (0.0125 + 0.0065 * Math.cos(Math.atan2(b, a) * 5)) * k; }
    case 'estrellas': { const [r, a, b] = cerca(u, y, parte === 'pollera' ? 0.105 : 0.066); return r < (parte === 'pollera' ? 1.6 : 1) * (0.0105 + 0.0065 * Math.cos(Math.atan2(b, a) * 5 - Math.PI / 2)); }
    case 'manchas': return Math.sin(u * 41 + 2.1 * Math.sin(y * 33)) + Math.sin(y * 47 + 1.7 * Math.sin(u * 29 + 1)) > 0.75;
    case 'mitades': return parte === 'pierna' || parte === 'pollera' ? Math.abs(u) > 0.11 : u > 0;
    case 'franja': { const [b, alto] = { torso: [1.2, 0.034], manga: [-0.115, 0.022], pierna: [0.62, 0.03], pollera: [0.6, 0.03] }[parte] as [number, number]; return Math.abs(y - b) < alto; }
    case 'guarda': { const b = { torso: 1.21, manga: -0.13, pierna: 0.64, pollera: 0.6 }[parte], h = y - b, z = Math.abs(resto(u, 0.044) - 0.022) - 0.011; return Math.abs(Math.abs(h) - 0.042) < 0.006 || Math.abs(h - z * 1.6) < 0.0095; }
  }
}
export interface Estampado { dibujo: Dibujo; otro: Color }
/** El color de una tela con ese estampado. `eje` y `radio`: alrededor de qué da la vuelta. */
export function tenida(c: Color, t: Estampado | undefined, parte: Parte, radio: number, eje = 0): Tono {
  if (!t || t.dibujo === 'liso') return c;
  return (x, y, z) => (lleva(t.dibujo, Math.atan2(x - eje, z) * radio, y, parte) ? t.otro : c);
}
/** Lo mismo, pero sobre algo que ya tiene sus propios detalles: sólo cambia lo que es de la tela. */
export function sobre(tono: Tono, c: Color, t: Estampado | undefined, parte: Parte, radio: number): Tono {
  const f = tenida(c, t, parte, radio);
  if (typeof f === 'string') return tono;
  return (x, y, z, n) => { const q = typeof tono === 'string' ? tono : tono(x, y, z, n); return q === c ? f(x, y, z, n) : q; };
}
/** En los brazos de quien juega, que van acostados: z es el largo. */
export const enBrazo = (c: Color, t: Estampado | undefined): Tono => {
  if (!t || t.dibujo === 'liso') return c;
  return (x, y, z) => (lleva(t.dibujo, Math.atan2(x, y) * 0.07, t.dibujo === 'franja' || t.dibujo === 'guarda' ? z - 0.42 : z * 0.8, 'manga') ? t.otro : c);
};
