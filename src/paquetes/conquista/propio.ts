import type { Color } from '../../motor/tipos';
import { type Cual, DOMINIOS, type Reino } from '../cosido/dominios';
import { PROPIO } from '../senores/reglas';
import { type Guardado, HARTO, LLENA, tieneDe, vasallosDe } from './reglas';
import { type Tablero, zona } from './tablero';

/** Lo que se puede levantar en cada comarca propia: una sola por comarca. */
export type Obra = 'torre' | 'mercado' | 'cuartel';
export const OBRAS: Readonly<Record<Obra, { nombre: string; que: string; cuesta: number }>> = {
  torre: { nombre: 'Atalaya', que: 'quien venga por esta comarca la tiene más difícil', cuesta: 70 },
  mercado: { nombre: 'Puesto de feria', que: 'deja 4 monedas más por día', cuesta: 80 },
  cuartel: { nombre: 'Campo de práctica', que: 'suma 1 de tropa por día', cuesta: 80 },
};
/** Monedas por día de cada comarca, de una capital y de un vasallo; lo que suma un puesto, y los días que se juntan antes de que la caja rebalse. */
export const RENTA = { comarca: 2, capital: 5, vasallo: 4, mercado: 4, dias: 4 } as const;
export const RECLUTA = { cuesta: 25, gente: 4 } as const;
/** Lo que pide un señor por ceder una comarca, la primera vez y si te quedaste sin ninguna, y con cuánta gente empieza. */
export const CEDE = { cuesta: 120, vuelve: 60, nivel: 2, gente: 5, deja: 2 } as const;
/** Lo que cuesta una fiesta para un vasallo, y el enojo que saca. */
export const FIESTA = { cuesta: 30, calma: 35 } as const;
/** Lo que cuesta firmar una paz, y lo que ayuda una atalaya. */
export const PAZ = 20, TORRE = 0.12;
export const REINOS = ['Villa Dedal', 'Nueva Puntada', 'Monte Alfiler', 'Puerto Ovillo', 'Valle Carretel', 'Tierra Bastilla'] as const;
/** Distintos de los doce del mapa. */
export const COLORES: readonly { nombre: string; color: Color }[] = [{ nombre: 'Oro', color: '#ffd23f' }, { nombre: 'Lima', color: '#b9f03a' }, { nombre: 'Azul noche', color: '#2b3350' }, { nombre: 'Chocolate', color: '#6b3f22' }];
/** Cómo se llama lo tuyo según cuántas comarcas tenga. */
const RANGOS = [[0, 'Un pendón sin tierra'], [1, 'Pago'], [4, 'Señorío'], [9, 'Ducado'], [16, 'Reino'], [30, 'Imperio de retazos']] as const;
export const rangoDe = (n: number): string => [...RANGOS].reverse().find(([k]) => n >= k)![1];

export interface Propio {
  nombre: number;
  color: number;
  /** De qué reino es la ropa y la tropa especial de tu gente. */
  viste: Cual;
  caja: number;
  obras: Record<string, Obra>;
  /** Ya le respondieron todos alguna vez. */
  cumbre: boolean;
}
export const fundar = (nombre: number, color: number, viste: Cual): Propio => ({ nombre, color, viste, caja: 0, obras: {}, cumbre: false });
export function leerPropio(d: unknown, t: Tablero): Propio | null {
  const x = (d && typeof d === 'object' ? d : null) as Partial<Propio> | null, en = (v: unknown, n: number): number => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);
  if (!x) return null;
  const p = fundar(en(x.nombre, REINOS.length), en(x.color, COLORES.length), t.reinos.includes(x.viste as Cual) ? x.viste! : t.reinos[0]!);
  if (typeof x.caja === 'number' && Number.isFinite(x.caja)) p.caja = Math.max(0, Math.round(x.caja));
  if (x.obras && typeof x.obras === 'object') for (const [id, o] of Object.entries(x.obras)) if (t.de.has(id) && Object.hasOwn(OBRAS, o)) p.obras[id] = o;
  p.cumbre = !!x.cumbre;
  return p;
}
/** Le cuenta al resto del juego cómo se llama y de qué color es. */
export function presentar(p: Propio | null): void { PROPIO.nombre = REINOS[p?.nombre ?? 0]!; PROPIO.color = COLORES[p?.color ?? 0]!.color; PROPIO.viste = p?.viste ?? DOMINIOS[1]!.id; }

