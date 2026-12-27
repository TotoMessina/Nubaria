import { crearAzar, hashTexto } from '../../motor/azar';
import type { Cultura } from '../ciudades/tipos';
import { PRECIOS } from '../pueblo/economia';
import { SE_PAGA, type Tipo } from './catalogo';
import type { Mia } from './cuentas';

export type Puesto = 'ventas' | 'compras' | 'encargado';
export type Rasgo = 'puntual' | 'veloz' | 'ahorrativo' | 'veterano' | 'dormilon';
/** Alguien que trabaja en un negocio propio. `dias` es la experiencia que tiene. */
export interface Empleado { nombre: string; ella: boolean; /** De acá sale la cara. */ semilla: number; puesto: Puesto; rasgo: Rasgo; dias: number; /** Ya recibió un premio hoy. */ premio?: boolean }

/** `sueldo` es qué parte de la ganancia de un día surtido se lleva. */
export const PUESTOS: Readonly<Record<Puesto, { nombre: string; que: string; sueldo: number }>> = {
  ventas: { nombre: 'Ventas', que: 'Atiende a la gente: se vende más.', sueldo: 0.12 },
  compras: { nombre: 'Compras', que: 'Consigue lo que hace falta y lo paga con la caja: nunca más hay que surtirlo.', sueldo: 0.1 },
  encargado: { nombre: 'Gerencia', que: 'Resuelve los problemas de un día para el otro. La caja guarda el doble, y se retira desde cualquier negocio.', sueldo: 0.12 },
};
export const RASGOS: Readonly<Record<Rasgo, { dicen: string; sueldo: number; aprende: number; dias: number }>> = {
  puntual: { dicen: 'Llega siempre a horario.', sueldo: 1, aprende: 1, dias: 0 },
  veloz: { dicen: 'Aprende el doble de rápido.', sueldo: 1.1, aprende: 2, dias: 0 },
  ahorrativo: { dicen: 'Pide poco sueldo.', sueldo: 0.75, aprende: 1, dias: 0 },
  veterano: { dicen: 'Ya sabe el oficio, y lo cobra.', sueldo: 1.2, aprende: 1, dias: 6 },
  dormilon: { dicen: 'Duerme de más: cobra la mitad y aprende lento.', sueldo: 0.5, aprende: 0.5, dias: 0 },
};
/** Días para llegar a cada nivel, cuánto más se vende con cada uno, y cuánto de más paga la mercadería quien compra. */
export const DESDE = [0, 6, 16] as const, NIVELES = ['aprende el oficio', 'conoce el oficio', 'es de lo mejor'] as const, VENDE = [0.3, 0.4, 0.5] as const, RECARGO = [1.3, 1.15, 1] as const;
/** Lo que suma un premio, en días de experiencia, y lo que cuesta, en sueldos. Contratar cuesta lo mismo. */
export const PREMIO = { dias: 2, sueldos: 2 } as const;
/** Mañanas seguidas sin cobrar que aguanta alguien. */
export const AGUANTA = 3;
/** Cada cuántos días se presenta gente nueva, y cuántos. */
const CAMBIAN = 2, SE_PRESENTAN = 3;

export const nivelDe = (e: Empleado): 0 | 1 | 2 => (e.dias >= DESDE[2] ? 2 : e.dias >= DESDE[1] ? 1 : 0);
export const conPuesto = (m: Mia, p: Puesto): Empleado | undefined => m.gente?.find((e) => e.puesto === p);
/** Entra uno por cada nivel del negocio, y uno solo en cada puesto. */
export const lugarPara = (m: Mia, p: Puesto): boolean => (m.gente?.length ?? 0) < m.nivel && !conPuesto(m, p);
/** Lo que cobra por día. Sube cuando se amplía el negocio, porque hay más trabajo. */
export const sueldoDe = (t: Tipo, m: Mia, e: Pick<Empleado, 'puesto' | 'rasgo'>): number => Math.max(1, Math.round((t.precio / SE_PAGA.negocio) * (1 + (m.nivel - 1) / 2) * PUESTOS[e.puesto].sueldo * RASGOS[e.rasgo].sueldo));
/** Lo que gasta por día quien hace las compras. */
export function mercaderia(t: Tipo, e: Empleado): number {
  const [lote, vale] = PRECIOS[t.surte![0]] ?? [1, 1];
  return Math.ceil((t.surte![1] / lote) * vale * RECARGO[nivelDe(e)]);
}

/** Quiénes de la ciudad buscan trabajo hoy en un negocio: siempre los mismos hasta que cambian. */
export function candidatos(clave: string, m: Mia, puesto: Puesto, nombres: Cultura['nombres']): Empleado[] {
  const azar = crearAzar(hashTexto(`${clave}:${puesto}:${Math.floor((m.edad ?? 0) / CAMBIAN)}:${m.contrato ?? 0}`)), quedan = Object.keys(RASGOS) as Rasgo[], l: Empleado[] = [];
  while (l.length < SE_PRESENTAN) {
    const ella = azar() < 0.5, lista = nombres[ella ? 'ella' : 'el'], nombre = lista[Math.floor(azar() * lista.length)]!, semilla = Math.floor(azar() * 1e6), [rasgo] = quedan.splice(Math.floor(azar() * quedan.length), 1);
    if ([...l, ...(m.gente ?? [])].some((e) => e.nombre === nombre)) { quedan.push(rasgo!); continue; }
    l.push({ nombre, ella, semilla, puesto, rasgo: rasgo!, dias: RASGOS[rasgo!].dias });
  }
  return l;
}
export function contratar(m: Mia, e: Empleado): boolean {
  if (!lugarPara(m, e.puesto)) return false;
  (m.gente ??= []).push({ ...e });
  m.contrato = (m.contrato ?? 0) + 1;
  return true;
}
export function despedir(m: Mia, e: Empleado): void { m.gente = m.gente?.filter((x) => x !== e) ?? []; }
