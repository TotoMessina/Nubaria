import type { Persona, Reaccion } from '../../motor/tipos';

export type Accion = 'chiste' | 'elogio' | 'escuchar' | 'jugar' | 'abrazo' | 'coqueteo' | 'beso' | 'discutir';
export type Caracter = 'alegre' | 'timido' | 'grunon' | 'romantico' | 'curioso' | 'tranquilo';
export type Humor = 'contento' | 'normal' | 'triste' | 'enojado';
export type Resultado = 'encanta' | 'bien' | 'mal';

/** Qué le gusta a cada quien, de −1 a 1. Lo que no está, ni fu ni fa. */
export const CARACTERES: Readonly<Record<Caracter, { nombre: string; gusta: Partial<Record<Accion, number>> }>> = {
  alegre: { nombre: 'Alegre', gusta: { chiste: 0.9, jugar: 0.7, abrazo: 0.4, discutir: -0.6 } },
  timido: { nombre: 'De pocas palabras', gusta: { escuchar: 0.9, elogio: 0.3, chiste: -0.1, abrazo: -0.5, coqueteo: -0.4, discutir: -1 } },
  grunon: { nombre: 'De carácter fuerte', gusta: { discutir: 0.8, elogio: -0.4, chiste: -0.5, abrazo: -0.6, escuchar: 0.4 } },
  romantico: { nombre: 'Corazón tierno', gusta: { coqueteo: 0.9, beso: 0.8, elogio: 0.7, abrazo: 0.8, discutir: -0.9 } },
  curioso: { nombre: 'De mente curiosa', gusta: { jugar: 0.8, escuchar: 0.5, chiste: 0.4, elogio: -0.1 } },
  tranquilo: { nombre: 'De buen trato', gusta: { escuchar: 0.7, elogio: 0.5, abrazo: 0.3, jugar: -0.2, discutir: -0.7 } },
};
export const HUMORES: Readonly<Record<Humor, string>> = { contento: 'está de buen humor', normal: 'anda en paz', triste: 'anda con la cabeza en otro lado', enojado: 'está de mal humor' };
export const ACCIONES: Readonly<Record<Accion, { nombre: string; signo: string; /** Corazones que pide. */ pide: number; /** Amistad que da si encanta, si sale bien y si sale mal. */ da: [number, number, number]; compania: number; diversion: number }>> = {
  chiste: { nombre: 'Contar un chiste', signo: '😄', pide: 0, da: [4, 2, -2], compania: 8, diversion: 10 },
  elogio: { nombre: 'Elogiar', signo: '⭐', pide: 0, da: [4, 2, -2], compania: 8, diversion: 2 },
  escuchar: { nombre: '¿Cómo estás?', signo: '👂', pide: 0, da: [4, 2, -1], compania: 12, diversion: 1 },
  jugar: { nombre: 'Jugar', signo: '✋', pide: 1, da: [4, 2, -1], compania: 9, diversion: 16 },
  abrazo: { nombre: 'Abrazar', signo: '🤗', pide: 2, da: [5, 3, -4], compania: 18, diversion: 2 },
  coqueteo: { nombre: 'Coquetear', signo: '😉', pide: 2, da: [4, 2, -4], compania: 12, diversion: 7 },
  beso: { nombre: 'Dar un beso', signo: '💋', pide: 3, da: [6, 4, -5], compania: 22, diversion: 8 },
  discutir: { nombre: 'Discutir', signo: '💢', pide: 0, da: [2, -5, -9], compania: 3, diversion: 3 },
};
/** Puntos por corazón, lo más que sube la amistad con alguien por día así, y desde cuánta chispa se puede besar. */
export const POR_CORAZON = 20, POR_DIA = 10, CHISPA = 40;
/** Lo que suma la chispa cada vez, y personas que se recuerdan. */
const CHISPAS: Record<Resultado, number> = { encanta: 14, bien: 8, mal: -10 }, MAX = 160;
/** Tratos hasta que se le conoce el carácter. */
const CONOCE = 3;

