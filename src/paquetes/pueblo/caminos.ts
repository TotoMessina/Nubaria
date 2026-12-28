import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** ¿Una persona puede estar parada en esa celda? Puede tener los pies en el agua, pero no nadar ni quemarse. */
export const parable = (m: Mundo, x: number, y: number, z: number): boolean => m.solido(x, y - 1, z) && !m.solido(x, y, z) && !m.solido(x, y + 1, z) && !m.liquido(x, y + 1, z) && !m.liquido(x, y, z)?.def.quema;

/** La celda donde está parado alguien, o la más cercana hacia abajo. */
export function celdaDe(m: Mundo, [x, y, z]: Vec3): Vec3 | null {
  const a = Math.floor(x), c = Math.floor(z);
  // Parado sobre medio bloque o un escalón, los pies están adentro de esa celda: su lugar es el de arriba.
  for (let b = Math.floor(y + 0.1) + Number(!!m.forma(a, Math.floor(y + 0.1), c)), k = 0; k < 4; k++, b--) if (parable(m, a, b, c)) return [a, b, c];
  return null;
}

/**
 * Todo lo que se alcanza a pie desde una celda, hasta `max` lugares: sube y baja de a un bloque, así siempre se puede volver.
 * `basta` corta la búsqueda y `estorba` marca lo que hay que rodear; el camino se arma con `ruta`.
 */
export function alcanzar(m: Mundo, desde: Vec3, max: number, basta?: (p: Vec3) => boolean, estorba?: (x: number, y: number, z: number) => boolean): { lugares: Vec3[]; hallado: Vec3 | null; ruta(a: Vec3): Vec3[] } {
  const lugares: Vec3[] = [desde], viene = new Map<number, Vec3 | null>([[m.indice(...desde), null]]);
  let hallado: Vec3 | null = null;
  for (let i = 0; i < lugares.length && lugares.length < max; i++) {
    const p = lugares[i]!, [x, y, z] = p;
    if (basta?.(p)) { hallado = p; break; }
    for (const [dx, dz] of LADOS) for (const dy of [0, 1, -1]) {
      const a = x + dx, b = y + dy, c = z + dz;
      if (!m.dentro(a, b, c) || !parable(m, a, b, c) || estorba?.(a, b, c)) continue;
      // Para subir hace falta aire sobre la cabeza; para bajar, sobre el escalón.
      if (dy > 0 ? m.solido(x, y + 2, z) : dy < 0 && m.solido(a, y + 1, c)) continue;
      const k = m.indice(a, b, c);
      if (!viene.has(k)) { viene.set(k, p); lugares.push([a, b, c]); }
      break;
    }
  }
  return {
    lugares, hallado,
    ruta(a) { const r: Vec3[] = []; for (let q: Vec3 | null | undefined = a; q; q = viene.get(m.indice(...q))) r.unshift(q); return r; },
  };
}

/** Un camino hasta un lugar que se sabe cuál es, con los mismos pasos que `alcanzar`. Va probando primero lo que acerca, así llega lejos sin mirar toda la isla. Null si no hay, o si pasa de `max` lugares. */
export function caminoA(m: Mundo, desde: Vec3, hasta: Vec3, max: number, estorba?: (x: number, y: number, z: number) => boolean): Vec3[] | null {
  interface Nodo { p: Vec3; van: number; nota: number; de: Nodo | null }
  const falta = (p: Vec3) => Math.abs(p[0] - hasta[0]) + Math.abs(p[2] - hasta[2]) + Math.abs(p[1] - hasta[1]) * 0.5, monton: Nodo[] = [], mejor = new Map<number, number>(), fin = m.indice(...hasta);
  const meter = (n: Nodo) => { let i = monton.push(n) - 1; while (i) { const a = (i - 1) >> 1; if (monton[a]!.nota <= n.nota) break; monton[i] = monton[a]!; i = a; } monton[i] = n; };
  const sacar = (): Nodo => {
    const [sale] = monton as [Nodo], n = monton.pop()!;
    if (monton.length) { let i = 0; for (;;) { let h = i * 2 + 1; if (h >= monton.length) break; if (h + 1 < monton.length && monton[h + 1]!.nota < monton[h]!.nota) h++; if (monton[h]!.nota >= n.nota) break; monton[i] = monton[h]!; i = h; } monton[i] = n; }
    return sale;
  };
  meter({ p: desde, van: 0, nota: falta(desde), de: null });
  mejor.set(m.indice(...desde), 0);
  for (let vistos = 0; monton.length && vistos < max; vistos++) {
    const n = sacar(), [x, y, z] = n.p, aca = m.indice(x, y, z);
    if (aca === fin) { const r: Vec3[] = []; for (let q: Nodo | null = n; q; q = q.de) r.unshift(q.p); return r; }
    if (n.van > mejor.get(aca)!) continue;
    for (const [dx, dz] of LADOS) for (const dy of [0, 1, -1]) {
      const a = x + dx, b = y + dy, c = z + dz;
      if (!m.dentro(a, b, c) || !parable(m, a, b, c) || estorba?.(a, b, c)) continue;
      if (dy > 0 ? m.solido(x, y + 2, z) : dy < 0 && m.solido(a, y + 1, c)) continue;
      const k = m.indice(a, b, c), van = n.van + 1;
      if (van < (mejor.get(k) ?? Infinity)) { mejor.set(k, van); const p: Vec3 = [a, b, c]; meter({ p, van, nota: van + falta(p), de: n }); }
      break;
    }
  }
  return null;
}
