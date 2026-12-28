import { CASILLAS, LUGARES, type Casilla, type Inventario } from './inventario';
import { ALTO, ANCHO, CENTRO, enNucleo, esCosido, type Forma, forma, FORMAS, NUCLEO, TAPIZ, type Mundo } from './mundo';
import type { Registro } from './registro';
import { CUERPO, type Vec3 } from './tipos';

/** El modo creativo se guarda aparte, para no tocar la partida de verdad. */
const clave = (creativo: boolean) => (creativo ? 'nubaria-creativo' : 'nubaria-partida');
export const VERSION = 1;

/** Los bloques se guardan por nombre: sumar o reordenar paquetes no rompe partidas viejas. */
export interface Partida {
  version: number;
  semilla: number;
  /** Falta en las partidas de cuando sólo había islas. */
  forma?: Forma;
  paleta: string[];
  cambios: [celda: number, paleta: number][];
  inventario: Record<string, number>;
  barra: (string | null)[];
  jugador: { pos: Vec3; yaw: number; pitch: number; nacer: Vec3 };
  hora: number;
  /**
   * Qué hay en cada casilla, con su desgaste: manda sobre `inventario` y `barra`, que quedan para las partidas de cuando no había casillas.
   * `espera` es lo que todavía no entró.
   */
  casillas?: (Guardada | null)[];
  espera?: Guardada[];
  aparte?: Record<string, number[]>;
  /** Lo puesto y su desgaste. Sin `casillas`, `usado` es también el de las herramientas. Faltan en partidas de cuando nada se gastaba. */
  equipo?: (string | null)[];
  usado?: Record<string, number>;
  /** Falta en partidas de antes de que hubiera vida. */
  vida?: number;
  vidaMax?: number;
  /** Objetos tirados en el piso. Falta en partidas de antes de que existieran. */
  caidos?: [id: string, cantidad: number, pos: Vec3, gasto?: number][];
  sistemas: Record<string, unknown>;
  /** En qué archipiélago se está. Falta en casa y en partidas de cuando no había otros. */
  archipielago?: Lugar;
  /** Sólo en el archivo que se descarga: los demás archipiélagos, por lugar. */
  otros?: Record<string, Archipielago>;
}
type Guardada = [id: string, cantidad: number, gasto: number];
/** Lugar de un archipiélago en la grilla: [0, 0] es casa, x crece al este y z al sur. */
export type Lugar = [x: number, z: number];
/** Lo que se guarda de un archipiélago cuando uno se va. */
export interface Archipielago extends Pick<Partida, 'paleta' | 'cambios' | 'sistemas'> { nacer: Vec3; caidos: NonNullable<Partida['caidos']> }
export const alIrse = (p: Partida): Archipielago => ({ paleta: p.paleta, cambios: p.cambios, sistemas: p.sistemas, nacer: p.jugador.nacer, caidos: p.caidos ?? [] });

/**
 * Cómo se guarda una celda. El centro usa la cuenta de cuando era todo el mundo, así las partidas viejas sirven tal cual.
 * Afuera va una grilla aparte, que no depende de cuánto mida el borde.
 */
const CELDAS = NUCLEO * NUCLEO * ALTO, LADO = 1024;
/** Lo que mide esa grilla: el Mundo Cosido de trece dominios no entra en la de siempre. */
const ladoDe = (): number => (forma === 'tapiz' ? TAPIZ : LADO);
/** Cuánto se corre para que no haya negativos. El Mundo Cosido la llena entera, así que va justo. */
const corrida = (): number => (esCosido(forma) ? ANCHO / 2 - CENTRO : LADO / 2);
export function codigo(m: Mundo, i: number): number {
  const [x, y, z] = m.posicion(i), k = corrida(), lado = ladoDe();
  return enNucleo(x, z) ? x + NUCLEO * (z + NUCLEO * y) : CELDAS + x + k + lado * (z + k + lado * y);
}
/** La celda de un código, o -1 si queda fuera del mundo. */
export function celda(m: Mundo, c: number): number {
  const lado = c < CELDAS ? NUCLEO : ladoDe(), k = c < CELDAS ? c : c - CELDAS, corre = c < CELDAS ? 0 : corrida();
  const x = (k % lado) - corre, z = (Math.floor(k / lado) % lado) - corre, y = Math.floor(k / (lado * lado));
  return m.dentro(x, y, z) ? m.indice(x, y, z) : -1;
}

