import { crearAzar, hashTexto, ruido } from '../../motor/azar';
import { lugaresLibres, tenderPuente, type Poner } from '../../motor/libre';
import type { Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, Vec3 } from '../../motor/tipos';
import { ENTRADA, ISLA, ruina } from './plano';

/** Alto del suelo: la torre terminada llega casi hasta el tope del mundo. */
const SUELO = 25;
/** Aire alrededor de la isla, lo más lejos que puede quedar la orilla del puente y la distancia hasta el fin de la zona. */
const AIRE = 3, PUENTE = 26, MARGEN = 4;
export interface Sitio { /** El medio de la torre, a la altura del suelo. */ centro: Vec3; /** De dónde sale el puente. */ orilla: Vec3 | null; /** Todo lo que ocupa: celda y bloque. */ obra: [celda: number, bloque: number][] }
/** Lugares posibles, del más cercano a casa al más lejano. El mundo se hace con el primero; los otros son por si ahí ya había algo construido. */
export interface Lugares { sitios: Sitio[] }
const REPUESTOS = 3;

/** Va última, en el aire que quedó libre lo más cerca posible de casa: no cambia nada de lo que ya había. */
export function levantar(ctx: ContextoGeneracion, existe: (id: string) => boolean): void {
  const { mundo: m, num, previos, datos, lejos, semilla } = ctx;
  if (lejos || previos.granfaro) return;
  const sitios = lugaresLibres(ctx, { radio: ISLA, suelo: SUELO, aire: AIRE, puente: PUENTE, margen: MARGEN, cuantos: REPUESTOS }).map(([centro, orilla]): Sitio => {
    const obra = new Map<number, number>(), poner = (x: number, y: number, z: number, b: number) => { if (m.dentro(x, y, z)) obra.set(m.indice(x, y, z), b); };
    const ver = (x: number, y: number, z: number) => (m.dentro(x, y, z) ? obra.get(m.indice(x, y, z)) || m.get(x, y, z) : 0);
    isla(centro, poner);
    if (orilla) tenderPuente(ver, poner, centro, orilla, num('base:tabla'));
    return { centro, orilla, obra: [...obra].filter(([, b]) => b) };
  });
  if (!sitios.length) return;
  for (const [i, b] of sitios[0]!.obra) m.celdas[i] = b;
  datos.granfaro = { sitios } satisfies Lugares;

  function isla([cx, cy, cz]: Vec3, poner: Poner): void {
    const musgo = num('base:musgo'), tierra = num('base:arcilla'), piedra = num('base:pizarra');
    for (let z = -ISLA; z <= ISLA; z++) for (let x = -ISLA; x <= ISLA; x++) {
      const d = Math.hypot(x, z) / (ISLA * (0.86 + 0.14 * ruido((cx + x) * 0.2, (cz + z) * 0.2, semilla + 71)));
      if (d >= 1) continue;
      const fondo = -1 - Math.round((1 - d) ** 0.7 * 11 + ruido(x * 0.35, z * 0.35, semilla + 72) * 3 * (1 - d));
      for (let y = fondo; y <= 0; y++) poner(cx + x, cy + y, cz + z, y === 0 ? musgo : y > -3 ? tierra : piedra);
    }
    for (const [x, y, z, id] of ruina(crearAzar(semilla ^ hashTexto('granfaro/ruina')), existe)) poner(cx + x, cy + y, cz + z, id ? num(id) : 0);
  }
}
/** ¿Hay algo hecho por quien juega donde va esta isla? */
export function pisado(m: Mundo, { centro: [x, , z] }: Sitio): boolean {
  for (const i of m.cambios.keys()) { const [a, , c] = m.posicion(i); if (Math.hypot(a - x, c - z) < ISLA + 3) return true; }
  return false;
}
/** Pasa la isla de un lugar a otro, como si el mundo se hubiera hecho así. No toca lo que cambió quien juega. */
export function mudar(m: Mundo, de: Sitio, a: Sitio): void {
  const hacer = (i: number, b: number) => { m.cambiar(...m.posicion(i), b); m.cambios.delete(i); };
  for (const [i, b] of de.obra) if (!m.cambios.has(i) && m.celdas[i] === b) hacer(i, 0);
  for (const [i, b] of a.obra) if (!m.cambios.has(i) && !m.celdas[i]) hacer(i, b);
}
/** Dónde queda parado quien llega, frente a la puerta. */
export const entrada = ({ centro: [x, y, z] }: Sitio): Vec3 => [x + ENTRADA[0] + 0.5, y + ENTRADA[1], z + ENTRADA[2] + 0.5];
