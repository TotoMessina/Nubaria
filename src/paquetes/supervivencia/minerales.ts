import { hash2 } from '../../motor/azar';
import { ALTO, enZona } from '../../motor/mundo';
import type { Color, ContextoGeneracion } from '../../motor/tipos';

export interface Mineral {
  id: string; nombre: string; color: Color; detalle: string;
  /** Lo que deja al picarlo. */
  suelta: string;
  /** Segundos a mano limpia. */
  dureza: number;
  /** Pico que hace falta (ver `pide` en DefBloque). */
  pide: number;
  /** Bloques bajo la superficie desde los que aparece, donde es más común y qué tan común es ahí. */
  desde: number; mejor: number; peso: number;
  /** Bloques por veta, a lo sumo. */
  veta: number;
}
/** De lo que hay apenas se cava a lo que sólo está en el fondo. */
export const MINERALES: readonly Mineral[] = [
  { id: 'supervivencia:mineral-carbon', nombre: 'Mineral de carbón', color: '#26262b', detalle: 'Está apenas se empieza a cavar', suelta: 'maquinas:carbon', dureza: 2.2, pide: 1, desde: 3, mejor: 5, peso: 5, veta: 6 },
  { id: 'supervivencia:mineral-cobre', nombre: 'Mineral de cobre', color: '#d9773c', detalle: 'Está a poca profundidad', suelta: 'maquinas:cobre', dureza: 2.6, pide: 2, desde: 4, mejor: 7, peso: 3, veta: 5 },
  { id: 'supervivencia:mineral-hierro', nombre: 'Mineral de hierro', color: '#d8a88a', detalle: 'Hay que bajar bastante para encontrarlo', suelta: 'maquinas:hierro', dureza: 3, pide: 2, desde: 6, mejor: 12, peso: 6, veta: 5 },
  { id: 'supervivencia:mineral-diamante', nombre: 'Mineral de diamante', color: '#6fe6da', detalle: 'Muy raro. Sólo en lo más hondo de las islas grandes', suelta: 'base:esquirla', dureza: 4, pide: 3, desde: 11, mejor: 17, peso: 2.2, veta: 3 },
];
/** De lo que tocaría ser diamante, cuánto lo es de verdad y cuánto es oro; el resto queda en piedra. Se reparte acá, sin tocar los pesos, para no cambiar las vetas de las partidas empezadas. */
export const RARO = 0.12, DORADO = 0.6, ORO = 'horizonte:oro';
/** De cada cuántos bloques en cada eje puede salir una veta, y con qué chance. */
const CASILLA = 4, CHANCE = 0.5;
/** Techo que tiene que haber encima de cualquier mineral. */
const TAPADO = 3;
const LADOS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;

/** Qué tan común es a esa profundidad: crece desde `desde` hasta `mejor`, y más abajo afloja de a poco. */
export const comun = (m: Mineral, hondo: number): number =>
  hondo < m.desde ? 0 : m.peso * (hondo <= m.mejor ? (hondo - m.desde + 1) / (m.mejor - m.desde + 1) : Math.max(0.35, 1 - (hondo - m.mejor) * 0.08));

export function elegir(lista: readonly Mineral[], hondo: number, azar: number): Mineral | null {
  const pesos = lista.map((m) => comun(m, hondo)), total = pesos.reduce((a, b) => a + b, 0);
  let n = azar * total;
  return total ? lista.find((_, i) => (n -= pesos[i]!) < 0) ?? null : null;
}

/**
 * Cambia piedra enterrada por vetas. Corre al final y no toca nada más: ni lo construido, ni el aire, ni la superficie.
 * Así las partidas empezadas también tienen minerales donde todavía no cavaron.
 */
export function sembrar({ mundo: m, num, semilla, zona, datos }: ContextoGeneracion, hayOro = true): void {
  const piedra = num('base:pizarra'), hay = MINERALES.map((x) => ({ x, n: num(x.id) }));
  const ajeno = new Set(((datos.vecindad as { obra?: [number, number][] }[] | undefined) ?? []).flatMap((p) => (p.obra ?? []).map(([i]) => i)));
  /** Roca de verdad: con una sola cara al aire como mucho, así no cae en una pared angosta. */
  const roca = (x: number, y: number, z: number) => {
    if (m.get(x, y, z) !== piedra || ajeno.has(m.indice(x, y, z))) return false;
    let aire = 0;
    for (const [a, b, c] of LADOS) if (!m.solido(x + a, y + b, z + c) && ++aire > 1) return false;
    return true;
  };
  for (let y = 0; y < ALTO; y += CASILLA) for (let cz = zona.desde; cz < zona.hasta; cz += CASILLA) for (let cx = zona.desde; cx < zona.hasta; cx += CASILLA) {
    if (!enZona(zona, cx, cz)) continue;
    const s = semilla + y * 131, h = hash2(cx, cz, s);
    if (h > CHANCE) continue;
    let x = cx + Math.floor(hash2(cx, cz, s + 1) * CASILLA), b = y + Math.floor(hash2(cx, cz, s + 2) * CASILLA), z = cz + Math.floor(hash2(cx, cz, s + 3) * CASILLA);
    if (!roca(x, b, z)) continue;
    const que = elegir(MINERALES, m.cima(x, z) - b, hash2(cx, cz, s + 4));
    if (!que) continue;
    const suerte = hash2(cx, cz, s + 7), joya = que.suelta === 'base:esquirla';
    if (joya && suerte > RARO + (hayOro ? DORADO : 0)) continue;
    const n = joya && suerte > RARO ? num(ORO) : hay.find((o) => o.x === que)!.n, largo = 1 + Math.floor(hash2(cx, cz, s + 5) * que.veta);
    for (let k = 0; k < largo; k++) {
      if (!enZona(zona, x, z)) break;
      if (roca(x, b, z) && m.cima(x, z) - b >= TAPADO) m.poner(x, b, z, n);
      const [dx, dy, dz] = LADOS[Math.floor(hash2(cx + k * 7, cz - k * 3, s + 6) * 6)]!;
      x += dx; b += dy; z += dz;
    }
  }
}
