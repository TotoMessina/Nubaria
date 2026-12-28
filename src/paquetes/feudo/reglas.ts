import type { Juego } from '../../motor/juego';
import type { Dialogo, Vec3 } from '../../motor/tipos';
import { COMIDA, type Cosas, sacar, total } from '../pueblo/economia';
import { CASOS } from './pleitos';

export type Clase = 'campo' | 'molino' | 'cantera';
export const JERGON = 'feudo:jergon';
/** Los lugares de trabajo: `lugares` es cuánta gente entra y `cada`, segundos por vuelta. */
export const TRABAJOS: Readonly<Record<Clase, { bloque: `${string}:${string}`; nombre: string; donde: string; lugares: number; cada: number }>> = {
  campo: { bloque: 'feudo:espantapajaros', nombre: 'Campo', donde: 'el campo', lugares: 2, cada: 22 },
  molino: { bloque: 'feudo:muela', nombre: 'Muela', donde: 'la muela', lugares: 1, cada: 30 },
  cantera: { bloque: 'feudo:cantera', nombre: 'Cantera', donde: 'la cantera', lugares: 2, cada: 32 },
};
export const CLASES = Object.keys(TRABAJOS) as Clase[];
export const PIEDRA: readonly Cosas[] = [{ 'base:pizarra': 2 }, { 'base:arcilla': 2 }, { 'base:pizarra': 2 }, { 'maquinas:carbon': 1 }];
export const MUELE = { usa: { 'jardin:trigo': 2 } as Cosas, hace: { 'molienda:harina': 4 } as Cosas };

/** Monedas por día de cada persona que trabaja, y hasta dónde lleva el ánimo. */
export const IMPUESTOS = [
  { nombre: 'Ninguno', monedas: 0, animo: 85 }, { nombre: 'Liviano', monedas: 1, animo: 72 }, { nombre: 'Justo', monedas: 2, animo: 60 }, { nombre: 'Pesado', monedas: 4, animo: 14 },
] as const;
export const PESADO = 3;
/** Cuánta gente entra según el nivel del castillo; lo que entra en el granero, y días de impuesto que se juntan. */
export const GENTE = [0, 4, 6, 8] as const, GRANERO = 120, JUNTA = 5;
/** Con menos ánimo que esto piensa en irse; se va a la segunda mañana. Sin techo, igual. */
export const HARTO = 30, AGUANTA = 2;
/** Ánimo promedio desde el que viene gente nueva, y segundos entre una llegada y otra. */
export const LLAMA = 40, LLEGA = 45;
/** Días entre pleitos, los que esperan, y preguntas que se pueden hacer. */
export const CADA = 2, ESPERAN = 3, PREGUNTAS = 2;

export interface Aldeano { id: number; nombre: string; semilla: number; casa: Vec3 | null; puesto: Vec3 | null; /** De 0 a 100. */ animo: number; /** Mañanas seguidas sin techo o con el ánimo por el piso. */ malos: number; comio: boolean; avance: number; vuelta: number }
/** `razon` es quién tiene razón, 0 o 1. Las preguntas son 0, 1 o 2: a cada parte y al testigo. */
export interface Pleito { caso: string; razon: 0 | 1; quienes: [number, number]; hechas: number[]; dias: number }
export interface Guardado { gente: Aldeano[]; granero: Cosas; caja: number; impuesto: number; dia: number; ultimo: number; vistos: string[]; pleito: Pleito | null; proximo: number }
export const nuevo = (): Guardado => ({ gente: [], granero: {}, caja: 0, impuesto: 1, dia: 0, ultimo: 0, vistos: [], pleito: null, proximo: 1 });
export const leer = (d: unknown): Guardado => {
  const g = { ...nuevo(), ...(d && typeof d === 'object' ? (d as Partial<Guardado>) : {}) };
  g.impuesto = IMPUESTOS[g.impuesto] ? g.impuesto : 1;
  if (g.pleito && (!CASOS.some((c) => c.id === g.pleito!.caso) || g.pleito.quienes.some((q) => !g.gente.some((a) => a.id === q)))) g.pleito = null;
  return g;
};

