import { cajas, type Caja } from './formas';
import type { Mundo } from './mundo';
import type { Vec3 } from './tipos';

/** ¿Una caja apoyada en (x,y,z), de medio ancho `an` y alto `al`, toca algún bloque? */
export function choca(m: Mundo, x: number, y: number, z: number, an: number, al: number): boolean {
  for (let b = Math.floor(y); b <= Math.floor(y + al); b++)
    for (let c = Math.floor(z - an); c <= Math.floor(z + an); c++)
      for (let a = Math.floor(x - an); a <= Math.floor(x + an); a++) {
        if (!m.solido(a, b, c)) continue;
        if (!m.forma(a, b, c)) return true;
        for (const q of cajas(m, a, b, c)) if (y < b + q[4] && y + al > b + q[1] && pisa(q, a, c, x, z, an)) return true;
      }
  return false;
}
/** ¿El pie, de medio ancho `an`, cae sobre esa caja visto desde arriba? */
const pisa = (q: Caja, a: number, c: number, x: number, z: number, an: number) => x + an > a + q[0] && x - an < a + q[3] && z + an > c + q[2] && z - an < c + q[5];

/** Altura del piso donde quedan apoyados unos pies que se hundieron hasta `y`; si no hay, devuelve `y`. */
export function tope(m: Mundo, x: number, y: number, z: number, an: number): number {
  // En una rampa, el escalón más alto puede ser el primero de la capa de arriba.
  const arriba = Math.floor(y) + 1, otro = capa(m, x, arriba, z, an);
  return otro > arriba && otro - y < 0.6 ? otro : capa(m, x, y, z, an);
}
/** Lo más alto que hay por encima de `y` en su capa de bloques. */
function capa(m: Mundo, x: number, y: number, z: number, an: number): number {
  const b = Math.floor(y);
  let t = y;
  for (let c = Math.floor(z - an); c <= Math.floor(z + an); c++)
    for (let a = Math.floor(x - an); a <= Math.floor(x + an); a++) {
      if (!m.solido(a, b, c)) continue;
      if (!m.forma(a, b, c)) return b + 1;
      for (const q of cajas(m, a, b, c)) if (pisa(q, a, c, x, z, an)) t = Math.max(t, b + q[4]);
    }
  return t;
}

/** Distancia a la que un rayo (con dirección de largo 1) entra en una esfera, o null si no la toca. */
export function rayoEsfera(o: Vec3, d: Vec3, c: Vec3, r: number): number | null {
  const v = c.map((k, i) => k - o[i]!) as Vec3, largo = v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
  const lejos2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - largo ** 2;
  if (lejos2 > r * r) return null;
  const entra = largo - Math.sqrt(r * r - lejos2), sale = largo + Math.sqrt(r * r - lejos2);
  return sale < 0 ? null : Math.max(0, entra);
}

export interface Impacto { pos: Vec3; normal: Vec3; num: number; /** Dónde pega el rayo. */ punto: Vec3 }

/** Dónde entra un rayo en una caja: distancia y eje, o null. */
function entrada(o: Vec3, d: Vec3, [x, y, z]: Vec3, q: Caja): [t: number, eje: number] | null {
  const c = [x, y, z];
  let entra = -Infinity, sale = Infinity, eje = -1;
  for (let e = 0; e < 3; e++) {
    const a = (c[e]! + q[e]! - o[e]!) / d[e]!, b = (c[e]! + q[e + 3]! - o[e]!) / d[e]!;
    if (d[e] === 0) { if (o[e]! < c[e]! + q[e]! || o[e]! > c[e]! + q[e + 3]!) return null; continue; }
    if (Math.min(a, b) > entra) { entra = Math.min(a, b); eje = e; }
    sale = Math.min(sale, Math.max(a, b));
  }
  return entra > sale || sale < 0 ? null : [Math.max(0, entra), eje];
}

/** Primer bloque que encuentra un rayo. Con `soloCubos` las plantas no lo frenan. Los líquidos sólo cuentan si se los pide. */
export function rayo(m: Mundo, o: Vec3, d: Vec3, max: number, soloCubos = false, liquidos = false): Impacto | null {
  const p = o.map(Math.floor) as Vec3, n: Vec3 = [0, 0, 0];
  const paso = d.map((v) => Math.abs(1 / v));
  const t = d.map((v, i) => (v === 0 ? Infinity : (v > 0 ? p[i]! + 1 - o[i]! : o[i]! - p[i]!) * paso[i]!));
  let recorrido = 0;
  for (;;) {
    const num = m.get(...p);
    if (num && (!soloCubos || m.solido(...p)) && (liquidos || !m.soloLiquido(...p))) {
      const en = (k: number) => o.map((v, i) => v + d[i]! * k) as Vec3;
      if (!m.forma(...p)) return { pos: p, normal: n, num, punto: en(recorrido) };
      // De una forma sólo cuenta la parte llena: por el hueco se puede apuntar a lo de atrás.
      let mejor: [t: number, eje: number] | null = null;
      for (const q of cajas(m, ...p)) { const h = entrada(o, d, p, q); if (h && (!mejor || h[0] < mejor[0])) mejor = h; }
      if (mejor && mejor[0] <= max) return { pos: p, normal: [0, 1, 2].map((i) => (i === mejor[1] ? -Math.sign(d[i]!) : 0)) as Vec3, num, punto: en(mejor[0]) };
    }
    const i = t[0]! < t[1]! ? (t[0]! < t[2]! ? 0 : 2) : t[1]! < t[2]! ? 1 : 2;
    if (t[i]! > max) return null;
    recorrido = t[i]!;
    const s = Math.sign(d[i]!);
    p[i]! += s; t[i]! += paso[i]!; n.fill(0); n[i] = -s;
  }
}