/** Lo que queda de tratar a alguien. */
export interface Relacion {
  /** Amistad, si no la lleva su paquete. */
  puntos: number;
  veces: number;
  chispa: number;
  /** El último día que se trataron, lo que subió ese día y lo que ya se hizo. */
  dia: number; hoy: number; hizo: Accion[];
  /** Cómo quedó ese día, si cambió. */
  humor?: Humor;
}
export interface Guardado { dia: number; gente: Record<string, Relacion> }
export const nuevo = (): Guardado => ({ dia: 1, gente: {} });

const revolver = (a: number, b: number): number => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32; };
const LISTA = Object.keys(CARACTERES) as Caracter[];
/** Siempre el mismo para la misma persona. */
export const caracterDe = (semilla: number): Caracter => LISTA[Math.floor(revolver(semilla, 11) * LISTA.length)]!;

/** La relación con alguien, puesta al día. Si pasan días sin verse, la chispa se apaga un poco. */
export function relacionDe(g: Guardado, id: string): Relacion {
  const r = (g.gente[id] ??= { puntos: 0, veces: 0, chispa: 0, dia: g.dia, hoy: 0, hizo: [] });
  if (r.dia !== g.dia) { r.chispa = Math.max(0, r.chispa - Math.max(0, g.dia - r.dia - 2) * 2); r.dia = g.dia; r.hoy = 0; r.hizo = []; delete r.humor; }
  return r;
}
/** Se olvida a quienes hace más que no se ve. */
export function limpiar(g: Guardado): void {
  const l = Object.entries(g.gente);
  if (l.length > MAX) g.gente = Object.fromEntries(l.sort((a, b) => b[1].dia - a[1].dia).slice(0, MAX));
}
export const amistadDe = (p: Persona, r: Relacion): number => p.amistad ?? r.puntos;
export const corazonesDe = (p: Persona, r: Relacion): number => Math.min(5, Math.floor(amistadDe(p, r) / POR_CORAZON));
export const loConoce = (r: Relacion): boolean => r.veces >= CONOCE;
/** Con qué humor está hoy. Lo que le pasa pesa más que cómo se levantó. */
export function humorDe(p: Persona, r: Relacion, dia: number): Humor {
  if (r.humor) return r.humor;
  if (p.pena) return p.pena === 'pelea' || p.pena === 'celos' ? 'enojado' : 'triste';
  const k = revolver(p.semilla, dia * 7 + 3), malo = caracterDe(p.semilla) === 'grunon' ? 0.22 : 0.08;
  return k < malo ? 'enojado' : k < malo + 0.12 ? 'triste' : k > 0.6 ? 'contento' : 'normal';
}

/** Lo que se le puede hacer a esa persona. `falta` dice por qué todavía no. */
export function posibles(p: Persona, r: Relacion): { accion: Accion; falta?: string }[] {
  const n = corazonesDe(p, r), l: Accion[] = ['chiste', 'elogio', 'escuchar', 'jugar', 'abrazo'];
  // El romance es sólo entre adultos, y con quien no está en pareja con nadie más.
  if (p.disponible && !p.nino) l.push(p.pareja || r.chispa >= CHISPA ? 'beso' : 'coqueteo');
  if (!p.nino) l.push('discutir');
  return l.map((accion) => { const { pide } = ACCIONES[accion]; return n < pide && !p.pareja ? { accion, falta: `Con ${pide} ${pide === 1 ? 'corazón' : 'corazones'}` } : { accion }; });
}

