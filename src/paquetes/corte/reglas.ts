import type { Juego } from '../../motor/juego';
import type { Dialogo } from '../../motor/tipos';
import { platoDe } from '../cocina/platos';
import { ARMAS, type Asunto, INVITADOS, invitadoDe, type Invitado, saboresDe } from './gente';

/** Cuánta gente entra como mucho, y platos distintos que acepta cada quien. */
export const CUPO = 6, PLATOS = 2, MINIMO = 2;
/** Segundos que dura la cena, los que se espera a que lleguen, y cuándo aparecen la intriga y la discusión. */
export const DURA = 210, LLEGAN = 45, INTRIGA = 20, DISCUTEN = 75, PLAZO = 35;
/** Hora desde la que llegan solos, y hasta la que se los puede hacer pasar. */
export const DESDE = 0.38, HASTA = 0.75;
/** Lo que cuesta cada carta, y quienes trabajan esa noche. */
export const CARTA = 2, JUGLAR = 8, BUFON = 6, BRINDIS = 4;
/** Trato desde el que alguien es de tu amistad. */
export const AMIGO = 60;
export const CORTES = [{ desde: 0, nombre: 'Mesa chica' }, { desde: 10, nombre: 'Casa abierta' }, { desde: 24, nombre: 'Corte conocida' }, { desde: 42, nombre: 'Gran corte' }] as const;
export const nivelDe = (prestigio: number): 0 | 1 | 2 | 3 => CORTES.reduce<number>((n, c, i) => (prestigio >= c.desde ? i : n), 0) as 0 | 1 | 2 | 3;

export interface Cita { quienes: string[]; juglar: boolean; bufon: boolean; /** Mañanas que faltan. */ faltan: number }
export interface Guardado { prestigio: number; /** De 0 a 100. */ trato: Record<string, number>; /** De quiénes ya se sabe qué les gusta comer, y de qué les gusta hablar. */ sabe: string[]; oyo: string[]; cita: Cita | null; cenas: number; /** Intrigas ya vistas. */ vistas: string[]; hoy: boolean; /** Lo servido en una cena sin terminar: si se corta, vuelve. */ servido: string[] }
export const nuevo = (): Guardado => ({ prestigio: 0, trato: {}, sabe: [], oyo: [], cita: null, cenas: 0, vistas: [], hoy: false, servido: [] });
export function leer(d: unknown): Guardado {
  const g = { ...nuevo(), ...(d && typeof d === 'object' ? (d as Partial<Guardado>) : {}) };
  if (g.cita) { g.cita.quienes = g.cita.quienes.filter((id) => invitadoDe(id)); if (g.cita.quienes.length < MINIMO) g.cita = null; }
  return g;
}
export const tratoDe = (g: Guardado, id: string): number => g.trato[id] ?? 20;
export const cambiar = (g: Guardado, id: string, n: number): void => { g.trato[id] = Math.max(0, Math.min(100, Math.round(tratoDe(g, id) + n))); };
export const comoTrata = (n: number): string => (n >= AMIGO ? 'De tu amistad' : n >= 40 ? 'Con buen trato' : n >= 15 ? 'Con cortesía' : 'De mala gana');
export const vienen = (g: Guardado): Invitado[] => INVITADOS.filter((x) => x.desde <= nivelDe(g.prestigio));
export const costo = (c: Pick<Cita, 'quienes' | 'juglar' | 'bufon'>): number => c.quienes.length * CARTA + (c.juglar ? JUGLAR : 0) + (c.bufon ? BUFON : 0);
export type Aviso = 'hoy' | 'nadie' | null;
export function amanecer(g: Guardado): Aviso {
  g.hoy = false;
  if (!g.cita) return null;
  if (g.cita.faltan > 0) return --g.cita.faltan ? null : 'hoy';
  g.cita = null;
  return 'nadie';
}

