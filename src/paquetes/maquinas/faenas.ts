import type { Tipo } from './clases';

export type Cosas = Record<string, number>;
/** Lo que tiene adentro una caja o una máquina. */
export interface Estado { entra: Cosas; sale: Cosas; /** De 0 a 1. */ avance: number; /** Segundos de fuego que quedan. */ lena: number; /** Lo que espera para quemarse. */ fuego?: Cosas; /** Lo cargó una persona: lo hecho la espera adentro. */ mano?: boolean; /** Qué hay en cada casilla de una caja. Manda `entra`: esto es sólo el orden. */ orden?: Orden }
export type Orden = ([id: string, k: number] | null)[];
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
    { pide: { 'maquinas:carbon': 32 }, da: { 'base:esquirla': 1 }, tarda: 180 },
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
/** En el horno entra más: una carga entera a mano se hace sin tener que vaciarlo. */
export const trabaDe = (tipo: Tipo): number => (tipo === 'horno' ? 64 : TRABA);
/** Lo que entra en una casilla de la caja, y las que se ven aunque esté vacía. */
export const MONTON = 64, CASILLAS = 27, FILA = 9;
export const total = (c: Cosas): number => Object.values(c).reduce((s, k) => s + k, 0);
export function sumar(c: Cosas, id: string, k: number): void { const n = (c[id] ?? 0) + k; if (n > 0) c[id] = n; else delete c[id]; }

/** Pone al día las casillas con lo que hay: las cintas y las tolvas sólo saben cantidades. Lo que ya tenía lugar lo conserva. */
export function acomodar(o: Orden, hay: Cosas): void {
  const sobra = { ...hay };
  o.forEach((c, i) => { const k = c ? Math.min(c[1], sobra[c[0]] ?? 0) : 0; if (c && k) { o[i] = [c[0], k]; sobra[c[0]]! -= k; } else o[i] = null; });
  const libre = () => { const i = o.indexOf(null); return i < 0 ? o.push(null) - 1 : i; };
  for (let [id, k] of Object.entries(sobra)) {
    for (const c of o) if (k > 0 && c?.[0] === id && c[1] < MONTON) { const va = Math.min(k, MONTON - c[1]); c[1] += va; k -= va; }
    for (; k > 0; k -= MONTON) o[libre()] = [id, Math.min(k, MONTON)];
  }
  // Mientras haya lugar siempre se ve una casilla libre, y las filas van enteras.
  while (o.length > CASILLAS && o.slice(-FILA).every((c) => !c) && o.slice(0, -FILA).includes(null)) o.length -= FILA;
  while (o.length < CASILLAS || o.length % FILA || (!o.includes(null) && total(hay) < LUGAR)) o.push(null);
}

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
  if (ritmo <= 0 || total(e.sale) >= (conFuego ? trabaDe('horno') : TRABA)) return false;
  if (conFuego && e.lena <= 0) {
    const id = Object.keys(e.fuego ?? {})[0];
    if (!id) return false;
    sumar(e.fuego!, id, -1);
    e.lena = ARDE[id] ?? 0;
  }
  if (conFuego) e.lena = Math.max(0, e.lena - dt * ritmo);
  if ((e.avance += (dt * ritmo) / f.tarda) < 1) return false;
  e.avance = 0;
  for (const [id, k] of Object.entries(f.pide)) sumar(e.entra, id, -k);
  for (const [id, k] of Object.entries(f.da)) sumar(e.sale, id, k);
  return true;
}

/** Segundos por cosa que saca el taladro a pleno. */
export const TALADRA = 7;
/** Lo que sale de más al taladrar piedra, de 0 a 1. El resto es la piedra misma. De oro hay más lejos de casa. */
const VETA: readonly [id: string, chance: number][] = [['maquinas:hierro', 0.2], ['maquinas:cobre', 0.16], ['base:esquirla', 0.001]];
export function veta(propio: string, esPiedra: boolean, lejos: number, azar: () => number, existe: (id: string) => boolean): string {
  if (!esPiedra) return propio;
  let n = azar();
  for (const [id, k] of [...VETA, ['horizonte:oro', Math.min(0.1, 0.01 + lejos * 0.03)] as const]) { if (existe(id) && n < k) return id; n -= k; }
  return propio;
}
