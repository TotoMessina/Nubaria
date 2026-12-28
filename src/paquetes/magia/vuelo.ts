import { rayo, rayoEsfera } from '../../motor/fisica';
import type { Mundo } from '../../motor/mundo';
import type { Golpeable, Vec3 } from '../../motor/tipos';

/** Metros por segundo. */
export const RAPIDEZ = 26;
export interface Chispa { pos: Vec3; dir: Vec3; /** Metros que le quedan. */ queda: number; dano: number }
export interface Choque { punto: Vec3; quien?: Golpeable; /** La celda contra la que dio. */ celda?: Vec3 }

/** Mueve una chispa, derecho. Devuelve contra qué dio, o null si sigue. Las plantas no la frenan. */
export function volar(c: Chispa, m: Mundo, dt: number, vivos: Iterable<Golpeable>, rapidez = RAPIDEZ): Choque | null {
  let lejos = Math.min(c.queda, rapidez * dt), quien: Golpeable | undefined;
  const pared = rayo(m, c.pos, c.dir, lejos, true);
  if (pared) lejos = Math.min(lejos, Math.hypot(...pared.punto.map((v, i) => v - c.pos[i]!)));
  for (const g of vivos) {
    // Con radio 0 no se le puede pegar.
    const t = g.radio > 0 ? rayoEsfera(c.pos, c.dir, g.centro(), g.radio + 0.12) : null;
    if (t !== null && t <= lejos) { lejos = t; quien = g; }
  }
  c.pos = c.pos.map((v, i) => v + c.dir[i]! * lejos) as Vec3;
  c.queda -= lejos;
  return quien ? { punto: c.pos, quien } : pared ? { punto: c.pos, celda: pared.pos } : null;
}

/** Los monstruos que están adelante, a menos de `lejos`, sin una pared en el medio. Los animales y los vecinos no cuentan. */
export function adelante(m: Mundo, ojos: Vec3, mirada: Vec3, vivos: Iterable<Golpeable>, lejos: number): { quien: Golpeable; dir: Vec3 }[] {
  const l: { quien: Golpeable; dir: Vec3 }[] = [];
  for (const g of vivos) {
    if (!g.hostil || g.radio <= 0) continue;
    const d = g.centro().map((v, i) => v - ojos[i]!) as Vec3, largo = Math.hypot(...d) || 1, dir = d.map((v) => v / largo) as Vec3;
    if (largo - g.radio > lejos || dir[0] * mirada[0] + dir[1] * mirada[1] + dir[2] * mirada[2] < 0.5) continue;
    if (rayo(m, ojos, dir, Math.max(0, largo - g.radio), true)) continue;
    l.push({ quien: g, dir });
  }
  return l;
}
