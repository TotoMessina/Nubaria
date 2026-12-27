import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import type { Isla, Vec3 } from '../../motor/tipos';
import { existentes, LABORES, posible, PROPIOS, type Cosas, type Mercado } from './economia';
import { alDia, PUEBLOS, type Datos } from './gente';
import { ALCANCE, enPueblo } from './registro';
import { lazosNuevos, leerLazos, type DatosLazos } from './lazos';
import type { Ruta } from './rutas';
import { vidaNueva, type DatosVida } from './vida';

export const ESTANDARTE = 'pueblo:estandarte', CAMA = 'pueblo:cama', PUERTA = 'pueblo:puerta';
export const PUESTO = 'pueblo:puesto', ALMACEN = 'pueblo:almacen', MERCADO = 'pueblo:mercado', MUELLE = 'pueblo:muelle';

export interface DatosPueblo {
  id: number;
  nombre: string;
  /** null si se sacó el estandarte: el pueblo espera a que lo planten en otro lado. */
  estandarte: Vec3 | null;
  gente: Datos[];
  /** La categoría más alta que se festejó. */
  nivel: number;
  deposito: Cosas;
  mercado: Mercado | null;
  /** Hoy no alcanzó la comida. */
  hambre: boolean;
  /** La ciudad a la que se parece, si se eligió una. */
  estilo?: string;
}
export interface DatosReino {
  /** El primero es la capital. */
  pueblos: DatosPueblo[];
  soles: number;
  miCama: Vec3 | null;
  /** Número para la próxima persona y para el próximo pueblo. */
  proximo: number;
  proximoPueblo: number;
  rutas: Ruta[];
  /** El rango más alto que se festejó. */
  rango: number;
  /** Pueblo al que se viajaba al guardar. */
  viaje: number | null;
  /** Lo tuyo: familia, títulos e historia. */
  vida: DatosVida;
  /** Lo que pasa entre los vecinos, lo que recuerdan y lo que piden. */
  lazos: DatosLazos;
}
export const reinoNuevo = (): DatosReino => ({ pueblos: [], soles: 0, miCama: null, proximo: 1, proximoPueblo: 1, rutas: [], rango: 0, viaje: null, vida: vidaNueva(), lazos: lazosNuevos() });

export const MAX_PUEBLOS = 6;
/** Metros entre un estandarte y otro, y vecinos que hacen falta en la capital para fundar el segundo. */
export const SEPARACION = 28, PARA_FUNDAR = 3;

export interface Rango { nombre: string; pueblos: number; vecinos: number; soles: number; premio?: [id: string, cantidad: number] }
/** Cuentan sólo los pueblos unidos a la capital por barco. */
export const RANGOS: readonly Rango[] = [
  { nombre: 'Tierra propia', pueblos: 0, vecinos: 0, soles: 0 },
  { nombre: 'Señorío', pueblos: 2, vecinos: 4, soles: 30 },
  { nombre: 'Liga de las islas', pueblos: 3, vecinos: 10, soles: 60, premio: ['cofres:engranaje', 2] },
  { nombre: 'Reino del cielo', pueblos: 4, vecinos: 18, soles: 120, premio: ['cofres:latido', 1] },
  { nombre: 'Imperio', pueblos: 5, vecinos: 30, soles: 300, premio: ['cofres:latido', 1] },
];
export const rangoDe = (pueblos: number, vecinos: number): number => RANGOS.reduce((n, x, i) => (pueblos >= x.pueblos && vecinos >= x.vecinos ? i : n), 0);

/** El pueblo al que pertenece un lugar: el del estandarte más cercano que llegue hasta ahí. */
export function puebloDe(pueblos: readonly DatosPueblo[], p: Vec3): DatosPueblo | null {
  let mejor: DatosPueblo | null = null, cerca = Infinity;
  for (const x of pueblos) {
    if (!enPueblo(x.estandarte, p)) continue;
    const d = Math.hypot(x.estandarte![0] - p[0], x.estandarte![2] - p[2]);
    if (d < cerca) { cerca = d; mejor = x; }
  }
  return mejor;
}

/** Los pueblos a los que se llega desde la capital siguiendo las rutas, con ella incluida. */
export function unidos(g: DatosReino): DatosPueblo[] {
  const capital = g.pueblos[0];
  if (!capital) return [];
  const vistos = new Set([capital.id]), cola = [capital.id];
  for (const id of cola) for (const x of g.rutas) {
    const otro = x.a === id ? x.b : x.b === id ? x.a : null;
    if (otro !== null && !vistos.has(otro)) { vistos.add(otro); cola.push(otro); }
  }
  return g.pueblos.filter((p) => vistos.has(p.id));
}
export const vecinosDe = (l: readonly DatosPueblo[]): number => l.reduce((s, p) => s + p.gente.length, 0);
/** Cada mañana, cada colonia unida manda un sol por vecino que haya comido. */
export const renta = (g: DatosReino): number => unidos(g).slice(1).reduce((s, p) => s + (p.hambre ? 0 : p.gente.length), 0);

