import type { Vec3 } from '../../motor/tipos';
import type { Casilla } from './deposito';
import { ADORNOS, calificar, type Cuentas } from '../casa/reglas';
import { platoDe } from '../cocina/platos';
import { type Cosas, PRECIOS } from '../pueblo/economia';
import { AGUANTA, type Empleado, nivelDe, RASGOS, RECARGO } from '../propiedades/empleados';
import type { Caracter } from '../trato/reglas';

/* ---- Rubros ---- */
export type Rubro = 'comedor' | 'almacen' | 'taller';
type Clase = readonly [patron: RegExp, clase: string, nombre: string, ejemplo: string];
export interface DefRubro {
  nombre: string;
  que: string;
  /** Lo que se vende, dicho corto. */
  vende: string;
  /** Se quedan a comer: hacen falta sillas. */
  sienta: boolean;
  /** Lo que tiene que haber. Cada cosa distinta suma. */
  equipo: readonly Clase[];
  nombres: readonly string[];
}
const BARRA: Clase = [/^negocio:barra$/, 'barra', 'una barra al lado del mostrador', 'negocio:barra'], EXHIBIDOR: Clase = [/^negocio:exhibidor$/, 'exhibidor', 'un exhibidor', 'negocio:exhibidor'];
const COFRE: Clase = [/^baules:/, 'cofre', 'un cofre para guardar', 'baules:cofre'], ESTANTE: Clase = [/^muebles:estante$/, 'estante', 'un estante', 'muebles:estante'], MESA: Clase = [/^muebles:mesa$/, 'mesa', 'una mesa', 'muebles:mesa'];
const MUSICA: Clase = [/^(necesidades:guitarra|muebles:(piano|tocadiscos))$/, 'musica', 'una guitarra', 'necesidades:guitarra'], ASIENTO: Clase = [/^(muebles:silla|necesidades:sillon|vecindad:banco)$/, 'silla', 'una silla', 'muebles:silla'];
export const RUBROS: Readonly<Record<Rubro, DefRubro>> = {
  comedor: {
    nombre: 'Comedor', que: 'La gente se sienta, come y charla. Pide sillas y platos cocinados.', vende: 'comida cocinada', sienta: true,
    equipo: [MESA, ASIENTO, [/^muebles:hogar$/, 'fuego', 'un hogar a leña', 'muebles:hogar'], BARRA, COFRE, MUSICA, [/^necesidades:lavamanos$/, 'lavamanos', 'un lavamanos', 'necesidades:lavamanos'], [/^necesidades:tablero$/, 'juegos', 'una mesa de juegos', 'necesidades:tablero']],
    nombres: ['La Cuchara Contenta', 'El Buen Provecho', 'La Olla Feliz', 'El Rincón Tibio', 'La Mesa Larga', 'Pan y Nubes'],
  },
  almacen: {
    nombre: 'Almacén', que: 'De todo un poco: cosechas, pesca, madera y lana. Entran, compran y siguen.', vende: 'cosechas, pesca, madera y lana', sienta: false,
    equipo: [EXHIBIDOR, BARRA, COFRE, ESTANTE, MESA, ASIENTO, [/^muebles:reloj$|^muebles:cuadro$/, 'pared', 'un cuadro', 'muebles:cuadro'], [/^necesidades:lavamanos$/, 'lavamanos', 'un lavamanos', 'necesidades:lavamanos']],
    nombres: ['El Trueque', 'Lo de Siempre', 'La Alacena', 'Ramos Generales', 'El Canasto', 'La Esquina'],
  },
  taller: {
    nombre: 'Taller', que: 'Metales, lámparas, ladrillos y piedras. Se vende menos por persona, pero cada cosa vale más.', vende: 'metales, lámparas, ladrillos y piedras', sienta: false,
    equipo: [[/^mesa:trabajo$/, 'trabajo', 'una mesa de trabajo', 'mesa:trabajo'], [/^(maquinas:(horno|sierra|prensa|molino|taladro|cosechadora|ordenadora|esquiladora)|molienda:(lavadora|molino)$)/, 'maquina', 'una máquina', 'maquinas:horno'], EXHIBIDOR, BARRA, COFRE, ESTANTE, [/^muebles:hogar$/, 'fuego', 'un hogar a leña', 'muebles:hogar'], ASIENTO],
    nombres: ['El Yunque', 'Manos a la Obra', 'La Chispa', 'Tuerca y Tornillo', 'El Buen Filo', 'La Fragua Chica'],
  },
};
const DE_TALLER = /^(maquinas:|molienda:(hierro|cobre)|prisma:|cuevas:|horizonte:oro|volcan:|altura:celestita|base:(lampara|ladrillo|tabla|pizarra))/;
/** Lo que no se compra al pasar: el diamante. */
const NUNCA = /^base:esquirla$/;