/** Lo que se junta por día. Donde hay pelea no se cobra. */
export function renta(g: Guardado, t: Tablero): number {
  if (!g.propio) return 0;
  return tieneDe(g, 'propio').reduce((n, id) => n + (g.calor[id] ? 0 : (t.de.get(id)!.capital ? RENTA.capital : RENTA.comarca) + (g.propio!.obras[id] === 'mercado' ? RENTA.mercado : 0)), 0) + vasallosDe(g, 'propio').length * RENTA.vasallo;
}
export const cabe = (g: Guardado, t: Tablero): number => Math.max(20, renta(g, t) * RENTA.dias);
/** Cuánta gente se suma por día, y cuánta entra en total. */
export const llegan = (g: Guardado, castillo: boolean): number => { const n = tieneDe(g, 'propio').length; return n ? 1 + Math.floor(n / 5) + Number(castillo) + Object.values(g.propio!.obras).filter((o) => o === 'cuartel').length : 0; };
/** Las obras de una comarca perdida se pierden con ella. */
export function podar(g: Guardado): void { if (g.propio) for (const id of Object.keys(g.propio.obras)) if (g.zonas[id]?.de !== 'propio') delete g.propio.obras[id]; }
/** Una mañana en lo tuyo. `castillo`: tu trono está en una comarca propia. */
export function amanecerPropio(g: Guardado, t: Tablero, castillo: boolean): void {
  const p = g.propio;
  if (!p) return;
  podar(g);
  p.caja = Math.max(p.caja, Math.min(cabe(g, t), p.caja + renta(g, t)));
  const mias = tieneDe(g, 'propio'), hay = mias.reduce((n, id) => n + g.zonas[id]!.gente, 0), borde = mias.filter((id) => t.de.get(id)!.vecinas.some((v) => g.zonas[v]!.de !== 'propio'));
  // Van de a uno a donde haya menos, primero en el borde.
  for (let i = Math.min(llegan(g, castillo), mias.length * 4 + 6 - hay); i > 0; i--) {
    const [id] = (borde.length ? borde : mias).filter((q) => g.zonas[q]!.gente < LLENA).sort((a, b) => g.zonas[a]!.gente - g.zonas[b]!.gente);
    if (!id) break;
    g.zonas[id]!.gente++;
  }
}
/** Las comarcas que un señor podría ceder: nunca la capital, ni la última que le queda. */
export const cede = (g: Guardado, t: Tablero, d: Reino): string[] => { const l = tieneDe(g, d).filter((id) => !t.de.get(id)!.capital); return g.vasallos[d] || l.length < CEDE.deja ? [] : l.sort((a, b) => g.zonas[a]!.gente - g.zonas[b]!.gente).slice(0, 3); };
/** Una fiesta para un vasallo. */
export function calmar(g: Guardado, d: Reino): void { const v = g.vasallos[d]; if (v) v.animo = Math.max(0, Math.min(HARTO, v.animo - FIESTA.calma)); }
/** De qué reinos se puede vestir tu gente: de los que tengas alguna comarca, o que te respondan. */
export const trajes = (g: Guardado, t: Tablero): Cual[] => t.reinos.filter((d) => d === g.propio?.viste || g.vasallos[d]?.de === 'propio' || [0, 1, 2, 3, 4].some((k) => g.zonas[zona(d, k)]!.de === 'propio'));