const nombre = (r: Registro, n: number) => r.bloques[n]?.id ?? null;
type Encima = Pick<Partida, 'paleta' | 'cambios' | 'inventario' | 'barra' | 'casillas' | 'espera' | 'aparte' | 'equipo' | 'usado'>;

export function empacar(r: Registro, m: Mundo, inv: Inventario): Encima {
  const una = (c: Casilla): Guardada => [nombre(r, c.num)!, c.k, c.gasto], total: Record<string, number> = {};
  for (const c of [...inv.casillas, ...inv.espera, inv.mano, ...inv.tabla]) if (c.num) total[nombre(r, c.num)!] = (total[nombre(r, c.num)!] ?? 0) + c.k;
  return {
    paleta: r.bloques.map((b) => b?.id ?? ''),
    cambios: [...m.cambios].map(([i, b]) => [codigo(m, i), b]),
    inventario: total,
    barra: inv.barra.map((n) => nombre(r, n)),
    casillas: inv.casillas.map((c) => (c.num ? una(c) : null)),
    espera: inv.sinFin ? [] : [...inv.espera, inv.mano, ...inv.tabla].filter((c) => c.num).map(una),
    ...(inv.aparte.size ? { aparte: Object.fromEntries([...inv.aparte].map(([n, l]) => [nombre(r, n)!, l])) } : {}),
    equipo: inv.puesto.map((n) => (n ? nombre(r, n) : null)),
    usado: Object.fromEntries(inv.puesto.flatMap((n, i) => (n ? [[nombre(r, n)!, inv.gastoPuesto[i]!]] : []))),
  };
}

/** Lo que pertenezca a un paquete que ya no está queda como aire. */
export function desempacar(r: Registro, m: Mundo, inv: Inventario, p: Encima): void {
  const num = (id: string | null | undefined) => (id && r.existe(id) ? r.num(id) : 0);
  for (const [c, k] of p.cambios) { const i = celda(m, c); if (i < 0) continue; const b = num(p.paleta[k]); m.celdas[i] = b; m.cambios.set(i, b); }
  /** Llena una casilla hasta donde entra y devuelve lo que sobra. */
  const llenar = (i: number, n: number, k: number, gasto: number) => { const va = Math.min(k, inv.tope(n)); if (va > 0) Object.assign(inv.casillas[i]!, { num: n, k: va, gasto }); return k - va; };
  const esperar = (n: number, k: number, gasto: number) => { for (let q = k; q > 0; q -= inv.tope(n)) { inv.espera.push({ num: n, k: Math.min(q, inv.tope(n)), gasto }); gasto = 0; } };
  if (p.casillas) {
    p.casillas.forEach((c, i) => { const n = num(c?.[0]); if (n) esperar(n, llenar(i, n, c![1], c![2]), 0); });
    for (const [id, k, gasto] of p.espera ?? []) if (num(id) && !inv.sinFin) esperar(num(id), k, gasto);
  } else {
    // De cuando no había casillas: lo de la barra queda donde estaba y lo demás se acomoda atrás. En creativo se tiene de todo: alcanza con la barra.
    const hay = new Map(Object.entries(p.inventario).filter(([id, k]) => k > 0 && r.existe(id)).map(([id, k]) => [num(id), k]));
    p.barra.forEach((id, i) => { const n = num(id), k = hay.get(n); if (k) hay.set(n, llenar(i, n, inv.sinFin ? 1 : k, p.usado?.[id!] ?? 0)); });
    if (!inv.sinFin) for (const [n, k] of hay) esperar(n, k, inv.casillas.some((c) => c.num === n) ? 0 : p.usado?.[nombre(r, n)!] ?? 0);
  }
  p.equipo?.forEach((id, i) => { const n = num(id); if (r.bloques[n]?.equipo?.lugar === CUERPO[i]) { inv.puesto[i] = n; inv.gastoPuesto[i] = p.usado?.[id!] ?? 0; } });
  for (const [id, l] of Object.entries(p.aparte ?? {})) if (num(id) && l.length) inv.aparte.set(num(id), [...l]);
  inv.acomodar();
}

export function leer(creativo = false): Partida | null {
  try {
    const p = JSON.parse(localStorage.getItem(clave(creativo)) ?? 'null') as Partida | null;
    return p?.version === VERSION ? p : null;
  } catch { return null; }
}
export function escribir(p: Partida, creativo = false): boolean {
  try { localStorage.setItem(clave(creativo), JSON.stringify(p)); return true; } catch { return false; }
}

