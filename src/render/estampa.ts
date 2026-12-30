import * as THREE from 'three';
import { hash2 } from '../motor/azar';
import { piel, type Tono } from './animales';
import { anotar, materiaDe, type Materia } from './materias';

/** Un punto adentro de un triángulo: cuánto pesa cada vértice. */
type Peso = readonly [number, number, number];
const medio = (a: Peso, b: Peso, t = 0.5): Peso => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Puntos de adentro y de los lados donde se mira si hay algo dibujado, según cuántas veces se lo puede partir todavía. */
const MIRA = [0, 1, 2].map((d) => { const n = 2 ** d, l: Peso[] = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= n - i; k++) if (Math.max(i, k, n - i - k) < n) l.push([i / n, k / n, (n - i - k) / n]); return l; });
/** Con más colores que esto ya no es un dibujo de tela sino un degradé, y ahí no hay bordes que marcar. */
const COLORES = 12, PARTE = 3, A: Peso = [1, 0, 0], B: Peso = [0, 1, 0], C: Peso = [0, 0, 1];
const tonos = new Map<string, THREE.Color>();
const color = (c: string) => { let x = tonos.get(c); if (!x) tonos.set(c, (x = new THREE.Color(c))); return x; };

/** Un dibujo ya cortado, para repetirlo con otros colores. */
interface Corte { pos: Float32Array; nor: Float32Array; brillo: Float32Array; colores: number }
const cortes = new Map<string, Corte>();
/** Pinta algo ya cortado: cada triángulo, del color que tiene en el medio. Devuelve null si con estos colores hay más partes distintas que cuando se cortó. */
function pintar({ pos, nor, brillo, colores }: Corte, tono: (x: number, y: number, z: number, arriba: number) => string, copiar: boolean): THREE.BufferGeometry | null {
  const n = pos.length / 3, col = new Float32Array(n * 3), de: (Materia | undefined)[] = new Array(n), vistos = new Set<string>();
  for (let i = 0; i < n; i += 3) {
    const o = i * 3, c = tono((pos[o]! + pos[o + 3]! + pos[o + 6]!) / 3, (pos[o + 1]! + pos[o + 4]! + pos[o + 7]!) / 3, (pos[o + 2]! + pos[o + 5]! + pos[o + 8]!) / 3, (nor[o + 1]! + nor[o + 4]! + nor[o + 7]!) / 3), k = color(c), m = materiaDe(c);
    vistos.add(c);
    if (vistos.size > colores) return null;
    for (let q = i; q < i + 3; q++) { const v = brillo[q]!; col[q * 3] = k.r * v; col[q * 3 + 1] = k.g * v; col[q * 3 + 2] = k.b * v; de[q] = m; }
  }
  const r = new THREE.BufferGeometry();
  for (const [k, l] of [['position', copiar ? pos.slice() : pos], ['normal', copiar ? nor.slice() : nor], ['color', col]] as const) r.setAttribute(k, new THREE.BufferAttribute(l, 3));
  anotar(r, n, (i) => de[i]);
  return r;
}