const entre = (n: number) => Math.max(0, Math.min(100, n));
export const alegrar = (a: Aldeano, n: number): void => { a.animo = entre(a.animo + n); };
export const promedio = (g: Guardado): number => (g.gente.length ? Math.round(g.gente.reduce((s, a) => s + a.animo, 0) / g.gente.length) : 0);
/** Hacia dónde va el ánimo de alguien si todo sigue así. */
export const meta = (a: Aldeano, impuesto: number): number => entre(IMPUESTOS[impuesto]!.animo + (a.comio ? 8 : -18) + (a.puesto ? 4 : -8) + (a.casa ? 0 : -20));
export const comoAnda = (n: number): string => (n >= 75 ? 'Feliz' : n >= 50 ? 'Conforme' : n >= HARTO ? 'Con quejas' : 'A punto de irse');
/** Con buen ánimo se trabaja más rápido. */
export const ritmo = (a: Aldeano): number => (a.animo >= 75 ? 1.25 : a.animo < 40 ? 0.6 : 1);

/** Porciones de cada cosa. La harina se hace pan ahí mismo. */
export const PORCIONES: Readonly<Cosas> = { ...COMIDA, 'molienda:harina': 1 };
export const porciones = (d: Cosas): number => Object.entries(d).reduce((s, [id, k]) => s + (PORCIONES[id] ?? 0) * k, 0);
/** Reparte una porción por persona, primero lo más sencillo. Devuelve para cuántos alcanzó. */
export function repartir(d: Cosas, n: number): number {
  let falta = n;
  for (const id of Object.keys(PORCIONES).sort((a, b) => PORCIONES[a]! - PORCIONES[b]!)) while (falta > 0 && (d[id] ?? 0) > 0) { sacar(d, { [id]: 1 }); falta -= PORCIONES[id]!; }
  return n - Math.max(0, falta);
}
/** Guarda lo que entre. Devuelve cuánto guardó. */
export function guardar(d: Cosas, id: string, k: number): number { const n = Math.max(0, Math.min(k, GRANERO - total(d))); if (n) d[id] = (d[id] ?? 0) + n; return n; }

/** Lo que se puede vender del granero sin tocar la comida de tres días. */
export function sobraDe(g: Guardado): Cosas {
  const s: Cosas = {};
  let come = porciones(g.granero) - g.gente.length * 3;
  for (const [id, k] of Object.entries(g.granero)) { const vale = PORCIONES[id] ?? 0, n = vale ? Math.max(0, Math.min(k, Math.floor(come / vale))) : k; if (n > 0) { s[id] = n; come -= n * vale; } }
  return s;
}
export interface Manana { cobro: number; hambre: number; seFue: Aldeano | null; dudan: Aldeano[]; vencio: boolean; pleito: boolean }
/** Pasa un día: se come, se cobra, cambia el ánimo, alguien puede irse y puede aparecer un pleito. */
export function amanecer(g: Guardado, azar: () => number): Manana {
  g.dia++;
  const m: Manana = { cobro: 0, hambre: 0, seFue: null, dudan: [], vencio: false, pleito: false }, comen = repartir(g.granero, g.gente.length), paga = IMPUESTOS[g.impuesto]!.monedas;
  // Si no alcanza, le toca a otro cada día.
  g.gente.forEach((a, i) => { a.comio = (i + g.dia) % g.gente.length < comen; });
  m.hambre = g.gente.length - comen;
  const pagan = g.gente.filter((a) => a.puesto).length * paga, era = g.caja;
  g.caja = Math.max(era, Math.min(era + pagan, pagan * JUNTA));
  m.cobro = g.caja - era;
  for (const a of g.gente) {
    a.animo = Math.round(a.animo + (meta(a, g.impuesto) - a.animo) * 0.4);
    a.malos = a.animo < HARTO || !a.casa ? a.malos + 1 : 0;
  }
  // De a uno por día, y nunca sin haber avisado antes.
  const peor = g.gente.filter((a) => a.malos >= AGUANTA).sort((a, b) => a.animo - b.animo)[0];
  if (peor) { m.seFue = peor; g.gente = g.gente.filter((a) => a !== peor); if (g.pleito?.quienes.includes(peor.id)) g.pleito = null; }
  m.dudan = g.gente.filter((a) => a.malos > 0);
  if (g.pleito && ++g.pleito.dias >= ESPERAN) { for (const a of partes(g, g.pleito)) alegrar(a, -6); g.pleito = null; g.ultimo = g.dia; m.vencio = true; }
  if (!g.pleito && !m.vencio && g.gente.length >= 2 && g.dia - g.ultimo >= CADA) { abrirPleito(g, azar); m.pleito = true; }
  return m;
}