/** Cómo llega quien juega. */
export interface Yo { animo: number; sucio: number; /** Lo que se le suma por ser querido por todos. */ simpatia?: number; /** Lo que se le suma a cada cosa por tener práctica. */ talento?: Partial<Record<Accion, number>>; /** Hace reír hasta a quien está mal. */ hielo?: boolean }
/** Qué tan probable es que salga bien, de 0 a 1. */
export function chance(a: Accion, p: Persona, r: Relacion, dia: number, yo: Yo): number {
  const humor = humorDe(p, r, dia), gusta = CARACTERES[caracterDe(p.semilla)].gusta[a] ?? 0, veces = r.hizo.filter((x) => x === a).length;
  let k = 0.62 + gusta * 0.28 + corazonesDe(p, r) * 0.04 + yo.animo * 0.08 - yo.sucio * 0.3 + (yo.simpatia ?? 0) + (yo.talento?.[a] ?? 0) - veces * 0.22;
  if (humor === 'contento') k += 0.12;
  // A quien está mal le sirve que lo escuchen, no que le hagan chistes.
  const abre = yo.hielo && a === 'chiste';
  if (humor === 'triste' && !abre) k += a === 'escuchar' || a === 'abrazo' ? 0.25 : -0.15;
  if (humor === 'enojado' && !abre) k += a === 'escuchar' ? 0.1 : -0.28;
  if (p.nino) k += a === 'jugar' ? 0.35 : 0.1;
  if (p.pareja && (a === 'beso' || a === 'abrazo')) k += 0.25;
  if (a === 'discutir') k -= 0.45;
  return Math.max(0.05, Math.min(0.97, k));
}

export interface Efecto { resultado: Resultado; /** Lo que cambió la amistad. */ puntos: number; humor: Humor; reaccion: Reaccion; signo: string }
/** Trata a alguien y anota lo que queda. */
export function tratar(a: Accion, p: Persona, g: Guardado, yo: Yo, azar: () => number = Math.random): Efecto {
  const r = relacionDe(g, p.id), k = chance(a, p, r, g.dia, yo), t = azar(), antes = humorDe(p, r, g.dia);
  const resultado: Resultado = t < k * 0.42 ? 'encanta' : t < k ? 'bien' : 'mal', da = ACCIONES[a].da[resultado === 'encanta' ? 0 : resultado === 'bien' ? 1 : 2];
  // Tratarse todo el día no alcanza para hacerse íntimos: hay un tope por día.
  const puntos = da > 0 ? Math.min(da, Math.max(0, POR_DIA - r.hoy)) : da;
  if (puntos > 0) r.hoy += puntos;
  if (p.querer) p.querer(puntos); else r.puntos = Math.max(0, Math.min(100, r.puntos + puntos));
  if (a === 'coqueteo' || a === 'beso') r.chispa = Math.max(0, Math.min(100, r.chispa + CHISPAS[resultado]));
  r.veces++;
  r.hizo.push(a);
  if (a === 'discutir' && resultado !== 'encanta') r.humor = 'enojado';
  else if (resultado === 'encanta') r.humor = antes === 'enojado' || antes === 'triste' ? 'normal' : 'contento';
  else if (resultado === 'bien' && a === 'escuchar' && (antes === 'triste' || antes === 'enojado')) r.humor = 'normal';
  else if (resultado === 'mal' && r.hizo.filter((x) => x === a).length > 2) r.humor = 'enojado';
  const amor = a === 'coqueteo' || a === 'beso' || a === 'abrazo';
  const reaccion: Reaccion = resultado === 'mal' ? (a === 'discutir' ? 'enoja' : 'niega') : a === 'discutir' ? (resultado === 'encanta' ? 'rie' : 'enoja') : a === 'abrazo' || a === 'beso' ? 'abraza' : a === 'chiste' || a === 'jugar' ? 'rie' : a === 'coqueteo' && resultado === 'encanta' ? 'rie' : 'asiente';
  const signo = resultado === 'mal' ? (a === 'discutir' ? '💢' : '💧') : a === 'discutir' ? (resultado === 'encanta' ? '🤝' : '💢') : amor ? '♥' : resultado === 'encanta' ? '✨' : '♪';
  return { resultado, puntos, humor: humorDe(p, r, g.dia), reaccion, signo };
}
