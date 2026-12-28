import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { RAPIDEZ, SUBE, dura } from './reglas';

export interface Sitio { pos: Vec3; /** Hacia dónde queda mirando, si no va a ningún lado. */ rumbo: number }
export interface Tramo { a: Sitio; b: Sitio; metros: number; /** Altura cada dos metros. */ alto: number[] }
export interface Punto { pos: Vec3; rumbo: number; /** Cuánto sube o baja la trompa. */ cabeceo: number; anda: boolean }
/** Medio ancho y medio largo que hacen falta, con los ciervos. */
const ANCHO = 1, LARGO = 3, AIRE = 1.2, PASO = 2, CUESTA = 1.1;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** El lugar parejo, firme y a cielo abierto más cercano a un punto donde entra la caravana. */
export function sitio(m: Mundo, [cx, cy, cz]: Readonly<Vec3>, desde: number, hasta: number, desnivel = 8): Sitio | null {
  const cimas = new Map<number, number>(), cima = (x: number, z: number) => { const k = (x + 4096) * 8192 + z + 4096; let y = cimas.get(k); if (y === undefined) cimas.set(k, (y = m.cima(x, z))); return y; };
  const entra = (x: number, z: number, dx: number, dz: number): boolean => {
    const y = cima(x, z);
    if (y < 0 || Math.abs(y + 1 - cy) > desnivel) return false;
    for (let l = -LARGO; l <= LARGO; l++) for (let w = -ANCHO; w <= ANCHO; w++) {
      const a = x + dx * l + dz * w, b = z + dz * l + dx * w;
      if (cima(a, b) !== y || !m.cubo(a, y, b)) return false;
      for (let h = 1; h <= 3; h++) if (m.get(a, y + h, b) && (m.liquido(a, y + h, b) || h > 1)) return false;
    }
    return true;
  };
  for (let r = desde; r <= hasta; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
    if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
    const x = cx + a, z = cz + b, largo = Math.abs(a) > Math.abs(b);
    // Mejor de costado a la plaza, como una parada.
    for (const [dx, dz] of largo ? [[0, 1], [1, 0]] : [[1, 0], [0, 1]]) if (entra(x, z, dx!, dz!)) return { pos: [x + 0.5, cima(x, z) + 1, z + 0.5], rumbo: Math.atan2(dx!, dz!) };
  }
  return null;
}
/** De un sitio a otro por arriba de todo lo que haya, sin pendientes bruscas. */
export function tramo(m: Mundo, a: Sitio, b: Sitio): Tramo {
  const metros = plano(a.pos, b.pos), n = Math.max(2, Math.ceil(metros / PASO)), ux = (b.pos[0] - a.pos[0]) / (metros || 1), uz = (b.pos[2] - a.pos[2]) / (metros || 1), piso = Math.min(a.pos[1], b.pos[1]) - 4;
  const alto = Array.from({ length: n + 1 }, (_, i) => {
    let y = piso;
    for (const l of [-2, 0, 2]) for (const w of [-2, -1, 0, 1, 2]) { const s = (metros * i) / n + l; y = Math.max(y, m.cima(Math.floor(a.pos[0] + ux * s + uz * w), Math.floor(a.pos[2] + uz * s - ux * w)) + 1 + AIRE); }
    return y;
  });
  for (let i = 1; i <= n; i++) alto[i] = Math.max(alto[i]!, alto[i - 1]! - CUESTA);
  for (let i = n - 1; i >= 0; i--) alto[i] = Math.max(alto[i]!, alto[i + 1]! - CUESTA);
  return { a, b, metros, alto };
}
/** Dónde está a los `t` segundos de haber salido. */
export function punto(q: Tramo, t: number): Punto {
  const { a, b, metros, alto } = q, n = alto.length - 1, rumbo = Math.atan2(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2]), suave = (k: number) => k * k * (3 - 2 * k), total = dura(metros);
  if (t < SUBE) return { pos: [a.pos[0], a.pos[1] + (alto[0]! - a.pos[1]) * suave(Math.max(0, t) / SUBE), a.pos[2]], rumbo, cabeceo: 0, anda: true };
  if (t >= total - SUBE) return { pos: [b.pos[0], b.pos[1] + (alto[n]! - b.pos[1]) * suave(Math.max(0, total - t) / SUBE), b.pos[2]], rumbo, cabeceo: 0, anda: t < total };
  const s = (t - SUBE) * RAPIDEZ, u = Math.min(1, s / (metros || 1)), i = Math.min(n - 1, Math.floor(u * n)), k = u * n - i;
  // La altura se promedia entre los puntos de al lado, para que no dé saltos.
  const h = (x: number) => (alto[Math.max(0, x - 1)]! + alto[Math.min(n, Math.max(0, x))]! * 2 + alto[Math.min(n, x + 1)]!) / 4, mezcla = Math.min(1, s / 6, (metros - s) / 6), liso = h(i) + (h(i + 1) - h(i)) * k, justo = alto[i]! + (alto[i + 1]! - alto[i]!) * k;
  return { pos: [a.pos[0] + (b.pos[0] - a.pos[0]) * u, justo + (liso - justo) * Math.max(0, mezcla), a.pos[2] + (b.pos[2] - a.pos[2]) * u], rumbo, cabeceo: Math.atan2((h(i + 1) - h(i)), PASO) * Math.max(0, mezcla), anda: true };
}
/** Un viaje: en dos partes si por el medio hay dónde descansar, lejos de los pueblos. */
export function viaje(m: Mundo, a: Sitio, b: Sitio, evita: readonly Readonly<Vec3>[]): Tramo[] {
  const metros = plano(a.pos, b.pos);
  if (metros > 70) for (const u of [0.5, 0.4, 0.6, 0.3, 0.7]) {
    const c: Vec3 = [Math.floor(a.pos[0] + (b.pos[0] - a.pos[0]) * u), 0, Math.floor(a.pos[2] + (b.pos[2] - a.pos[2]) * u)], d = sitio(m, c, 0, 16, 99);
    if (d && evita.every((p) => plano(p, d.pos) > 45)) return [tramo(m, a, d), tramo(m, d, b)];
  }
  return [tramo(m, a, b)];
}
