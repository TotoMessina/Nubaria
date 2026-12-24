import { altura, avance, ENTRA, esquinaDe, RUMBOS, SALE } from '../motor/formas';
import type { Mundo } from '../motor/mundo';

/** Caras de más para las rampas: RAMPA + rumbo hacia el que suben. */
const RAMPA = 6;
/** Usan medios bloques: en el byte de la cara, 16, 32 y 64 suman medio en x, y, z. */
export const MEDIOS = [16, 32, 64] as const;
/** En el byte de los bordes: esa cara no recibe sol si no ve el cielo. Los techos terminan en filo, y por ahí se colaría en las sombras. */
const ADENTRO = 16;

type Punto = readonly [x: number, y: number, z: number];
const normalDe = (cara: number): Punto => {
  if (cara >= RAMPA) { const [x, z] = RUMBOS[cara - RAMPA]!; return [-x, 1, -z]; }
  const s = cara & 1 ? -1 : 1, d = cara >> 1;
  return [d === 0 ? s : 0, d === 1 ? s : 0, d === 2 ? s : 0];
};

/** Las caras de medio bloque, una escalera o un techo. Los puntos van en medios bloques, de 0 a 2. */
export function mallarForma(m: Mundo, x: number, y: number, z: number, num: number, donde: Punto, out: number[], abierto: (x: number, y: number, z: number) => number): void {
  const f = m.forma(x, y, z)!, dobla = esquinaDe(m, x, y, z), propio = y >= m.cielo[m.columna(x, z)]! ? 4 : 0;
  const emitir = (puntos: Punto[], cara: number, cielo: number, ao = 3, bordes = 0) => {
    // Un triángulo repite la última punta. Se da vuelta si quedó mirando para adentro.
    const [a, b, c, d = c] = puntos as [Punto, Punto, Punto, Punto?], n = normalDe(cara), p = b.map((v, i) => v - a[i]!), q = c.map((v, i) => v - a[i]!);
    const mira = (p[1]! * q[2]! - p[2]! * q[1]!) * n[0] + (p[2]! * q[0]! - p[0]! * q[2]!) * n[1] + (p[0]! * q[1]! - p[1]! * q[0]!) * n[2];
    for (const v of mira < 0 ? [a, d, c, b] : [a, b, c, d])
      out.push(donde[0] + (v[0] >> 1), donde[1] + (v[1] >> 1), donde[2] + (v[2] >> 1), cara + v.reduce((s, k, i) => s + (k & 1 ? MEDIOS[i]! : 0), 0), ao | ((num >> 8) << 2), num & 255, cielo, bordes);
  };
  /** Los cuatro costados de una celda: qué cara es, hacia dónde queda y las dos puntas de abajo, de 0 a 1. */
  const costados = [[0, 1, 0, [1, 0], [1, 1]], [1, -1, 0, [0, 0], [0, 1]], [4, 0, 1, [0, 1], [1, 1]], [5, 0, -1, [0, 0], [1, 0]]] as const;
  const piso = f.clase === 'alta' ? 1 : 0;
  if (piso || !m.cubo(x, y - 1, z)) emitir([[0, piso, 0], [2, piso, 0], [2, piso, 2], [0, piso, 2]], 3, 0, 3, ADENTRO);

  if (f.clase === 'techo') {
    const d = f.rumbo ?? 0, h = (a: number, b: number) => altura(f, dobla, a, b) * 2;
    if (!dobla) emitir([[0, h(0, 0), 0], [2, h(1, 0), 0], [2, h(1, 1), 2], [0, h(0, 1), 2]], RAMPA + d, propio);
    else {
      // Dos triángulos que se juntan en la diagonal.
      const e = dobla - (dobla < ENTRA ? SALE : ENTRA), en = (u: number, v: number): Punto => {
        const [a, b] = ([[0, 0], [0, 1], [1, 0], [1, 1]] as const).find(([p, q]) => avance(d, p, q) === u && avance(e, p, q) === v)!;
        return [a * 2, h(a, b), b * 2];
      }, sale = dobla < ENTRA;
      emitir([en(0, 0), en(1, 1), en(0, 1)], RAMPA + (sale ? d : e), propio);
      emitir([en(0, 0), en(1, 0), en(1, 1)], RAMPA + (sale ? e : d), propio);
    }
    for (const [cara, dx, dz, a, b] of costados) {
      const ha = h(a[0], a[1]), hb = h(b[0], b[1]), o = m.forma(x + dx, y, z + dz);
      if ((!ha && !hb) || m.cubo(x + dx, y, z + dz)) continue;
      // Entre dos tramos de la misma fila no se ve nada.
      if (ha !== hb && !dobla && o?.clase === 'techo' && (o.rumbo ?? 0) === d && !esquinaDe(m, x + dx, y, z + dz)) continue;
      const A: Punto = [a[0] * 2, 0, a[1] * 2], B: Punto = [b[0] * 2, 0, b[1] * 2], Ah: Punto = [A[0], ha, A[2]], Bh: Punto = [B[0], hb, B[2]];
      emitir(!ha ? [A, B, Bh] : !hb ? [A, B, Ah] : [A, B, Bh, Ah], cara, abierto(x + dx, y, z + dz) * 4, 3, ADENTRO);
    }
    return;
  }

  // Lo demás son columnas: una sola, o cuatro en las escaleras.
  const n = f.clase === 'escalera' ? 2 : 1, t = 2 / n, alto = (i: number, k: number) => altura(f, dobla, (i + 0.5) / n, (k + 0.5) / n) * 2;
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    const h = alto(i, k), x1 = i * t, z1 = k * t;
    if (h < 2 || !m.cubo(x, y + 1, z)) emitir([[x1, h, z1], [x1 + t, h, z1], [x1 + t, h, z1 + t], [x1, h, z1 + t]], 2, propio, n > 1 && h < 2 ? 2 : 3);
    for (const [cara, dx, dz, a, b] of costados) {
      const afuera = i + dx < 0 || k + dz < 0 || i + dx >= n || k + dz >= n, desde = afuera ? piso : alto(i + dx, k + dz);
      if (desde >= h || (afuera && m.cubo(x + dx, y, z + dz))) continue;
      const [ax, az, bx, bz] = [x1 + a[0] * t, z1 + a[1] * t, x1 + b[0] * t, z1 + b[1] * t];
      emitir([[ax, desde, az], [bx, desde, bz], [bx, h, bz], [ax, h, az]], cara, afuera ? abierto(x + dx, y, z + dz) * 4 : propio);
    }
  }
}