/* ---- La cena ---- */
export type Cara = 'encanta' | 'bien' | 'mal';
/** Lo que vale un plato para alguien, de 0 a 10. */
export function probar(i: Invitado, id: string): { puntos: number; cara: Cara } {
  const p = platoDe(id), s = saboresDe(p?.lleva ?? []), rico = s.filter((x) => i.gusta.includes(x)).length, feo = s.includes(i.odia);
  // Un plato con más cosas tiene más trabajo, y se nota.
  const puntos = Math.max(0, Math.min(10, 3 + (p?.lleva.length ?? 0) + rico * 3 - (feo ? 5 : 0)));
  return { puntos, cara: feo && !rico ? 'mal' : rico ? 'encanta' : 'bien' };
}
export interface Comensal { id: string; platos: { id: string; puntos: number }[]; charlo: boolean; /** Lo que cambió el trato por lo que pasó en la mesa. */ suma: number }
export interface Cena { gente: Comensal[]; juglar: boolean; bailaron: boolean; bufon: boolean; /** Cómo salió la broma. */ broma: 'bien' | 'mal' | null; /** Adornos del salón. */ adornos: number; intriga: 'nada' | 'pendiente' | 'cuenta' | 'calla' | 'mal'; discusion: 'nada' | 'paz' | 'parte' | 'mal' }
export const servir = (c: Comensal, i: Invitado, id: string): Cara | 'repite' | 'lleno' => {
  if (c.platos.some((p) => p.id === id)) return 'repite';
  if (c.platos.length >= PLATOS) return 'lleno';
  const { puntos, cara } = probar(i, id);
  c.platos.push({ id, puntos });
  return cara;
};
export interface Nota { comida: number; fiesta: number; charla: number; salon: number; intriga: number; total: number; estrellas: number }
/** De cada cosa, sobre 40, 20, 15, 10 y 15. */
export function puntuar(c: Cena): Nota {
  const n = c.gente.length || 1, comida = Math.round((c.gente.reduce((s, x) => s + x.platos.reduce((a, p) => a + p.puntos, 0), 0) / (n * PLATOS * 9)) * 40);
  const fiesta = Math.max(0, (c.juglar ? 7 : 0) + (c.bailaron ? 5 : 0) + (c.bufon ? 3 : 0) + (c.broma === 'bien' ? 5 : c.broma === 'mal' ? -3 : 0));
  const charla = Math.max(0, Math.round((c.gente.filter((x) => x.charlo).length / n) * 15) - (c.discusion === 'mal' ? 6 : 0)), salon = Math.min(10, 2 + c.adornos * 2);
  // Sin intriga, la noche tranquila también cuenta.
  const intriga = { nada: 8, pendiente: 4, cuenta: 15, calla: 15, mal: 0 }[c.intriga], total = Math.min(100, Math.min(40, comida) + fiesta + charla + salon + intriga);
  return { comida: Math.min(40, comida), fiesta, charla, salon, intriga, total, estrellas: total >= 85 ? 5 : total >= 65 ? 4 : total >= 45 ? 3 : total >= 25 ? 2 : 1 };
}
/** Cierra la cena: cambia el trato y el prestigio. Devuelve lo que dejan de regalo y quiénes pasan a ser de tu amistad. */
export function cerrar(g: Guardado, c: Cena): { nota: Nota; monedas: number; amigos: Invitado[]; sube: boolean } {
  const nota = puntuar(c), era = nivelDe(g.prestigio), antes = new Set(c.gente.filter((x) => tratoDe(g, x.id) >= AMIGO).map((x) => x.id));
  for (const x of c.gente) cambiar(g, x.id, Math.max(-12, Math.min(24, (x.platos.reduce((s, p) => s + p.puntos, 0) - 5) * 0.8 + (x.charlo ? 2 : 0) + (nota.estrellas - 3) * 1.5 + x.suma)));
  g.prestigio += [0, 0, 2, 4, 7, 10][nota.estrellas]!;
  g.cenas++; g.hoy = true; g.cita = null; g.servido = [];
  const monedas = nota.estrellas < 3 ? 0 : c.gente.reduce((s, x) => s + (nota.estrellas - 1) * (x.id === 'anselmo' && tratoDe(g, x.id) >= AMIGO ? 2 : 1), 0) * 2;
  return { nota, monedas, amigos: c.gente.map((x) => invitadoDe(x.id)!).filter((x) => !antes.has(x.id) && tratoDe(g, x.id) >= AMIGO), sube: nivelDe(g.prestigio) > era };
}
/** La primera pareja que no se puede ver. */
export const pelea = (ids: readonly string[]): [string, string] | null => { for (const a of ids) { const b = invitadoDe(a)?.rival; if (b && ids.includes(b)) return [a, b]; } return null; };
export const acierta = (i: Invitado, a: Asunto): boolean => i.asunto === a;

/** Lo que comparte con otros paquetes, en `juego.datos.corte`. */
export interface CorteViva { /** Hay una cena ahora. */ readonly cena: boolean; amigo(id: string): boolean; /** Cuántos vienen a pelear a tu lado. */ readonly espadas: number; opciones(volver: () => void): Dialogo['opciones']; resumen(): string }
export const corteDe = (j: Juego): CorteViva | undefined => j.datos.corte as CorteViva | undefined;
export const espadasDe = (g: Guardado): number => Math.min(2, ARMAS.filter((id) => tratoDe(g, id) >= AMIGO).length);
