import type { Registro } from '../../motor/registro';
import { meter, PRECIOS, sacar, type Cosas } from '../pueblo/economia';
import { CORAZONES, POR_CORAZON, vale } from '../pueblo/vida';
import type { Gente } from './gentes';

/** Corazones que hacen falta para cada cosa. */
export const VENDE_ARTE = 2, ABRE_RUTA = 3, MANDA_DOBLE = 4;
/** Puntos de amistad por saludar una vez al día, por cambio, por encargo cumplido, y los que se pierden al romperles algo. */
export const SALUDO = 4, CAMBIO = 4, ENCARGO = 12, ROTURA = 3;
/** Lo que cuesta cada pieza de su arte, un mapa del tesoro, y cuántas hacen por día. */
export const PRECIO_ARTE = 10, PRECIO_MAPA = 14, ARTE_POR_DIA = 2;
const TRUEQUES = 3, PLAZO = 3, PRIMA = 1.7, GUSTA = 1.25;
/** Lo que recibís por cada 1 que entregás, según los corazones. El tope queda debajo de lo que recarga el mercader. */
const RINDE = 0.85, RINDE_MAS = 0.11;

export interface Trueque { pide: Cosas; da: Cosas; hecho: boolean }
export interface Encargo { pide: Cosas; soles: number; dias: number; tomado: boolean; hecho: boolean }
/** Lo que se guarda de cada pueblo vecino. */
export interface Estado {
  amistad: number;
  conocido: boolean;
  /** Ya hizo la fiesta de los cinco corazones. */
  fiesta: boolean;
  saludo: boolean;
  regalo: boolean;
  trueques: Trueque[];
  encargo: Encargo | null;
  arte: number;
  /** Soles que les quedan hoy para comprar lo que llega en barco. */
  bolsa: number;
  /** Lo que hay en su muelle. */
  deposito: Cosas;
}
export const corazonesDe = (e: Estado): number => Math.min(CORAZONES, Math.floor(e.amistad / POR_CORAZON));
/** Suma o resta amistad. Devuelve los corazones nuevos, o 0 si no subió. */
export function querer(e: Estado, puntos: number): number {
  const antes = corazonesDe(e);
  e.amistad = Math.max(0, Math.min(CORAZONES * POR_CORAZON, e.amistad + puntos));
  return corazonesDe(e) > antes ? corazonesDe(e) : 0;
}
export const rinde = (corazones: number): number => RINDE + RINDE_MAS * corazones;
export const bolsaDe = (corazones: number): number => 15 + 8 * corazones;

const unidad = (id: string): number => PRECIOS[id]![1] / PRECIOS[id]![0];
export const valor = (c: Cosas): number => Object.entries(c).reduce((s, [id, k]) => s + k * unidad(id), 0);
const hay = (r: Registro, ids: readonly string[]): string[] => ids.filter((id) => r.existe(id) && PRECIOS[id]);
export const daDe = (r: Registro, g: Gente): string[] => hay(r, g.da);
export const quiereDe = (r: Registro, g: Gente): string[] => hay(r, g.quiere);
export const puntosDe = (id: string, gusto: string, comida: boolean): number => vale(id, gusto, comida);

export const estadoNuevo = (): Estado => ({ amistad: 0, conocido: false, fiesta: false, saludo: false, regalo: false, trueques: [], encargo: null, arte: ARTE_POR_DIA, bolsa: bolsaDe(0), deposito: {} });

/** Cada mañana hay trueques nuevos. El encargo dura unos días, y uno aceptado no vence. */
export function amanecer(r: Registro, g: Gente, e: Estado, azar: () => number): void {
  const c = corazonesDe(e), mezcla = (l: string[]) => l.map((id) => [azar(), id] as const).sort((a, b) => a[0] - b[0]).map(([, id]) => id), da = mezcla(daDe(r, g)), quiere = mezcla(quiereDe(r, g));
  Object.assign(e, { saludo: false, regalo: false, arte: ARTE_POR_DIA, bolsa: bolsaDe(c) });
  e.trueques = !da.length ? [] : quiere.slice(0, TRUEQUES + Number(c >= 1)).map((id, i) => {
    const que = da[i % da.length]!, k = Math.max(1, Math.round((4 + azar() * 4) / unidad(que)));
    return { pide: { [id]: Math.ceil((k * unidad(que)) / rinde(c) / unidad(id)) }, da: { [que]: k }, hecho: false };
  });
  const viejo = e.encargo;
  if (viejo && !viejo.hecho && (viejo.tomado || --viejo.dias > 0)) return;
  const id = quiere[quiere.length - 1];
  if (!id) { e.encargo = null; return; }
  const pide = { [id]: Math.ceil((7 + azar() * 6 + c) / unidad(id)) };
  e.encargo = { pide, soles: Math.ceil(valor(pide) * PRIMA), dias: PLAZO, tomado: false, hecho: false };
}

/** Compran lo que llegó en barco hasta donde les alcanza la bolsa; lo que buscan se paga mejor. Devuelve los soles. */
export function comprar(r: Registro, g: Gente, e: Estado): number {
  const suyo = daDe(r, g), quiere = quiereDe(r, g);
  let suma = 0;
  for (const [id, k] of Object.entries(e.deposito)) {
    const p = PRECIOS[id];
    if (!p || suyo.includes(id)) continue;
    const extra = quiere.includes(id) ? GUSTA : 1;
    let lotes = Math.floor(k / p[0]);
    while (lotes > 0 && Math.floor(lotes * p[1] * extra) > e.bolsa) lotes--;
    if (!lotes) continue;
    const paga = Math.floor(lotes * p[1] * extra);
    sacar(e.deposito, { [id]: lotes * p[0] });
    e.bolsa -= paga;
    suma += paga;
  }
  return suma;
}
/** Lo que dejan cada mañana en el muelle para mandarte, sin que se junte más de lo de dos días. */
export function mandar(r: Registro, g: Gente, e: Estado, dia: number): void {
  const suyo = daDe(r, g), id = suyo[dia % Math.max(1, suyo.length)], k = corazonesDe(e) >= MANDA_DOBLE ? 6 : 3;
  if (id && suyo.reduce((s, x) => s + (e.deposito[x] ?? 0), 0) < k * 2) meter(e.deposito, { [id]: k });
}
