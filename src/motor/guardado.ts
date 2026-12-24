import { LUGARES, type Inventario } from './inventario';
import { ALTO, enNucleo, NUCLEO, type Mundo } from './mundo';
import type { Registro } from './registro';
import type { Vec3 } from './tipos';

/** El modo creativo se guarda aparte, para no tocar la partida de verdad. */
const clave = (creativo: boolean) => (creativo ? 'nubaria-creativo' : 'nubaria-partida');
export const VERSION = 1;

/** Los bloques se guardan por nombre: sumar o reordenar paquetes no rompe partidas viejas. */
export interface Partida {
  version: number;
  semilla: number;
  paleta: string[];
  cambios: [celda: number, paleta: number][];
  inventario: Record<string, number>;
  barra: (string | null)[];
  jugador: { pos: Vec3; yaw: number; pitch: number; nacer: Vec3 };
  hora: number;
  /** Falta en partidas de antes de que hubiera vida. */
  vida?: number;
  vidaMax?: number;
  /** Objetos tirados en el piso. Falta en partidas de antes de que existieran. */
  caidos?: [id: string, cantidad: number, pos: Vec3][];
  sistemas: Record<string, unknown>;
}

/**
 * Cómo se guarda una celda. El centro usa la cuenta de cuando era todo el mundo, así las partidas viejas sirven tal cual.
 * Afuera va una grilla aparte, que no depende de cuánto mida el borde.
 */
const CELDAS = NUCLEO * NUCLEO * ALTO, LADO = 1024;
export function codigo(m: Mundo, i: number): number {
  const [x, y, z] = m.posicion(i);
  return enNucleo(x, z) ? x + NUCLEO * (z + NUCLEO * y) : CELDAS + x + LADO / 2 + LADO * (z + LADO / 2 + LADO * y);
}
/** La celda de un código, o -1 si queda fuera del mundo. */
export function celda(m: Mundo, c: number): number {
  const lado = c < CELDAS ? NUCLEO : LADO, k = c < CELDAS ? c : c - CELDAS, corre = c < CELDAS ? 0 : LADO / 2;
  const x = (k % lado) - corre, z = (Math.floor(k / lado) % lado) - corre, y = Math.floor(k / (lado * lado));
  return m.dentro(x, y, z) ? m.indice(x, y, z) : -1;
}

const nombre = (r: Registro, n: number) => r.bloques[n]?.id ?? null;

export function empacar(r: Registro, m: Mundo, inv: Inventario): Pick<Partida, 'paleta' | 'cambios' | 'inventario' | 'barra'> {
  return {
    paleta: r.bloques.map((b) => b?.id ?? ''),
    cambios: [...m.cambios].map(([i, b]) => [codigo(m, i), b]),
    inventario: Object.fromEntries([...inv.cantidades].map(([n, k]) => [nombre(r, n)!, k])),
    barra: inv.barra.map((n) => nombre(r, n)),
  };
}

/** Lo que pertenezca a un paquete que ya no está queda como aire. */
export function desempacar(r: Registro, m: Mundo, inv: Inventario, p: Pick<Partida, 'paleta' | 'cambios' | 'inventario' | 'barra'>): void {
  const num = (id: string | null | undefined) => (id && r.existe(id) ? r.num(id) : 0);
  for (const [c, k] of p.cambios) { const i = celda(m, c); if (i < 0) continue; const b = num(p.paleta[k]); m.celdas[i] = b; m.cambios.set(i, b); }
  for (const [id, k] of Object.entries(p.inventario)) if (r.existe(id)) inv.cantidades.set(num(id), k);
  p.barra.forEach((id, i) => { inv.barra[i] = num(id); });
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
const falta = (v: unknown, bien: (v: unknown) => boolean) => v === undefined || bien(v);

/** Revisa todo antes de aceptarlo: el archivo puede estar cortado, tocado a mano o ser de otra cosa. Si algo no va, explica qué. */
export function deArchivo(texto: string): Partida {
  let d: unknown;
  try { d = JSON.parse(texto); } catch { throw Error('Ese archivo está dañado o no es una partida.'); }
  if (!esObjeto(d) || d.juego !== 'nubaria' || !esObjeto(d.partida)) throw Error('Ese archivo no es una partida de Nubaria.');
  const p = d.partida, j = p.jugador;
  if (p.version !== VERSION) throw Error('Esa partida es de otra versión del juego.');
  const paleta = p.paleta, bien =
    esNumero(p.semilla) && esNumero(p.hora) && esObjeto(p.sistemas)
    && Array.isArray(paleta) && paleta.every((v) => typeof v === 'string')
    && Array.isArray(p.cambios) && p.cambios.every((c) => Array.isArray(c) && c.length === 2 && esEntero(c[0], CELDAS + LADO * LADO * ALTO) && esEntero(c[1], paleta.length))
    && esObjeto(p.inventario) && Object.values(p.inventario).every((k) => esEntero(k))
    && Array.isArray(p.barra) && p.barra.length === LUGARES && p.barra.every((v) => v === null || typeof v === 'string')
    && esObjeto(j) && esLugar(j.pos) && esLugar(j.nacer) && esNumero(j.yaw) && esNumero(j.pitch)
    && falta(p.vidaMax, (v) => esNumero(v) && v > 0 && v <= 100) && falta(p.vida, (v) => esNumero(v) && v >= 0 && v <= 100)
    && falta(p.caidos, (v) => Array.isArray(v) && v.every((c) => Array.isArray(c) && typeof c[0] === 'string' && esEntero(c[1]) && esLugar(c[2])));
  if (!bien) throw Error('Ese archivo está dañado: le faltan datos.');
  return p as unknown as Partida;
}
