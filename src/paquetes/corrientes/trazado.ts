import { ALTO, type Mundo } from '../../motor/mundo';
import type { Isla, Vec3 } from '../../motor/tipos';

/** Una columna de aire que sube. `x` y `z` son el centro. */
export interface Corriente { x: number; z: number; base: number; tope: number; radio: number }
/** Un viaje posible: de qué corriente se sale y a qué isla se llega. */
export interface Tramo { corriente: Corriente; a: Isla }

export const RADIO = 3, FUERZA = 7;
/** Metros que se avanzan planeando por cada metro que se baja, con margen. */
const PLANEO = 3, COLCHON = 7, BAJO = 12;
/** Un hueco más chico que esto se cubre con una sola corriente en el medio. */
const COMPARTE = 10, CERCA = 7;
/** Metros que se busca hacia los costados cuando el hueco directo es angosto. */
const COSTADO = 18;

/** Pares de islas que conviene unir: el recorrido más corto que las toca a todas. Las `unidas` ya tienen el suyo. */
export function enlaces(islas: readonly Isla[], unidas: readonly Isla[] = []): [Isla, Isla][] {
  const dentro = new Set(unidas.length ? unidas : islas.slice(0, 1)), total = unidas.length + islas.length, pares: [Isla, Isla][] = [];
  // De cada una que falta, la más cercana entre las que ya están: al sumar una sólo hay que comparar con ella. Si empatan, gana la que entró primero.
  const cerca = islas.map(() => ({ d: Infinity, a: null as Isla | null, orden: 0 }));
  let orden = 0;
  const sumar = (a: Isla) => { orden++; islas.forEach((b, i) => { const c = cerca[i]!, d = dentro.has(b) ? Infinity : Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r; if (d < c.d) { c.d = d; c.a = a; c.orden = orden; } }); };
  for (const a of dentro) sumar(a);
  while (dentro.size < total) {
    let k = -1;
    islas.forEach((b, i) => { const c = cerca[i]!; if (c.a && !dentro.has(b) && (k < 0 || c.d < cerca[k]!.d || (c.d === cerca[k]!.d && c.orden < cerca[k]!.orden))) k = i; });
    const b = islas[k]!;
    pares.push([cerca[k]!.a!, b]);
    dentro.add(b);
    sumar(b);
  }
  return pares;
}

function vacio(m: Mundo, x: number, z: number): boolean {
  const R = RADIO + 0.6;
  for (let c = Math.floor(z - R); c <= z + R; c++) for (let a = Math.floor(x - R); a <= x + R; a++)
    if (Math.hypot(a + 0.5 - x, c + 0.5 - z) < R + 0.5 && m.cima(a, c) >= 0) return false;
  return true;
}

export function trazar(m: Mundo, islas: readonly Isla[], unidas: readonly Isla[] = []): { corrientes: Corriente[]; tramos: Tramo[] } {
  const corrientes: Corriente[] = [], tramos: Tramo[] = [];
  const poner = (x: number, z: number, islasCerca: Isla[], destinos: Isla[]) => {
    const alto = Math.max(...destinos.map((i) => i.y + COLCHON + Math.max(0, Math.hypot(i.x - x, i.z - z) - i.r * 0.7) / PLANEO));
    let c = corrientes.find((o) => Math.hypot(o.x - x, o.z - z) < CERCA);
    if (!c) corrientes.push((c = { x, z, base: Infinity, tope: 0, radio: RADIO }));
    c.tope = Math.min(ALTO + 4, Math.max(c.tope, alto));
    c.base = Math.min(c.base, ...islasCerca.map((i) => i.y - BAJO));
    for (const a of destinos) tramos.push({ corriente: c, a });
  };
  for (const [a, b] of enlaces(islas, unidas)) {
    const l = Math.hypot(b.x - a.x, b.z - a.z), en = (t: number) => [a.x + ((b.x - a.x) * t) / l, a.z + ((b.z - a.z) * t) / l] as const;
    let ta = 0, tb = l;
    while (ta < l && !vacio(m, ...en(ta))) ta += 0.5;
    while (tb > ta && !vacio(m, ...en(tb))) tb -= 0.5;
    if (ta >= l) {
      // El hueco es angosto: se busca lugar hacia los costados.
      const [x, z] = en((a.r + l - b.r) / 2), nx = (a.z - b.z) / l, nz = (b.x - a.x) / l;
      const s = Array.from({ length: COSTADO * 2 }, (_, i) => (i % 2 ? -1 : 1) * (1 + (i >> 1))).find((k) => vacio(m, x + nx * k, z + nz * k));
      if (s) poner(x + nx * s, z + nz * s, [a, b], [a, b]);
      continue;
    }
    if (tb - ta <= COMPARTE) poner(...en((ta + tb) / 2), [a, b], [a, b]);
    else { poner(...en(ta), [a], [b]); poner(...en(tb), [b], [a]); }
  }
  return { corrientes, tramos };
}

/** La que sale de un respiradero, hasta el primer techo. */
export function desdeBloque(m: Mundo, [x, y, z]: Vec3): Corriente {
  let tope = y + 1;
  while (tope < y + 17 && !m.solido(x, tope, z)) tope++;
  return { x: x + 0.5, z: z + 0.5, base: y + 1, tope, radio: 1.6 };
}

/** Metros por segundo que levanta el aire en ese punto; afloja cerca del tope para quedar flotando. */
export function empuje(corrientes: Iterable<Corriente>, [x, y, z]: Vec3): number {
  let f = 0;
  for (const c of corrientes)
    if (y >= c.base - 0.5 && y < c.tope && Math.hypot(c.x - x, c.z - z) < c.radio) f = Math.max(f, FUERZA * Math.min(1, (c.tope - y) / 3));
  return f;
}