/** Lo más que alguien paga por una sola cosa: los peces raros son para el mercado. */
const MAXIMO = 9;

/** Lo que vale una unidad, en monedas. 0 si nadie lo compraría. */
export function vale(id: string): number {
  if (NUNCA.test(id)) return 0;
  const p = PRECIOS[id];
  // Un plato que el mercado no compra vale por lo que llena.
  return p ? p[1] / p[0] : Math.round((platoDe(id)?.nuevo?.cura ?? 0) * 0.4);
}
export function seVende(rubro: Rubro, id: string): boolean {
  if (!vale(id) || vale(id) > MAXIMO) return false;
  const plato = !!platoDe(id), taller = DE_TALLER.test(id);
  return rubro === 'comedor' ? plato : rubro === 'taller' ? taller : !plato && (!taller || id === 'base:tabla');
}

/* ---- La nota del local ---- */
export const NIVELES = [
  { desde: 0, nombre: 'Puesto', viene: 3 },
  { desde: 25, nombre: 'Local sencillo', viene: 5 },
  { desde: 45, nombre: 'Buen local', viene: 7 },
  { desde: 65, nombre: 'Local de confianza', viene: 9 },
  { desde: 85, nombre: 'Local famoso', viene: 12 },
] as const;
export type Parte = 'tamano' | 'luz' | 'equipo' | 'adornos';
export const PARTES: Readonly<Record<Parte, string>> = { tamano: 'Tamaño', luz: 'Luz', equipo: 'Equipo', adornos: 'Adornos' };
export const TOPE = 25;
export interface Nota { total: number; partes: Record<Parte, number>; nivel: number }
/** Lo que hay en un local: lo de una casa, y lo que sirve para trabajar. */
export interface Vista { cuentas: Cuentas; equipo: string[]; asientos: number }

export const claseEn = (rubro: Rubro, id: string): string | undefined => RUBROS[rubro].equipo.find(([p]) => p.test(id))?.[1];
/** De 0 a 100. El tamaño, la luz y los adornos se miran como en una casa. */
export function puntuar(rubro: Rubro, v: Vista): Nota {
  const { tamano, luz, adornos } = calificar(v.cuentas).partes, partes = { tamano, luz, equipo: Math.round((v.equipo.length / RUBROS[rubro].equipo.length) * TOPE), adornos };
  const total = Object.values(partes).reduce((a, b) => a + b, 0);
  return { total, partes, nivel: NIVELES.reduce((n, x, i) => (total >= x.desde ? i : n), 0) };
}
/** Lo que más le sumaría ahora. Vacío si no le falta nada. */
export function falta(rubro: Rubro, v: Vista, n: Nota, existe: (id: string) => boolean = () => true): string {
  const d = RUBROS[rubro], [p] = (Object.keys(PARTES) as Parte[]).sort((a, b) => n.partes[a] - n.partes[b]);
  // Sin dónde sentarse, un comedor no es un comedor.
  if (d.sienta && v.asientos < 2) return 'dos sillas para que se sienten a comer';
  if (n.partes[p!] >= TOPE) return '';
  if (p === 'tamano') return 'más lugar';
  if (p === 'luz') return v.cuentas.luces * 14 < v.cuentas.piso ? 'otra lámpara' : 'ventanas';
  if (p === 'adornos') return ADORNOS.find(([, clase, , ejemplo]) => ejemplo && !v.cuentas.adornos.includes(clase || ejemplo) && existe(ejemplo))?.[2] ?? 'algún recuerdo de tus viajes';
  return d.equipo.find(([, clase, , ejemplo]) => !v.equipo.includes(clase) && existe(ejemplo))?.[2] ?? 'otra cosa para trabajar';
}

