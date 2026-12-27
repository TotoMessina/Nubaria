import { SE_PAGA, type Tipo } from './catalogo';
import { AGUANTA, conPuesto, type Empleado, mercaderia, nivelDe, RASGOS, sueldoDe, VENDE } from './empleados';
import { CALMA, frena, type Clase, type Problema } from './problemas';

/** Lo que se guarda de cada propiedad. */
export interface Mia {
  /** De 1 a 3. Sólo los negocios se amplían. */
  nivel: number;
  /** Monedas que esperan a que las vayan a buscar. */
  caja: number;
  /** Días que le quedan con lo que se le dejó. */
  dias: number;
  /** Una casa con inquilinos no se usa. */
  alquilada?: boolean;
  /** Quiénes trabajan acá, y cuántos se contrataron. */
  gente?: Empleado[];
  contrato?: number;
  /** Mañanas que pasaron desde que se compró, y las seguidas en que no alcanzó para los sueldos. */
  edad?: number;
  debe?: number;
  /** Lo que hay que resolver, cuál fue el anterior, y las mañanas tranquilas que quedan. */
  problema?: Problema;
  ultimo?: Clase;
  calma?: number;
}
export const nueva = (): Mia => ({ nivel: 1, caja: 0, dias: 0, calma: CALMA });
export const NIVEL_MAX = 3, DIAS_MAX = 6, CORAZONES = { casa: 1, negocio: 2 } as const;
/** Días de ganancia que entran en la caja, y qué parte del precio vuelve al vender. */
const CAJA = 5, VUELVE = 0.7;
/** Lo que queda de la ganancia mientras hay un problema. */
const FRENADO = 0.5;

/** Lo que se vende por día, antes de los gastos. Un negocio sin surtir da la mitad. */
export function gana(t: Tipo, m: Mia, surtido = m.dias > 0): number {
  if (t.clase === 'casa') return m.alquilada ? Math.round(t.precio / SE_PAGA.casa) : 0;
  const vende = conPuesto(m, 'ventas');
  return Math.round((t.precio / SE_PAGA.negocio) * (1 + (m.nivel - 1) / 2) * (surtido ? 1 : 0.5) * (1 + (vende ? VENDE[nivelDe(vende)] : 0)));
}
export const tope = (t: Tipo, m: Mia): number => CAJA * gana(t, m, true) * (conPuesto(m, 'encargado') ? 2 : 1);
export const sueldos = (t: Tipo, m: Mia): number => (m.gente ?? []).reduce((s, e) => s + sueldoDe(t, m, e), 0);
/** Lo que queda por día, con los gastos ya pagos. */
export function limpio(t: Tipo, m: Mia): number {
  const compra = m.dias > 0 ? undefined : conPuesto(m, 'compras');
  return Math.round(gana(t, m, m.dias > 0 || !!compra) * (frena(m) ? FRENADO : 1)) - sueldos(t, m) - (compra ? mercaderia(t, compra) : 0);
}
/** Lo que cuesta pasar al nivel que sigue; null si ya no hay más. */
export const ampliar = (t: Tipo, m: Mia): number | null => (t.clase === 'casa' || m.nivel >= NIVEL_MAX ? null : Math.round((t.precio * (0.3 + 0.3 * m.nivel)) / 10) * 10);
/** Lo que se recibe al venderla: una parte de lo que se puso, y lo que haya en la caja. */
export function venta(t: Tipo, m: Mia): number {
  let puesto = t.precio;
  for (let nivel = 1; nivel < m.nivel; nivel++) puesto += ampliar(t, { ...m, nivel })!;
  return Math.round(puesto * VUELVE) + m.caja;
}
/** Pasa un día. Devuelve lo que entró en la caja; es negativo si los gastos fueron más. */
export function amanecer(t: Tipo, m: Mia): number {
  const n = limpio(t, m), era = m.caja;
  m.debe = n + era < 0 ? (m.debe ?? 0) + 1 : 0;
  m.caja = n > 0 ? Math.max(era, Math.min(tope(t, m), era + n)) : Math.max(0, era + n);
  m.dias = Math.max(0, m.dias - 1);
  m.edad = (m.edad ?? 0) + 1;
  for (const e of m.gente ?? []) { e.dias += RASGOS[e.rasgo].aprende; delete e.premio; }
  return m.caja - era;
}
/** Quién se va porque hace días que no cobra: el último que entró. */
export function seCansa(m: Mia): Empleado | undefined {
  if ((m.debe ?? 0) < AGUANTA) return undefined;
  m.debe = 0;
  return m.gente?.pop();
}
/** Cuántos días se le pueden sumar con lo que se lleva encima. */
export const surtir = (t: Tipo, m: Mia, hay: number): number => (t.surte ? Math.min(DIAS_MAX - m.dias, Math.floor(hay / t.surte[1])) : 0);