/* ---- Copia en un archivo ---- */
export const aArchivo = (p: Partida): string => JSON.stringify({ juego: 'nubaria', partida: p });

type Suelto = Record<string, unknown>;
const esObjeto = (v: unknown): v is Suelto => typeof v === 'object' && v !== null && !Array.isArray(v);
const esNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const esEntero = (v: unknown, tope = Infinity): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < tope;
const esLugar = (v: unknown): v is Vec3 => Array.isArray(v) && v.length === 3 && v.every(esNumero);
const esLista = (v: unknown, bien: (c: unknown[]) => boolean): boolean => Array.isArray(v) && v.every((c) => Array.isArray(c) && bien(c));
const esGrilla = (v: unknown): v is Lugar => Array.isArray(v) && v.length === 2 && v.every((k) => Number.isSafeInteger(k));
/** Paleta, bloques cambiados y objetos en el piso: lo que tiene cualquier archipiélago. */
const esMundo = (p: Suelto): boolean => {
  const { paleta } = p;
  return Array.isArray(paleta) && paleta.every((v) => typeof v === 'string') && esObjeto(p.sistemas)
    && esLista(p.cambios, (c) => c.length === 2 && esEntero(c[0], CELDAS + TAPIZ * TAPIZ * ALTO) && esEntero(c[1], paleta.length))
    && falta(p.caidos, (v) => esLista(v, (c) => typeof c[0] === 'string' && esEntero(c[1]) && esLugar(c[2]) && falta(c[3], (g) => esEntero(g))));
};
const esOtro = ([k, v]: [string, unknown]): boolean => /^-?\d+,-?\d+$/.test(k) && esObjeto(v) && esMundo(v) && esLugar(v.nacer) && Array.isArray(v.caidos);
const esGuardada = (c: unknown): boolean => Array.isArray(c) && typeof c[0] === 'string' && esEntero(c[1]) && esEntero(c[2]);
const falta = (v: unknown, bien: (v: unknown) => boolean) => v === undefined || bien(v);

/** Revisa todo antes de aceptarlo: el archivo puede estar cortado, tocado a mano o ser de otra cosa. Si algo no va, explica qué. */
export function deArchivo(texto: string): Partida {
  let d: unknown;
  try { d = JSON.parse(texto); } catch { throw Error('Ese archivo está dañado o no es una partida.'); }
  if (!esObjeto(d) || d.juego !== 'nubaria' || !esObjeto(d.partida)) throw Error('Ese archivo no es una partida de Nubaria.');
  const p = d.partida, j = p.jugador;
  if (p.version !== VERSION) throw Error('Esa partida es de otra versión del juego.');
  const bien =
    esNumero(p.semilla) && esNumero(p.hora) && esMundo(p)
    && falta(p.forma, (v) => FORMAS.includes(v as Forma)) && falta(p.archipielago, esGrilla) && falta(p.otros, (v) => esObjeto(v) && Object.entries(v).every(esOtro))
    && esObjeto(p.inventario) && Object.values(p.inventario).every((k) => esEntero(k))
    && falta(p.casillas, (v) => Array.isArray(v) && v.length <= CASILLAS && v.every((c) => c === null || esGuardada(c))) && falta(p.aparte, (v) => esObjeto(v) && Object.values(v).every((l) => Array.isArray(l) && l.every((k) => esEntero(k)))) && falta(p.espera, (v) => Array.isArray(v) && v.every(esGuardada))
    && falta(p.equipo, (v) => Array.isArray(v) && v.length <= CUERPO.length && v.every((x) => x === null || typeof x === 'string'))
    && falta(p.usado, (v) => esObjeto(v) && Object.values(v).every((k) => esEntero(k)))
    && Array.isArray(p.barra) && p.barra.length === LUGARES && p.barra.every((v) => v === null || typeof v === 'string')
    && esObjeto(j) && esLugar(j.pos) && esLugar(j.nacer) && esNumero(j.yaw) && esNumero(j.pitch)
    && falta(p.vidaMax, (v) => esNumero(v) && v > 0 && v <= 100) && falta(p.vida, (v) => esNumero(v) && v >= 0 && v <= 100);
  if (!bien) throw Error('Ese archivo está dañado: le faltan datos.');
  return p as unknown as Partida;
}