/* ---- Precios ---- */
export const CARTA = [
  { nombre: 'Barato', por: 0.8, gusta: 0.4 },
  { nombre: 'Precio justo', por: 1, gusta: 0 },
  { nombre: 'Caro', por: 1.3, gusta: -0.9 },
] as const;
/** En un lugar lindo se paga más por lo mismo, de a poco. */
const DE_MAS = 0.12;
export const cobra = (nivel: number, precio: number): number => (1 + nivel * DE_MAS) * CARTA[precio]!.por;
/** Monedas que alguien piensa gastar, a precio de mercado. */
const BOLSILLO = [3, 7] as const, POCO = 1.4;
/** Porciones que alguien come de una sentada. */
const PORCIONES = 2;
export interface Pedido { id: string; cantidad: number; paga: number }
/** Lo que elige alguien de lo que hay. Null si no hay nada para su bolsillo. */
export function elegir(rubro: Rubro, hay: Cosas, nivel: number, precio: number, azar: () => number = Math.random): Pedido | null {
  const lleva = BOLSILLO[0] + azar() * (BOLSILLO[1] - BOLSILLO[0]), l = Object.keys(hay).filter((id) => hay[id]! > 0 && seVende(rubro, id) && vale(id) <= lleva * POCO);
  if (!l.length) return null;
  const id = l[Math.floor(azar() * l.length)]!, cantidad = Math.max(1, Math.min(hay[id]!, RUBROS[rubro].sienta ? PORCIONES : 12, Math.floor(lleva / vale(id))));
  return { id, cantidad, paga: Math.max(1, Math.round(cantidad * vale(id) * cobra(nivel, precio))) };
}

/* ---- Opiniones ---- */
export type Atencion = 'vos' | 'empleado' | 'nadie';
const ATIENDE: Readonly<Record<Atencion, number>> = { vos: 1, empleado: 0.6, nadie: -0.4 };
const HUMOR: Readonly<Record<Caracter, number>> = { alegre: 0.3, timido: 0, grunon: -0.5, romantico: 0.2, curioso: 0.1, tranquilo: 0.1 };
export interface Paso { nota: Nota; precio: number; atencion: Atencion; /** Quería sentarse y no había dónde. */ dePie: boolean; /** Cosas distintas a la venta. */ surtido: number; /** Se fue con las manos vacías. */ nada: boolean; caracter: Caracter }
/** De 1 a 5 estrellas. */
export function estrellas(p: Paso): number {
  if (p.nada) return p.caracter === 'grunon' ? 1 : 2;
  const n = 1.1 + (p.nota.total / 100) * 2.7 + ATIENDE[p.atencion] + CARTA[p.precio]!.gusta + (p.dePie ? -0.7 : 0) + (p.surtido >= 4 ? 0.3 : 0) + HUMOR[p.caracter];
  return Math.max(1, Math.min(5, Math.round(n)));
}
const VIDA = 0.14;
/** La fama del local, de 1 a 5: se mueve de a poco con cada opinión. */
export const promediar = (fama: number, e: number): number => fama + (e - fama) * VIDA;
/** Cuánta gente viene hoy. */
export const viene = (nivel: number, fama: number): number => Math.max(2, Math.round(NIVELES[nivel]!.viene * (0.55 + fama * 0.13)));
/** Lo que se deja de propina si atendiste vos y salió contento. */
export const propina = (paga: number, e: number, a: Atencion): number => (a === 'vos' && e >= 4 ? Math.max(1, Math.round(paga * (e - 3) * 0.12)) : 0);

