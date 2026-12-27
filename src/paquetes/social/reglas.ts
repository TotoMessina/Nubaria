import type { Datos } from '../pueblo/gente';
import { AMIGOS, buscar, deAlguien, elOtro, pelear, type DatosLazos } from '../pueblo/lazos';

/* ---- Chismes ---- */
export type Tema = 'coqueteo' | 'beso' | 'cita' | 'abrazo' | 'discutir' | 'regalar' | 'comida' | 'fiesta' | 'casa' | 'cueva' | 'faro' | 'cofre';
/** Lo que cambia la amistad de quien se entera, y con cuántas bocas en el medio se empieza a exagerar. */
export const EFECTO: Readonly<Record<Tema, number>> = { coqueteo: 0, beso: 0, cita: 0, abrazo: 0, discutir: -2, regalar: 1, comida: 1, fiesta: 1, casa: 1, cueva: 2, faro: 2, cofre: 1 };
export const EXAGERA = 2;
const ROMANCE: ReadonlySet<Tema> = new Set(['coqueteo', 'beso', 'cita']);
export const esRomance = (t: Tema): boolean => ROMANCE.has(t);
/** Días que dura un chisme, cuántos se recuerdan, y qué tan fácil pasa entre amigos y entre conocidos. */
const DURA = 6, MAX = 24, ENTRE_AMIGOS = 0.6, ENTRE_CONOCIDOS = 0.2;

/** Algo que hizo quien juega y anda de boca en boca. */
export interface Chisme {
  tema: Tema;
  /** Con quién fue: su `id` de persona y su nombre. Vacíos si fue algo sin nadie más. */
  sobre: string; nombre: string;
  dia: number;
  /** Quiénes lo saben: quién se lo contó (null si lo vio) y por cuántas bocas pasó. */
  saben: Record<string, { de: string | null; saltos: number }>;
}
export interface Guardado {
  /** El último día que se repartieron los chismes. */
  dia: number;
  chismes: Chisme[];
  /** Quién está con celos, desde cuándo y por quién. */
  celos: Record<string, { dia: number; por: string }>;
  /** La última vez que cada quien vino a comer o salió, y la última fiesta en casa. */
  comio: Record<string, number>; salio: Record<string, number>; fiesta: number;
}
export const nuevo = (): Guardado => ({ dia: 0, chismes: [], celos: {}, comio: {}, salio: {}, fiesta: -9 });

/** Anota lo que se hizo. Lo mismo con la misma persona el mismo día es un solo chisme. Devuelve quiénes se acaban de enterar. */
export function anotar(g: Guardado, tema: Tema, dia: number, testigos: readonly string[], sobre = '', nombre = ''): string[] {
  let c = g.chismes.find((x) => x.tema === tema && x.sobre === sobre && x.dia === dia);
  if (!c) { g.chismes.push(c = { tema, sobre, nombre, dia, saben: {} }); if (g.chismes.length > MAX) g.chismes.shift(); }
  const recien = testigos.filter((t) => t !== sobre && !c.saben[t]);
  for (const t of recien) c.saben[t] = { de: null, saltos: 0 };
  return recien;
}
/** Alguien se lo cuenta a otra persona. Devuelve false si ya lo sabía. */
export function contar(c: Chisme, de: string, a: string): boolean {
  const x = c.saben[de];
  if (!x || c.saben[a] || c.sobre === a) return false;
  c.saben[a] = { de, saltos: x.saltos + 1 };
  return true;
}
export interface Vecino { id: string; num: number }
export interface Entero { c: Chisme; quien: string }
/** Pasa un día: lo que saben unos se lo cuentan a otros. De lo que pasó lejos, alguien se entera por un barco. */
export function repartir(g: Guardado, gente: readonly Vecino[], lazos: DatosLazos, dia: number, azar: () => number): Entero[] {
  g.chismes = g.chismes.filter((c) => dia - c.dia <= DURA);
  const nuevos: Entero[] = [];
  for (const c of g.chismes) {
    const saben = gente.filter((v) => c.saben[v.id]);
    if (!saben.length && gente.length && azar() < 0.4) {
      const v = gente[Math.floor(azar() * gente.length)]!;
      if (v.id !== c.sobre) { c.saben[v.id] = { de: null, saltos: 1 }; nuevos.push({ c, quien: v.id }); }
      continue;
    }
    for (const a of saben) for (const b of gente) {
      if (a === b || c.saben[b.id]) continue;
      const l = buscar(lazos, a.num, b.num);
      if (l?.estado === 'pelea' || azar() >= (l && (l.puntos >= AMIGOS || l.estado !== 'nada') ? ENTRE_AMIGOS : ENTRE_CONOCIDOS)) continue;
      if (contar(c, a.id, b.id)) nuevos.push({ c, quien: b.id });
    }
  }
  return nuevos;
}
/** Lo que alguien tiene para contar: lo más nuevo primero, y nunca lo suyo con quien juega. */
export const sabe = (g: Guardado, id: string): Chisme[] => g.chismes.filter((c) => c.saben[id]).reverse().sort((a, b) => b.dia - a.dia);

