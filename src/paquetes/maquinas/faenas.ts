import type { Tipo } from './clases';

export type Cosas = Record<string, number>;
/** Lo que tiene adentro una caja o una máquina. */
export interface Estado { entra: Cosas; sale: Cosas; /** De 0 a 1. */ avance: number; /** Segundos de fuego que quedan. */ lena: number }
export const vacio = (): Estado => ({ entra: {}, sale: {}, avance: 0, lena: 0 });

export interface Faena { pide: Cosas; da: Cosas; /** Segundos a pleno. */ tarda: number }
/** Para sumar una alcanza con un renglón. Las que nombran algo que no está se ignoran. */
export const FAENAS: Partial<Record<Tipo, readonly Faena[]>> = {
  sierra: [
    { pide: { 'base:tronco': 1 }, da: { 'base:tabla': 3 }, tarda: 2 },
    { pide: { 'cerezos:tronco': 1 }, da: { 'cerezos:tabla': 3 }, tarda: 2 },
    { pide: { 'base:pizarra': 1 }, da: { 'formas:losa-piedra': 2 }, tarda: 3 },
    { pide: { 'base:ladrillo': 1 }, da: { 'formas:losa-ladrillo': 2 }, tarda: 3 },
  ],
  prensa: [
    { pide: { 'maquinas:lingote-hierro': 1 }, da: { 'maquinas:chapa': 1 }, tarda: 3 },
    { pide: { 'maquinas:carbon': 16 }, da: { 'base:esquirla': 1 }, tarda: 20 },
    { pide: { 'escarcha:nieve': 3 }, da: { 'escarcha:hielo': 2 }, tarda: 3 },
    { pide: { 'base:fronda': 3 }, da: { 'base:nubita': 3 }, tarda: 3 },
    { pide: { 'granja:leche': 2 }, da: { 'granja:queso': 1 }, tarda: 8 },
  ],
  horno: [
    { pide: { 'maquinas:hierro': 1 }, da: { 'maquinas:lingote-hierro': 1 }, tarda: 6 },
    { pide: { 'maquinas:cobre': 1 }, da: { 'maquinas:lingote-cobre': 1 }, tarda: 5 },
    { pide: { 'base:arcilla': 2 }, da: { 'base:ladrillo': 3 }, tarda: 5 },
    { pide: { 'prisma:arena': 1 }, da: { 'granja:vidrio': 1 }, tarda: 4 },
    { pide: { 'base:tronco': 1 }, da: { 'maquinas:carbon': 1 }, tarda: 5 },
  ],
};
/** Segundos de fuego que da cada cosa. */
export const ARDE: Cosas = { 'maquinas:carbon': 45, 'base:tronco': 12, 'cerezos:tronco': 12, 'base:tabla': 6, 'cerezos:tabla': 6, 'base:fronda': 2 };
/** Con menos fuego que esto, la leña va a quemarse en vez de volverse carbón. */
const POCA_LENA = 20, MAX_LENA = 240;

/** Cosas que entran en una caja, de cada cosa en la boca de una máquina, y hechas antes de que se trabe. */
export const LUGAR = 400, BOCA = 32, TRABA = 24;
export const total = (c: Cosas): number => Object.values(c).reduce((s, k) => s + k, 0);
export function sumar(c: Cosas, id: string, k: number): void { const n = (c[id] ?? 0) + k; if (n > 0) c[id] = n; else delete c[id]; }

export const faenasDe = (tipo: Tipo, existe: (id: string) => boolean): Faena[] =>
  (FAENAS[tipo] ?? []).filter((f) => [...Object.keys(f.pide), ...Object.keys(f.da)].every(existe));
/** Cuántas de esas entran. No cambia nada. */
export function entran(tipo: Tipo, e: Estado, id: string, faenas: readonly Faena[]): number {
  if (tipo === 'caja') return Math.max(0, LUGAR - total(e.entra));
  const fuego = tipo === 'horno' && ARDE[id] ? Math.max(0, Math.ceil((MAX_LENA - e.lena) / ARDE[id]!)) : 0;
  return Math.max(fuego, faenas.some((f) => f.pide[id]) ? Math.max(0, BOCA - (e.entra[id] ?? 0)) : 0);
}
/** Mete hasta `k` y devuelve cuántas entraron. */
export function meter(tipo: Tipo, e: Estado, id: string, k: number, faenas: readonly Faena[]): number {
  let n = 0;
  const calor = tipo === 'horno' ? ARDE[id] ?? 0 : 0, sirve = tipo === 'caja' || faenas.some((f) => f.pide[id]);
  for (; n < k; n++) {
    if (calor && (!sirve || e.lena < POCA_LENA || (e.entra[id] ?? 0) >= BOCA)) { if (e.lena >= MAX_LENA) break; e.lena += calor; continue; }
    if (!sirve || (tipo === 'caja' ? total(e.entra) >= LUGAR : (e.entra[id] ?? 0) >= BOCA)) break;
    sumar(e.entra, id, 1);
  }
  return n;
}
/** Avanza lo que se esté haciendo. Devuelve true cuando termina algo. */
export function trabajar(e: Estado, faenas: readonly Faena[], ritmo: number, dt: number, conFuego: boolean): boolean {
  const f = faenas.find((x) => Object.entries(x.pide).every(([id, k]) => (e.entra[id] ?? 0) >= k));
  if (!f) { e.avance = 0; return false; }
  if (ritmo <= 0 || total(e.sale) >= TRABA || (conFuego && e.lena <= 0)) return false;
  if (conFuego) e.lena = Math.max(0, e.lena - dt * ritmo);
  if ((e.avance += (dt * ritmo) / f.tarda) < 1) return false;
  e.avance = 0;
  for (const [id, k] of Object.entries(f.pide)) sumar(e.entra, id, -k);
  for (const [id, k] of Object.entries(f.da)) sumar(e.sale, id, k);
  return true;
}

/** Segundos por cosa que saca el taladro a pleno. */
export const TALADRA = 7;
/** Lo que sale de más al taladrar piedra, de 0 a 1. El resto es la piedra misma. El oro, sólo lejos de casa. */
const VETA: readonly [id: string, chance: number][] = [['maquinas:hierro', 0.2], ['maquinas:cobre', 0.16], ['base:esquirla', 0.02]];
export function veta(propio: string, esPiedra: boolean, lejos: number, azar: () => number, existe: (id: string) => boolean): string {
  if (!esPiedra) return propio;
  let n = azar();
  for (const [id, k] of [...VETA, ['horizonte:oro', Math.min(0.1, lejos * 0.03)] as const]) { if (existe(id) && n < k) return id; n -= k; }
  return propio;
}
