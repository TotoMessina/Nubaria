import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { alcanzar, celdaDe } from '../pueblo/caminos';

/** Por dónde va la escena del principio. */
export const NADA = 0, AGUJA = 1, TRABAR = 2, COSER = 3, CERRADO = 4;
/** Troncos para que el agujero no se siga abriendo, y puntadas para cerrarlo. */
export const TRABAS = 3, PUNTADAS = 6;
/** Metros a los que se pisa una puntada. */
export const PISA = 0.95;

/** `giro`: hacia dónde mira el agujero, que es hacia donde se aparece. `conto`: ya se lo contó a Retal. */
export interface Apertura { paso: number; sitio: Vec3; giro: number; conto: boolean }
/** Lo que otros paquetes preguntan de la escena. */
export interface AperturaViva { readonly paso: number; /** Lo que dice Tila mientras dura, o null. */ dice(): string[] | null; /** Dónde se para Tila mientras dura, o null en lo suyo. */ readonly tila: Vec3 | null; /** Se retomó por la mitad: ya está ahí. */ readonly retoma: boolean }
export const aperturaDe = (j: Juego): AperturaViva | undefined => j.datos.apertura as AperturaViva | undefined;

export function leerApertura(d: unknown): Apertura | null {
  const a = d as Partial<Apertura> | null | undefined, numero = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  if (!a || typeof a !== 'object' || !Array.isArray(a.sitio) || a.sitio.length !== 3 || !a.sitio.every(numero)) return null;
  return { paso: numero(a.paso) ? Math.max(NADA, Math.min(CERRADO, Math.floor(a.paso))) : NADA, sitio: a.sitio, giro: numero(a.giro) ? a.giro : 0, conto: !!a.conto };
}

/** Un punto contado desde el agujero: `frente` metros hacia donde mira y `lado` metros a lo largo. */
export const desde = (a: Pick<Apertura, 'sitio' | 'giro'>, frente: number, lado: number): [x: number, z: number] => {
  const s = Math.sin(a.giro), c = Math.cos(a.giro);
  return [a.sitio[0] + 0.5 + s * frente + c * lado, a.sitio[2] + 0.5 + c * frente - s * lado];
};
/** Sin agua a dos pasos: la orilla de un estanque está seca al armar el mundo, y se llena apenas empieza a correr el agua. */
const seco = (m: Mundo, [x, y, z]: Vec3): boolean => { for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (m.liquido(x + a, y, z + c)) return false; return true; };
/** El piso de esa columna cerca de una altura, o null si no hay dónde pararse. */
export function pisoDe(m: Mundo, x: number, y: number, z: number, margen = 1): number | null {
  const c = celdaDe(m, [x, y + margen, z]);
  return c && Math.abs(c[1] - y) <= margen && seco(m, c) ? c[1] : null;
}
/** Dónde va cada puntada, de un lado al otro. */
export const puntos = (m: Mundo, a: Pick<Apertura, 'sitio' | 'giro'>): Vec3[] => Array.from({ length: PUNTADAS }, (_, i) => {
  const [x, z] = desde(a, i % 2 ? -1.35 : 1.35, -1.75 + i * 0.7);
  return [x, pisoDe(m, x, a.sitio[1], z) ?? a.sitio[1], z];
});

/** Dónde se para Tila: de este lado, a un costado, sin pisar las puntadas. */
export function dondeTila(m: Mundo, a: Pick<Apertura, 'sitio' | 'giro'>): Vec3 | null {
  for (const [f, l] of [[2.4, 2.9], [3.2, 2.4], [3, 3.4], [3.4, -2.6], [2.6, -3.4], [4, 1.8], [4.6, -1.8], [4.2, 0], [5.2, 1.2]] as const) {
    const [x, z] = desde(a, f, l), y = pisoDe(m, x, a.sitio[1], z, 2);
    if (y !== null) return [x, y, z];
  }
  return null;
}

/**
 * Dónde se abre: a pocos pasos de donde se aparece, con lugar para caminar de los dos lados y sin nada que lo tape.
 * Null si no hay un lugar así: entonces la partida empieza sin la escena.
 */
export function buscarSitio(m: Mundo, nace: Readonly<Vec3>, evita: readonly Readonly<Vec3>[]): Pick<Apertura, 'sitio' | 'giro'> | null {
  const sale = celdaDe(m, [...nace]);
  if (!sale) return null;
  const ojo: Vec3 = [nace[0], nace[1] + 1.6, nace[2]];
  let mejor: Pick<Apertura, 'sitio' | 'giro'> | null = null, nota = Infinity;
  for (const sitio of alcanzar(m, sale, 900).lugares) {
    const dx = nace[0] - sitio[0] - 0.5, dz = nace[2] - sitio[2] - 0.5, d = Math.hypot(dx, dz);
    if (d < 5 || d > 15 || Math.abs(sitio[1] - sale[1]) > 3 || evita.some((p) => Math.hypot(p[0] - sitio[0] - 0.5, p[2] - sitio[2] - 0.5) < 4)) continue;
    const a = { sitio, giro: Math.atan2(dx, dz) };
    let desnivel = 0, entra = true;
    for (let i = 0; entra && i < PUNTADAS; i++) {
      const [x, z] = desde(a, i % 2 ? -1.35 : 1.35, -1.75 + i * 0.7), y = pisoDe(m, x, sitio[1], z);
      if (y === null) entra = false; else desnivel += Math.abs(y - sitio[1]);
    }
    // El aire que ocupa el agujero, y el que hace falta para verlo.
    for (let l = -2; entra && l <= 2; l++) for (let h = 0; h < 3; h++) { const [x, z] = desde(a, 0, l); if (m.get(Math.floor(x), sitio[1] + h + Number(h === 0 && Math.abs(l) === 2), Math.floor(z)) && m.solido(Math.floor(x), sitio[1] + h + Number(h === 0), Math.floor(z))) entra = false; }
    let tapa = 0;
    if (entra) for (let k = 0.08; k < 0.95; k += 0.06) if (m.cubo(Math.floor(ojo[0] + (sitio[0] + 0.5 - ojo[0]) * k), Math.floor(ojo[1] + (sitio[1] + 1.4 - ojo[1]) * k), Math.floor(ojo[2] + (sitio[2] + 0.5 - ojo[2]) * k))) tapa++;
    // Mejor a unos ocho pasos, parejo y a la vista.
    const n = Math.abs(d - 8) + desnivel * 0.8 + tapa * 5 + Math.abs(sitio[1] - sale[1]);
    if (entra && n < nota) { nota = n; mejor = a; }
  }
  return mejor;
}