export type Veredicto = { tipo: 'muda' | 'funda'; pueblo: DatosPueblo } | { tipo: 'no'; por: string };
/** Qué pasa al plantar un estandarte ahí. No cambia nada. */
export function plantar(g: DatosReino, pos: Vec3, semilla: number): Veredicto {
  const lejos = g.pueblos.filter((p) => p.estandarte && Math.hypot(p.estandarte[0] - pos[0], p.estandarte[2] - pos[2]) < SEPARACION)[0];
  if (lejos) return { tipo: 'no', por: `${lejos.nombre} está muy cerca. Buscá otra isla para fundar otro pueblo.` };
  const sinLugar = g.pueblos.find((p) => !p.estandarte);
  if (sinLugar) return { tipo: 'muda', pueblo: sinLugar };
  const capital = g.pueblos[0];
  if (capital && capital.gente.length < PARA_FUNDAR) return { tipo: 'no', por: `Para fundar otro pueblo, ${capital.nombre} tiene que ser una aldea: le faltan vecinos (${capital.gente.length} de ${PARA_FUNDAR}).` };
  if (g.pueblos.length >= MAX_PUEBLOS) return { tipo: 'no', por: `Ya tenés ${MAX_PUEBLOS} pueblos. No se puede gobernar más.` };
  return { tipo: 'funda', pueblo: { id: g.proximoPueblo, nombre: otroNombre(g, PUEBLOS[(semilla + g.proximoPueblo) % PUEBLOS.length]!), estandarte: null, gente: [], nivel: 0, deposito: {}, mercado: null, hambre: false } };
}
/** El primer nombre sin usar, a partir de ese. */
export function otroNombre(g: DatosReino, desde: string): string {
  const i = PUEBLOS.indexOf(desde), usados = g.pueblos.map((p) => p.nombre);
  return PUEBLOS.map((_, k) => PUEBLOS[(i + k) % PUEBLOS.length]!).find((n) => !usados.includes(n)) ?? desde;
}

/** El bioma de la isla más cercana. */
export function biomaDe(islas: readonly Isla[], [x, , z]: Vec3): string {
  let mejor = '', cerca = ALCANCE;
  for (const i of islas) { const d = Math.hypot(i.x - x, i.z - z) - i.r; if (d < cerca) { cerca = d; mejor = i.bioma?.id ?? ''; } }
  return mejor;
}
/** Lo que sale en un pueblo: lo de sus oficios y lo propio de su isla. */
export function productos(p: DatosPueblo, bioma: string): string[] {
  const o = p.gente.filter((d) => d.puesto).map((d) => d.oficio), propio = PROPIOS[bioma];
  return [...new Set([...o.flatMap((x) => LABORES[x]?.hace.flatMap((c) => Object.keys(c)) ?? []), ...(propio && o.includes(propio.oficio) ? Object.keys(propio.da) : [])])];
}

/** El dinero del reino son las monedas que llevás: esto deja `soles` leyendo y cambiando la mochila. Las partidas de cuando se anotaba aparte lo reciben una vez. */
export function monedero(j: Juego, g: DatosReino): void {
  const habia = sinPasar(g), n = j.registro.num('base:moneda');
  Object.defineProperty(g, 'soles', { // no se enumera: así no se guarda ni se copia
    configurable: true, enumerable: false, get: () => j.inventario.cuenta(n),
    set(k: number) { const va = k - j.inventario.cuenta(n); if (va > 0) j.inventario.sumar(n, va); else if (va < 0) j.inventario.gastar(n, -va); },
  });
  if (habia > 0) j.inventario.sumar(n, habia);
}
/** Lo que quedó anotado de antes y todavía no pasó a la mochila. */
const sinPasar = (g: DatosReino): number => (Object.getOwnPropertyDescriptor(g, 'soles')?.value as number | undefined) ?? 0;

/** Cada archipiélago tiene su propio reino. Con vos van el rango y tu historia; tu familia espera en casa. */
export function deViaje(traido: unknown, alla: unknown): DatosReino {
  const mio = traido as DatosReino, suyo = (alla as DatosReino | undefined) ?? reinoNuevo();
  return { ...suyo, soles: sinPasar(mio), rango: Math.max(mio.rango, suyo.rango), vida: { ...mio.vida, pareja: suyo.vida.pareja, llega: suyo.vida.llega, adopta: suyo.vida.adopta ?? false } };
}

/** Lee lo guardado. Las primeras partidas tenían un solo pueblo, sin lista. */
export function leerReino(r: Registro, datos: unknown): DatosReino {
  const d = datos as Partial<DatosReino> & Partial<DatosPueblo>, g: DatosReino = { ...reinoNuevo(), soles: d.soles ?? 0, miCama: d.miCama ?? null, proximo: d.proximo ?? 1 };
  if (d.pueblos) Object.assign(g, { pueblos: d.pueblos, proximoPueblo: d.proximoPueblo ?? d.pueblos.length + 1, rutas: d.rutas ?? [], rango: d.rango ?? 0, viaje: d.viaje ?? null });
  else if (d.nombre) {
    g.pueblos = [{ id: 1, nombre: d.nombre, estandarte: d.estandarte ?? null, gente: d.gente ?? [], nivel: d.nivel ?? 0, deposito: d.deposito ?? {}, mercado: d.mercado ?? null, hambre: d.hambre ?? false }];
    g.proximoPueblo = 2;
  }
  for (const p of g.pueblos) {
    p.gente = p.gente.map(alDia);
    p.deposito = existentes(r, p.deposito);
    // Si se sacó un paquete, lo que nombraba ya no está.
    if (p.mercado && ![...p.mercado.ofertas.map((o) => o.id), ...p.mercado.pedidos.flatMap((x) => Object.keys(x.pide))].every((id) => r.existe(id))) p.mercado = null;
    for (const x of p.gente) if (!posible(r, x.oficio)) x.oficio = 'carpinteria';
  }
  g.vida = { ...vidaNueva(), ...d.vida };
  g.lazos = leerLazos(d.lazos, (id) => r.existe(id));
  if (!g.pueblos.some((p) => p.gente.some((x) => x.id === g.vida.pareja))) g.vida.pareja = null;
  for (const x of g.rutas) x.bodega = existentes(r, x.bodega);
  return g;
}