/* ---- Celos ---- */
/** Mañanas que duran si no se hace nada, y chispa desde la que alguien espera algo de quien juega. */
export const SE_PASAN = 3, ESPERA_ALGO = 40;
/** Lo que baja la amistad de quien se pone celoso: la pareja y quien tenía ilusiones. */
export const DUELE = { pareja: 10, ilusion: 6 } as const;
export interface Interesado { id: string; pareja: boolean; chispa: number }
/** Si saber eso le da celos. Quien ya está mal por lo mismo no se enoja dos veces. */
export function leDaCelos(g: Guardado, q: Interesado, c: Pick<Chisme, 'tema' | 'sobre'>): boolean {
  return esRomance(c.tema) && c.sobre !== q.id && !g.celos[q.id] && (q.pareja || q.chispa >= ESPERA_ALGO);
}
export const celar = (g: Guardado, id: string, por: string, dia: number): void => { g.celos[id] = { dia, por }; };
export function calmar(g: Guardado, id: string): boolean { if (!g.celos[id]) return false; delete g.celos[id]; return true; }
/** Los celos se pasan solos. */
export function enfriar(g: Guardado, dia: number): void { for (const [id, x] of Object.entries(g.celos)) if (dia - x.dia >= SE_PASAN) delete g.celos[id]; }

/** Lo unidos que tienen que ser dos para que la pareja de uno se ponga celosa, y qué tan seguido pasa. */
const MUY_UNIDOS = 60, CELOS_VECINOS = 0.12;
/** Una pareja del pueblo se pone celosa de una amistad muy cercana. A lo sumo una vez por mañana. */
export function celosEntreVecinos(l: DatosLazos, gente: readonly Datos[], dia: number, azar: () => number): { celoso: number; de: number; por: number } | null {
  const hay = (id: number) => gente.find((d) => d.id === id && d.edad === undefined);
  for (const x of l.lazos) {
    if (x.estado !== 'novios' && x.estado !== 'casados') continue;
    for (const [suyo, celoso] of [[x.a, x.b], [x.b, x.a]] as const) for (const y of deAlguien(l, suyo)) {
      const otro = elOtro(y, suyo), z = buscar(l, celoso, otro);
      if (!hay(suyo) || !hay(celoso) || !hay(otro) || otro === celoso || y.estado !== 'nada' || y.puntos < MUY_UNIDOS || !z || z.estado !== 'nada' || azar() >= CELOS_VECINOS) continue;
      pelear(z, dia, 'los celos');
      return { celoso, de: suyo, por: otro };
    }
  }
  return null;
}

/* ---- Invitaciones ---- */
export const CADA_COMIDA = 2, CADA_CITA = 1, CADA_FIESTA = 3;
export interface Invitado { corazones: number; celoso: boolean; enojado: boolean; pareja: boolean; chispa: number; disponible: boolean }
export type No = 'celos' | 'enojo' | 'corazones' | 'chispa' | 'hace-poco';
/** Por qué no acepta, o null si viene. */
export function aceptaComer(q: Invitado, hace: number): No | null {
  return q.celoso ? 'celos' : q.enojado ? 'enojo' : q.corazones < 1 && !q.pareja ? 'corazones' : hace < CADA_COMIDA ? 'hace-poco' : null;
}
export function aceptaSalir(q: Invitado, hace: number): No | null {
  if (q.celoso) return 'celos';
  if (q.enojado) return 'enojo';
  if (!q.pareja && q.corazones < 2) return 'corazones';
  if (!q.pareja && q.chispa < ESPERA_ALGO) return 'chispa';
  return hace < CADA_CITA ? 'hace-poco' : null;
}
/** Lo que gusta una comida: la preferida, un plato elaborado, o algo sencillo. La casa linda suma. */
export const gustaComer = (porciones: number, preferida: boolean, nivel: number): number => (preferida ? 14 : porciones >= 3 ? 10 : porciones === 2 ? 7 : 4) + nivel;

/* ---- La cita ---- */
export const DURA_CITA = 110;
const SUMA: Readonly<Record<string, readonly [encanta: number, bien: number, mal: number]>> = {
  beso: [22, 16, -8], coqueteo: [18, 12, -6], abrazo: [16, 11, -6], elogio: [15, 10, -4], chiste: [15, 10, -4], escuchar: [13, 9, -2], jugar: [14, 9, -3], discutir: [-6, -14, -22],
};
/** Lo que mueve la cita algo que se hace. Repetir lo mismo ya no emociona. */
export function sumaCita(accion: string, resultado: 'encanta' | 'bien' | 'mal', veces: number): number {
  const n = SUMA[accion]?.[resultado === 'encanta' ? 0 : resultado === 'bien' ? 1 : 2] ?? 0;
  return n > 0 ? n / (1 + veces) : n;
}
/** Por segundo: andar cerca, estar sentados, y la puesta de sol a cielo abierto. */
export const ritmoCita = (q: { cerca: boolean; sentado: boolean; atardecer: boolean }): number => (q.cerca ? 0.22 + (q.sentado ? 0.3 : 0) + (q.atardecer ? 0.6 : 0) : -0.4);
export type Final = 'inolvidable' | 'linda' | 'floja';
export const finalDe = (puntos: number): Final => (puntos >= 70 ? 'inolvidable' : puntos >= 35 ? 'linda' : 'floja');
export const DEJA: Readonly<Record<Final, { amistad: number; chispa: number; animo: number }>> = { inolvidable: { amistad: 12, chispa: 25, animo: 40 }, linda: { amistad: 6, chispa: 12, animo: 22 }, floja: { amistad: 1, chispa: 0, animo: 6 } };

/** Lee lo guardado, sin dar por hecho que esté todo. */
export const leer = (d: unknown): Guardado => { const g = { ...nuevo(), ...(d as Partial<Guardado> | undefined) }; return { ...g, chismes: (g.chismes ?? []).filter((c) => c?.saben && c.tema in EFECTO) }; };
