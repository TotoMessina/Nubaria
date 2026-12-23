import type { Mundo } from './mundo';
import type { Vec3 } from './tipos';

/** ¿Una caja apoyada en (x,y,z), de medio ancho `an` y alto `al`, toca algún bloque? */
export function choca(m: Mundo, x: number, y: number, z: number, an: number, al: number): boolean {
  for (let b = Math.floor(y); b <= Math.floor(y + al); b++)
    for (let c = Math.floor(z - an); c <= Math.floor(z + an); c++)
      for (let a = Math.floor(x - an); a <= Math.floor(x + an); a++) if (m.solido(a, b, c)) return true;
  return false;
}

/** Distancia a la que un rayo (con dirección de largo 1) entra en una esfera, o null si no la toca. */
export function rayoEsfera(o: Vec3, d: Vec3, c: Vec3, r: number): number | null {
  const v = c.map((k, i) => k - o[i]!) as Vec3, largo = v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
  const lejos2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - largo ** 2;
  if (lejos2 > r * r) return null;
  const entra = largo - Math.sqrt(r * r - lejos2), sale = largo + Math.sqrt(r * r - lejos2);
  return sale < 0 ? null : Math.max(0, entra);
}

export interface Impacto { pos: Vec3; normal: Vec3; num: number }

/** Primer bloque que encuentra un rayo. Con `soloCubos` las plantas no lo frenan. */
export function rayo(m: Mundo, o: Vec3, d: Vec3, max: number, soloCubos = false): Impacto | null {
  const p = o.map(Math.floor) as Vec3, n: Vec3 = [0, 0, 0];
  const paso = d.map((v) => Math.abs(1 / v));
  const t = d.map((v, i) => (v === 0 ? Infinity : (v > 0 ? p[i]! + 1 - o[i]! : o[i]! - p[i]!) * paso[i]!));
  for (;;) {
    const num = m.get(...p);
    if (num && (!soloCubos || m.solido(...p))) return { pos: p, normal: n, num };
    const i = t[0]! < t[1]! ? (t[0]! < t[2]! ? 0 : 2) : t[1]! < t[2]! ? 1 : 2;
    if (t[i]! > max) return null;
    const s = Math.sign(d[i]!);
    p[i]! += s; t[i]! += paso[i]!; n.fill(0); n[i] = -s;
  }
}
