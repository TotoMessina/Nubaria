import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Color, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { alcanzar, celdaDe } from '../pueblo/caminos';

/** Lo que comparte la magia, en `juego.datos.magia`: qué hechizos sabe quien juega. */
export interface MagiaViva { sabe(hechizo: string): boolean; /** Le apaga esa parte del fulgor. */ apagar?(parte: number): void }
export type Cosa = 'farol' | 'papeles' | 'humo' | 'maceta' | 'cajon';
export interface Pedido { hechizo: string; nombre: string; signo: string; color: Color; cosa: Cosa; titulo: string; /** Cómo se cuentan. */ que: string; dice: string; listo: string }
/** Trabajos de mago: cada uno se hace con un hechizo, parado cerca de cada lugar. */
export const PEDIDOS: readonly Pedido[] = [
  { hechizo: 'chispa', nombre: 'Chispa', signo: '✨', color: '#ffd27a', cosa: 'farol', titulo: 'Encender faroles', que: 'faroles', dice: 'Se apagaron unos faroles y la escalera está en arreglo desde el año pasado.', listo: 'Ya se ve por dónde se camina.' },
  { hechizo: 'atraer', nombre: 'Atraer', signo: '🧲', color: '#9fd0ff', cosa: 'papeles', titulo: 'Juntar papeles', que: 'montones de papeles', dice: 'Alguien abrió la ventana del archivo. Los papeles están por toda la ciudad.', listo: 'Están todos. Falta ordenarlos, pero ésa es otra historia.' },
  { hechizo: 'empujon', nombre: 'Empujón', signo: '💨', color: '#c9b8ff', cosa: 'humo', titulo: 'Soplar el humo', que: 'nubes de humo', dice: 'A alguien se le quemó la comida, y a otro, y a otro. Hay humo que no se quiere ir.', listo: 'Se respira otra vez. Y se cocina con más cuidado.' },
  { hechizo: 'brote', nombre: 'Brote', signo: '🌱', color: '#a5e07a', cosa: 'maceta', titulo: 'Revivir macetas', que: 'macetas', dice: 'Todos creyeron que las regaba otro. Las macetas están mustias.', listo: 'Florecieron todas. Ahora sí hay quien las riegue.' },
  { hechizo: 'helada', nombre: 'Helada', signo: '❄️', color: '#bfe6ff', cosa: 'cajon', titulo: 'Enfriar el pescado', que: 'cajones', dice: 'Llegó mucho pescado y poco hielo. El olor ya tiene nombre propio.', listo: 'Fresco como recién sacado. Gracias, de parte de toda la cuadra.' },
];
export const pedido = (hechizo: string): Pedido => PEDIDOS.find((p) => p.hechizo === hechizo) ?? PEDIDOS[0]!;

export interface Encargo { clase: 'magia'; id: number; ciudad: string; hechizo: string; /** Los lugares que faltan, y cuántos eran. */ puntos: Vec3[]; total: number; paga: number }
/** Metros hasta los que se busca un lugar desde la plaza, entre uno y otro, y a los que llega el hechizo. */
const CIUDAD = 42, SEPARADOS = 8;
export const LLEGA = 4.5;
const POR_PUNTO = 5;

/** Un encargo para alguien que sabe esos hechizos. null si no sabe ninguno que sirva, o no hay lugar. */
export function armarEncargo(m: Mundo, c: Ciudad, desde: Vec3, nivel: number, sabe: (hechizo: string) => boolean, azar: () => number): Omit<Encargo, 'id'> | null {
  const puede = PEDIDOS.filter((p) => sabe(p.hechizo)), inicio = puede.length ? celdaDe(m, [desde[0] + 0.5, desde[1], desde[2] + 0.5]) : null;
  if (!inicio) return null;
  const lejos = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 2, a[2] - b[2]);
  // A cielo abierto: ni adentro de una casa ni bajo un puente.
  const l = alcanzar(m, inicio, 12000).lugares.filter((p) => Math.hypot(p[0] - c.centro[0], p[2] - c.centro[2]) < CIUDAD && m.cima(p[0], p[2]) <= p[1] && !m.liquido(...p)), puntos: Vec3[] = [], total = 2 + nivel;
  for (let i = 0; i < 600 && puntos.length < total && l.length; i++) {
    const p = l[Math.floor(azar() * l.length)]!;
    if (![inicio, ...puntos].some((q) => lejos(p, q) < SEPARADOS)) puntos.push([...p]);
  }
  if (puntos.length < 3) return null;
  return { clase: 'magia', ciudad: c.clave, hechizo: puede[Math.floor(azar() * puede.length)]!.hechizo, puntos, total: puntos.length, paga: Math.round(puntos.length * POR_PUNTO * (1 + (nivel - 1) * 0.16)) };
}
/** El lugar que alcanza ese hechizo desde ahí, o -1. */
export const alcanzaPunto = (e: Encargo, hechizo: string, [x, y, z]: Readonly<Vec3>): number =>
  (e.hechizo === hechizo ? e.puntos.findIndex((p) => Math.hypot(p[0] + 0.5 - x, p[2] + 0.5 - z) < LLEGA && Math.abs(p[1] - y) < 3) : -1);

/** Lo que comparten los trabajos, en `juego.datos.trabajos`. */
export interface TrabajosVivos {
  readonly hechos: Record<string, number>;
  /** Se lanza un hechizo cerca de un lugar del encargo. Devuelve dónde sirvió, o null si no había nada que hacer. */
  hechizo(j: Juego, id: string): Vec3 | null;
}
export const trabajosDe = (j: Juego): TrabajosVivos | undefined => j.datos.trabajos as TrabajosVivos | undefined;
