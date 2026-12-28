import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { armarEncargo } from '../trabajos/encargos';
import { armarReparto } from '../trabajos/reglas';
import type { Bando, Favor, Nivel } from './reglas';

/** `cuando`: a qué hora se hace la vuelta. `que` es lo que se lleva en un recado. */
export interface Guion { vuelta: { titulo: string; pide: string; que: string; cuando: 'dia' | 'noche'; luego: string; toca: string; listo: string }; recado: { titulo: string; pide: string; que: string; aviso: string; listo: string; tienta: string } }
export const GUIONES: Readonly<Record<Bando, Guion>> = {
  corona: {
    vuelta: { titulo: 'Avisos de la reina', pide: 'Hay que pegar un aviso en algunas puertas. Dice que va a haber más avisos.', que: 'puertas', cuando: 'dia', luego: 'Los avisos se pegan de día, para que alguien los lea.', toca: 'Pegaste el aviso. Quedó casi derecho.', listo: 'Están todos los avisos.' },
    recado: { titulo: 'La carta con sello', pide: 'Una carta de la reina quedó en la puerta equivocada. Traela sin abrirla. Sobre todo sin abrirla.', que: 'la carta con sello', aviso: 'Tenés la carta. El sello está entero.', listo: '«¿Sin abrir? ¡Sin abrir! La reina va a estar encantada, y yo voy a conservar el puesto.»', tienta: 'A más de uno le gustaría saber qué escribe la reina.' },
  },
  magos: {
    vuelta: { titulo: 'Chispas sueltas', pide: 'De noche se nos escapan chispas de los candiles. Son mansas, pero alguien tiene que juntarlas antes de que aprendan a abrir ventanas.', que: 'chispas', cuando: 'noche', luego: 'Las chispas sueltas sólo se ven de noche.', toca: 'La chispa se te sube a la manga.', listo: 'Juntaste todas las chispas.' },
    recado: { titulo: 'El libro que muerde', pide: 'Prestamos un libro y no volvió. No es que no quieran devolverlo: es que muerde. Agarralo del lomo.', que: 'el libro que muerde', aviso: 'Tenés el libro. Gruñe un poco.', listo: '«¡Ahí estás, bichito! ¿Te trató bien? Le caíste bien, eh. A mí todavía me falta un dedo del guante.»', tienta: 'Un libro así vale para mucha gente, y no toda sabe leer.' },
  },
  bandada: {
    vuelta: { titulo: 'Devolver lo ajeno', pide: 'Hay cosas de Grajo que ya tienen dueño. Van a su puerta, de noche y sin golpear.', que: 'puertas', cuando: 'noche', luego: 'Esto se deja de noche, cuando no hay nadie mirando.', toca: 'Lo dejaste en la puerta, sin hacer ruido.', listo: 'Cada cosa está con su dueño.' },
    recado: { titulo: 'La bolsa sin nombre', pide: 'Hay una bolsa esperando en una puerta. No preguntes. Y mejor de noche: de día la ve cualquiera.', que: 'la bolsa sin nombre', aviso: 'Tenés la bolsa. Suena a llaves.', listo: '«Llegó entera. Son las llaves de media ciudad: la gente las pierde y nosotros las devolvemos. Qué te creías.»', tienta: 'Esa bolsa le interesa a más de uno.' },
  },
};
/** Monedas: por un recado, por cada lugar de una vuelta, y lo que ofrece otro bando por lo que se lleva. */
const RECADO = 24, FIJO = 8, POR_LUGAR = 5;
export const OFRECE = 40;
const pagaCon = (n: number, nivel: Nivel): number => Math.round(n * (nivel < 0 ? 0.6 : 1 + nivel * 0.15));

/** Un favor para hacer en esa ciudad, desde donde está quien lo pide. null si no hay adónde ir. */
export function armarFavor(m: Mundo, c: Ciudad, b: Bando, desde: Vec3, nivel: Nivel, azar: () => number): Favor | null {
  const largo = (nivel > 0 ? nivel : 0) + 1, recado = azar() < 0.5, base = { bando: b, ciudad: c.clave, lleva: false };
  const puertas = () => armarReparto(m, c, desde, recado ? 3 : largo, azar)?.paradas ?? [];
  if (recado) {
    // El lugar más lejano, para que haya camino en el que pensarlo.
    const [p] = puertas().sort((x, y) => metros(y, desde) - metros(x, desde));
    if (p) return { ...base, clase: 'recado', puntos: [p], total: 1, paga: pagaCon(RECADO, nivel) };
  }
  const l = b === 'magos' ? armarEncargo(m, c, desde, Math.min(3, largo), () => true, azar)?.puntos ?? [] : puertas();
  return l.length ? { ...base, clase: 'vuelta', puntos: l, total: l.length, paga: pagaCon(FIJO + POR_LUGAR * l.length, nivel) } : null;
}
const metros = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** El lugar del favor en el que está parado, o -1. */
export const enLugar = (f: Favor, [x, y, z]: Readonly<Vec3>): number => (f.lleva ? -1 : f.puntos.findIndex((p) => Math.hypot(p[0] + 0.5 - x, p[2] + 0.5 - z) < 1.7 && Math.abs(p[1] - y) < 1.8));
