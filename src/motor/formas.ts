import type { Mundo } from './mundo';

/** `losa` es medio bloque apoyado abajo y `alta`, medio pegado arriba. */
export type Clase = 'losa' | 'alta' | 'escalera' | 'techo';
/** Un bloque que no llena su celda pero se dibuja con la misma textura que los cubos. */
export interface DefForma { clase: Clase; /** Hacia dónde sube: lugar en `RUMBOS`. */ rumbo?: number }
/** x y z de una esquina y x y z de la otra, de 0 a 1 dentro de la celda. */
export type Caja = readonly [number, number, number, number, number, number];
export const RUMBOS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;

/** Cuadritos por lado con los que se choca: la rampa del techo es, para los pies, una escalera de cuatro escalones. */
const PARTES: Record<Clase, number> = { losa: 1, alta: 1, escalera: 2, techo: 4 };
/** Las esquinas se guardan en un número: 0 derecho, SALE + rumbo hacia afuera, ENTRA + rumbo hacia adentro. */
export const SALE = 1, ENTRA = 5;

/** Avance de 0 a 1 en ese rumbo, para un punto de la celda. */
export const avance = (rumbo: number, x: number, z: number): number => [z, x, 1 - z, 1 - x][rumbo]!;

/** Cómo dobla una escalera o un techo según los que tiene adelante y atrás, de cualquier material. */
export function esquinaDe(m: Mundo, x: number, y: number, z: number): number {
  const f = m.forma(x, y, z);
  if (!f || (f.clase !== 'escalera' && f.clase !== 'techo')) return 0;
  const d = f.rumbo ?? 0, [dx, dz] = RUMBOS[d]!;
  const rumboEn = (a: number, c: number) => { const o = m.forma(a, y, c); return o?.clase === f.clase ? o.rumbo ?? 0 : -1; };
  for (const [codigo, lado] of [[SALE, 1], [ENTRA, -1]] as const) {
    const e = rumboEn(x + dx * lado, z + dz * lado);
    if (e < 0 || (e + d) % 2 === 0) continue;
    // Si al costado sigue la misma fila, no es una esquina.
    const [ex, ez] = RUMBOS[e]!;
    if (rumboEn(x - ex * lado, z - ez * lado) !== d) return codigo + e;
  }
  return 0;
}

/** Altura de la superficie en un punto de la celda. */
export function altura(f: DefForma, esquina: number, x: number, z: number): number {
  if (f.clase === 'losa') return 0.5;
  if (f.clase === 'alta') return 1;
  const sube = (rumbo: number) => { const a = avance(rumbo, x, z); return f.clase === 'techo' ? a : a < 0.5 ? 0.5 : 1; }, h = sube(f.rumbo ?? 0);
  return !esquina ? h : esquina < ENTRA ? Math.min(h, sube(esquina - SALE)) : Math.max(h, sube(esquina - ENTRA));
}

const hechas = new Map<string, Caja[]>();
/** Las cajas con las que se choca en esa celda, que tiene que tener una forma. */
export function cajas(m: Mundo, x: number, y: number, z: number): readonly Caja[] {
  const f = m.forma(x, y, z)!, esquina = esquinaDe(m, x, y, z), clave = `${f.clase}${f.rumbo ?? 0}${esquina}`;
  let l = hechas.get(clave);
  if (l) return l;
  const n = PARTES[f.clase];
  l = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++)
    l.push([i / n, f.clase === 'alta' ? 0.5 : 0, k / n, (i + 1) / n, altura(f, esquina, (i + 0.5) / n, (k + 0.5) / n), (k + 1) / n]);
  hechas.set(clave, l);
  return l;
}