/* ---- Lo que se guarda ---- */
export interface Opinion { dia: number; nombre: string; estrellas: number; texto: string }
export interface Local {
  pos: Vec3;
  rubro: Rubro | null;
  nombre: string;
  abierto: boolean;
  /** Lugar en `CARTA`. */
  precio: number;
  cosas: Casilla[];
  caja: number;
  fama: number;
  /** Mañanas desde que abrió, y gente que vino hoy. */
  edad: number;
  hoy: number;
  /** Lo que se vendió hoy: mañana lo repone quien hace las compras. */
  salio: Cosas;
  entro: number;
  total: number;
  /** El nivel más alto que se festejó. */
  mejor: number;
  opiniones: Opinion[];
  gente: Empleado[];
  contrato: number;
  debe: number;
  /** El último día que vino cada vecino. */
  vino: Record<string, number>;
}
export const CASILLAS = 18, OPINIONES = 6, LOCALES = 3;
export const nuevo = (pos: Vec3): Local => ({ pos: [...pos], rubro: null, nombre: '', abierto: true, precio: 1, cosas: Array.from({ length: CASILLAS }, () => null), caja: 0, fama: 3, edad: 0, hoy: 0, salio: {}, entro: 0, total: 0, mejor: 0, opiniones: [], gente: [], contrato: 0, debe: 0, vino: {} });
export function opinar(l: Local, o: Opinion): void { l.opiniones = [o, ...l.opiniones].slice(0, OPINIONES); l.fama = promediar(l.fama, o.estrellas); }

/* ---- La gente que trabaja ---- */
export type Tarea = 'ventas' | 'compras';
export const TAREAS: Readonly<Record<Tarea, { nombre: string; que: string; parte: number }>> = {
  ventas: { nombre: 'Atención', que: 'Atiende a la gente, estés o no estés.', parte: 0.1 },
  compras: { nombre: 'Compras', que: 'Cada mañana repone lo que se vendió ayer, y lo paga con la caja.', parte: 0.07 },
};
/** Quienes entran a trabajar según el nivel del local. */
export const lugares = (nivel: number): number => Math.min(2, nivel);
/** Lo que paga alguien, en promedio: de ahí salen los sueldos. */
const GASTA = 5;
export const sueldo = (nivel: number, e: Pick<Empleado, 'puesto' | 'rasgo'>): number => Math.max(1, Math.round(NIVELES[nivel]!.viene * GASTA * cobra(nivel, 1) * TAREAS[e.puesto as Tarea].parte * RASGOS[e.rasgo].sueldo));
export const conTarea = (l: Local, t: Tarea): Empleado | undefined => l.gente.find((e) => e.puesto === t);
/** Sin nadie de este lado del mostrador vienen menos: la cara conocida también vende. */
export const LEJOS = 0.7;

export interface Manana { sueldos: number; compras: number; seFue?: Empleado; trajo: Cosas }
/** Pasa un día. `entra` guarda lo que se compró y devuelve cuánto entró. */
export function amanecer(l: Local, nivel: number, entra: (id: string, k: number) => number): Manana {
  const m: Manana = { sueldos: 0, compras: 0, trajo: {} };
  l.edad++;
  const debe = l.gente.reduce((s, e) => s + sueldo(nivel, e), 0);
  m.sueldos = Math.min(l.caja, debe);
  l.caja -= m.sueldos;
  l.debe = m.sueldos < debe ? l.debe + 1 : 0;
  for (const e of l.gente) e.dias += RASGOS[e.rasgo].aprende;
  const compra = conTarea(l, 'compras');
  if (compra) for (const [id, k] of Object.entries(l.salio)) {
    const cada = vale(id) * RECARGO[nivelDe(compra)], n = entra(id, Math.min(k, Math.floor(l.caja / cada))), cuesta = Math.min(l.caja, Math.ceil(n * cada));
    if (!n) continue;
    l.caja -= cuesta; m.compras += cuesta; m.trajo[id] = n;
  }
  if (l.debe >= AGUANTA) { l.debe = 0; const e = l.gente.pop(); if (e) m.seFue = e; }
  l.hoy = 0; l.salio = {}; l.entro = 0;
  return m;
}