/** Como `piel`, pero con los bordes del dibujo nítidos: corta cada triángulo justo por donde cambia el color, en vez de difuminarlo de un vértice al otro. Para tonos de pocos colores. Cortar lleva su tiempo: con `clave`, que nombra esa forma con ese dibujo, se corta una vez y después sólo se pinta. */
export function estampa(g: THREE.BufferGeometry, tono: Tono, variacion = 0.1, clave?: string): THREE.BufferGeometry {
  if (typeof tono === 'string') return piel(g, tono, variacion);
  const ya = clave ? cortes.get(clave) : undefined, listo = ya && pintar(ya, tono, true);
  if (listo) return listo;
  const s = g.index ? g.toNonIndexed() : g, P = s.getAttribute('position').array, N = s.getAttribute('normal').array, total = s.getAttribute('position').count, usados = new Set<string>();
  for (let i = 0; i < total; i++) usados.add(tono(P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!, N[i * 3 + 1]!));
  if (usados.size > COLORES) return piel(s, tono, variacion);
  const pos: number[] = [], nor: number[] = [], luz: number[] = [], brillo = [1, 1, 1];
  let o = 0;
  const en = (l: ArrayLike<number>, [a, b, c]: Peso, e: number) => l[o + e]! * a + l[o + 3 + e]! * b + l[o + 6 + e]! * c;
  const mira = (p: Peso) => tono(en(P, p, 0), en(P, p, 1), en(P, p, 2), en(N, p, 1));
  const poner = (c: string, ...l: Peso[]) => {
    usados.add(c);
    for (const p of l) {
      const x = en(N, p, 0), y = en(N, p, 1), z = en(N, p, 2), largo = Math.hypot(x, y, z) || 1, v = brillo[0]! * p[0] + brillo[1]! * p[1] + brillo[2]! * p[2];
      pos.push(en(P, p, 0), en(P, p, 1), en(P, p, 2)); nor.push(x / largo, y / largo, z / largo); luz.push(v);
    }
  };
  /** Qué tan lejos deja de ser de ese color yendo de `a` hacia `b`. */
  const borde = (a: Peso, b: Peso, c: string): number => { let lo = 0, hi = 1; for (let i = 0; i < 8; i++) { const t = (lo + hi) / 2; if (mira(medio(a, b, t)) === c) lo = t; else hi = t; } return (lo + hi) / 2; };
  const cortar = (a: Peso, b: Peso, c: Peso, ca: string, cb: string, cc: string, d: number): void => {
    const adentro = MIRA[Math.min(2, d)]!, son = ([x, y, z]: Peso) => mira([a[0] * x + b[0] * y + c[0] * z, a[1] * x + b[1] * y + c[1] * z, a[2] * x + b[2] * y + c[2] * z]);
    if (ca === cb && cb === cc && adentro.every((w) => son(w) === ca)) return poner(ca, a, b, c);
    // Dos vértices de un color y uno de otro: alcanza con un corte derecho, si lo de adentro está de acuerdo.
    const solo = ca === cb ? (cb === cc ? -1 : 2) : cb === cc ? 0 : ca === cc ? 1 : -1;
    if (solo >= 0) {
      const v = [a, b, c], j = (solo + 1) % 3, l = (solo + 2) % 3, p = v[solo]!, q = v[j]!, r = v[l]!, cp = [ca, cb, cc][solo]!, cq = [ca, cb, cc][j]!, tx = borde(p, q, cp), ty = borde(p, r, cp), x = medio(p, q, tx), y = medio(p, r, ty), lejos = medio(q, r);
      // La línea del corte tiene que ser el borde de verdad, y no el atajo entre dos bordes que hacen esquina.
      const justo = (t: number) => { const m = medio(x, y, t); return mira(medio(m, p, 0.1)) === cp && mira(medio(m, lejos, 0.1)) === cq; };
      if (!d || (justo(0.5) && justo(0.2) && justo(0.8) && adentro.every((w) => { const s = w[j]! / tx + w[l]! / ty; return Math.abs(s - 1) < 0.05 || son(w) === (s < 1 ? cp : cq); }))) { poner(cp, p, x, y); poner(cq, x, q, r, x, r, y); return; }
    }
    if (!d) return poner(son([1 / 3, 1 / 3, 1 / 3]), a, b, c);
    const ab = medio(a, b), bc = medio(b, c), ac = medio(a, c), x = mira(ab), y = mira(bc), z = mira(ac);
    cortar(a, ab, ac, ca, x, z, d - 1); cortar(ab, b, bc, x, cb, y, d - 1); cortar(ac, bc, c, z, y, cc, d - 1); cortar(ab, bc, ac, x, y, z, d - 1);
  };
  for (let i = 0; i < total; i += 3) {
    o = i * 3;
    for (let k = 0; k < 3; k++) brillo[k] = 1 + (hash2(Math.round(P[o + k * 3]! * 400), Math.round(P[o + k * 3 + 2]! * 400), Math.round(P[o + k * 3 + 1]! * 400)) - 0.5) * 2 * variacion;
    cortar(A, B, C, mira(A), mira(B), mira(C), PARTE);
  }
  const hecho: Corte = { pos: new Float32Array(pos), nor: new Float32Array(nor), brillo: new Float32Array(luz), colores: usados.size };
  if (clave) cortes.set(clave, hecho);
  return pintar(hecho, tono, !!clave)!;
}