/* ---- Pleitos ---- */
export const casoDe = (p: Pleito) => CASOS.find((c) => c.id === p.caso)!;
export const partes = (g: Guardado, p: Pleito): Aldeano[] => p.quienes.map((q) => g.gente.find((a) => a.id === q)!).filter(Boolean);
export function abrirPleito(g: Guardado, azar: () => number): void {
  // No se repite uno hasta haber visto todos.
  let l = CASOS.filter((c) => !g.vistos.includes(c.id));
  if (!l.length) { g.vistos = g.vistos.slice(-1); l = CASOS.filter((c) => !g.vistos.includes(c.id)); }
  const de = <T>(x: readonly T[]) => x[Math.floor(azar() * x.length)]!, caso = de(l).id, a = de(g.gente).id, b = de(g.gente.filter((x) => x.id !== a)).id;
  g.vistos.push(caso);
  g.pleito = { caso, razon: azar() < 0.5 ? 0 : 1, quienes: [a, b], hechas: [], dias: 0 };
}
export const conNombres = (t: string, l: readonly Aldeano[]): string => t.replaceAll('{a}', l[0]!.nombre).replaceAll('{b}', l[1]!.nombre);
export function preguntar(p: Pleito, q: number): boolean { if (p.hechas.length >= PREGUNTAS || p.hechas.includes(q)) return false; p.hechas.push(q); return true; }
export const respuesta = (p: Pleito, q: number): string => { const c = casoDe(p); return q === 2 ? c.testigo[p.razon]! : c.responde[q]!; };
export type Fallo = 0 | 1 | 'mitad' | 'paga';
/** Cierra el pleito. Devuelve si fue justo; null si no se le dio la razón a nadie. */
export function fallar(g: Guardado, f: Fallo): boolean | null {
  const p = g.pleito!, l = partes(g, p);
  g.pleito = null; g.ultimo = g.dia;
  if (f === 'mitad' || f === 'paga') { for (const a of l) alegrar(a, f === 'paga' ? 6 : -3); return null; }
  const justo = f === p.razon, gana = l[f]!, pierde = l[1 - f]!;
  alegrar(gana, justo ? 14 : 5); alegrar(pierde, justo ? -4 : -20);
  // Los demás también miran cómo se decide.
  for (const a of g.gente) if (a !== gana && a !== pierde) alegrar(a, justo ? 5 : -5);
  return justo;
}

/** Lo que comparte con el trono, en `juego.datos.feudo`. */
export interface FeudoVivo { /** Lo que se paga por lo que sobra en el granero, y venderlo: devuelve cuánto se cobra. */ sobra(): number; venderSobra(): number; /** Hubo algo lindo para toda la gente. */ festejar(puntos: number): void; readonly caja: number; /** Cuántos quieren tanto estas tierras que salen a defenderlas. */ readonly valientes: number; vaciar(): number; opciones(volver: () => void): Dialogo['opciones']; resumen(): string }
export const feudoDe = (j: Juego): FeudoVivo | undefined => j.datos.feudo as FeudoVivo | undefined;
