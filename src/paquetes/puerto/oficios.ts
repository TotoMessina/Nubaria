import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { cuanto, CUPO, superficie, type Bote } from '../botes/bote';
import type { INGREDIENTES, PLATOS } from '../cocina/platos';
import { COMIDA, meter, porciones, type Cosas, type Faena } from '../pueblo/economia';
import { falta, type Libro } from './trato';

/** La cocina es otro paquete: sin él, nadie cocina para el puerto. */
const cocina = Object.values(import.meta.glob<{ PLATOS: typeof PLATOS; INGREDIENTES: typeof INGREDIENTES }>('../cocina/platos.ts', { eager: true }))[0];

/** Días de comida que nadie toca, por vecino. */
export const RESERVA = 2;
/** Segundos de cada plato y de cada carga, y cosas que se cargan de una vez. */
const PLATO = 40, CARGA = 12, BRAZADA = 8;
/** Metros del puesto de trabajo al mercado o al bote. */
export const AL_MERCADO = 5, AL_BOTE = 3.6;
const ALTO = 2.6;
const cerca = (a: Readonly<Vec3>, b: Readonly<Vec3>, metros: number) => Math.hypot(a[0] - b[0], a[2] - b[2]) <= metros && Math.abs(a[1] - b[1]) <= ALTO;
const centro = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];

/** Lo que falta de algo para los encargos, sin contar lo que ya va en los botes. */
export const pendiente = (l: Libro, id: string, botes: Iterable<Bote>): number =>
  Math.max(0, l.encargos.reduce((s, e) => s + (e.id === id ? falta(e) : 0), 0) - [...botes].reduce((s, b) => s + (b.carga[id] ?? 0), 0));

/** Lo que el almacén puede dar de algo sin tocar la comida guardada. */
export function sobra(d: Cosas, id: string, vecinos: number): number {
  const hay = d[id] ?? 0, da = COMIDA[id];
  return da ? Math.max(0, Math.min(hay, Math.floor((porciones(d) - vecinos * RESERVA) / da))) : hay;
}

/** Un plato encargado que se pueda hacer con lo que hay. */
export function cocinar(l: Libro, d: Cosas, vecinos: number, botes: Iterable<Bote>): Faena | undefined {
  if (!cocina) return undefined;
  for (const e of l.encargos) {
    const plato = cocina.PLATOS.find((p) => p.id === e.id);
    if (!plato || pendiente(l, e.id, botes) <= (d[e.id] ?? 0)) continue;
    const queda = { ...d }, usa: Cosas = {};
    const alcanza = plato.lleva.every((ing) => {
      const sirve = (que: string) => Object.keys(cocina.INGREDIENTES).find((id) => cocina.INGREDIENTES[id] === que && sobra(queda, id, vecinos) > 0);
      const id = sirve(ing) ?? (ing === 'trigo' ? sirve('harina') : undefined);
      if (!id) return false;
      queda[id]!--;
      usa[id] = (usa[id] ?? 0) + 1;
      return true;
    });
    if (alcanza) return { cada: PLATO, hace: [{ [e.id]: 1 }], usa, dice: `Estoy cocinando para el puerto. Encargaron ${e.pide} × ${plato.nuevo?.nombre ?? 'un plato'}.` };
  }
  return undefined;
}

/** Lo que la cocina va a usar para los encargos, para no llevárselo. */
export function apartado(l: Libro, d: Cosas, vecinos: number, botes: readonly Bote[]): Cosas {
  const queda = { ...d }, junta: Cosas = {};
  for (let f; (f = cocinar(l, queda, vecinos, botes)); meter(queda, f.hace[0]!), meter(junta, f.usa!)) for (const [id, k] of Object.entries(f.usa!)) queda[id]! -= k;
  return junta;
}

export type Sitio = 'mercado' | 'agua' | null;
/** Qué tiene al lado un puesto de trabajo. */
export function sitio(m: Mundo, puesto: Readonly<Vec3>, mercados: readonly Vec3[]): Sitio {
  if (mercados.some((q) => cerca(puesto, q, AL_MERCADO))) return 'mercado';
  const [x, y, z] = puesto, n = Math.floor(AL_BOTE);
  for (let a = -n; a <= n; a++) for (let c = -n; c <= n; c++) for (const alto of [0.8, -0.2, -1.2]) if (Math.hypot(a, c) <= AL_BOTE && superficie(m, x + a + 0.5, y + alto, z + c + 0.5) !== null) return 'agua';
  return null;
}

/** Lo próximo que lleva quien trabaja en los botes, o por qué espera. `entrega` es para cuando el mercado está al lado. */
export function cargar(l: Libro, d: Cosas, vecinos: number, puesto: Readonly<Vec3>, donde: Sitio, botes: Iterable<Bote>, entrega: (id: string, k: number) => number, aparte: Cosas = {}): Faena | string {
  if (!donde) return 'Mi puesto está lejos del agua. Me hace falta uno al lado del mercado del puerto, o de un canal con un bote.';
  const todos = [...botes], b = donde === 'agua' ? todos.filter((x) => !x.abordo && x.flota && cerca(x.pos, centro(puesto), AL_BOTE)).sort((x, y) => cuanto(y.carga) - cuanto(x.carga))[0] : undefined;
  if (!l.encargos.length) return 'Hoy ya no queda nada para llevar al puerto. Mañana hay encargos nuevos.';
  const toca = l.encargos.map((e) => ({ id: e.id, k: Math.min(BRAZADA, pendiente(l, e.id, todos), sobra(d, e.id, vecinos), (d[e.id] ?? 0) - (aparte[e.id] ?? 0), b ? CUPO - cuanto(b.carga) : BRAZADA) })).find((x) => x.k > 0);
  if (!toca) return 'En el almacén no hay nada de lo que encargan en el puerto. Apenas haya, lo llevo.';
  if (donde === 'agua') {
    if (!b) return 'Tengo cosas para llevar, pero no hay ningún bote cerca de mi puesto.';
    // Que no se vaya a medio cargar.
    b.amarrado = true;
    b.vuelve = false;
  }
  const { id, k } = toca;
  return { cada: CARGA, hace: [{}], usa: { [id]: k }, dice: donde === 'mercado' ? 'Estoy llevando los encargos al mercado del puerto.' : 'Estoy cargando el bote con los encargos del puerto.', listo() {
    const va = b ? (b.abordo ? 0 : Math.min(k, CUPO - cuanto(b.carga))) : entrega(id, k);
    if (b && va) b.carga[id] = (b.carga[id] ?? 0) + va;
    // Lo que no entró vuelve al almacén.
    if (va < k) meter(d, { [id]: k - va });
  } };
}
