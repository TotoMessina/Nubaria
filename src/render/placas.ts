import * as THREE from 'three';
import { corteEn, miembro, piel, type Corte, type Tono } from './animales';
import { estampa } from './estampa';
import { igualQue } from './materias';
import { unir, type Tres } from './piezas';

type G = THREE.BufferGeometry;
export type Punto = readonly [s: number, y: number];
/** Una superficie desplegada: `s` son metros hacia el costado (0 es el medio del frente), `y`, la altura, y `fuera`, cuánto se separa. */
export type Piso = (s: number, y: number, fuera: number) => Tres;

const { sin, cos, PI, max, min, hypot } = Math;
const PASOS = 160;
/** `corteEn`, calculado una sola vez para cada altura. */
export function tabla(cortes: Corte[]): (y: number) => Corte {
  const a = cortes[0]![0], b = cortes.at(-1)![0], l = Array.from({ length: PASOS + 1 }, (_, i) => corteEn(cortes, a + ((b - a) * i) / PASOS));
  return (y) => { const u = max(0, min(PASOS, ((y - a) / (b - a)) * PASOS)), i = min(PASOS - 1, Math.floor(u)), t = u - i, p = l[i]!, q = l[i + 1]!; return [y, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, p[3] + (q[3] - p[3]) * t]; };
}
/** Alrededor de un `torso`. `radio` dice cuántos metros hacen una vuelta; `relieve`, cuánto sobresale en ese ángulo y esa altura. */
export function enTorso(cortes: Corte[], radio: number, relieve: (a: number, y: number) => number = () => 0): Piso {
  const t = tabla(cortes);
  return (s, y, f) => { const a = s / radio, [, z, an, fo] = t(y), r = f + relieve(a, y); return [sin(a) * (an + r), y, z + cos(a) * (fo + r)]; };
}
/** Alrededor de un brazo o una pierna más o menos parados. En a = 90° mira hacia +x. */
export function enTubo(puntos: readonly (readonly [number, number, number, number])[], radio: number): Piso {
  const orden = [...puntos].sort((p, q) => p[1] - q[1]), t = tabla(orden.map(([x, y, z, r]): Corte => [y, z, x, r]));
  return (s, y, f) => { const a = s / radio, [, z, x, r] = t(y); return [x + sin(a) * (r + f), y, z + cos(a) * (r + f)]; };
}
/** Alrededor de una bola aplastada. */
export const enBola = ([x, y0, z]: Tres, [rx, ry, rz]: Tres): Piso => (s, y, f) => {
  const a = s / ((rx + rz) / 2), l = Math.asin(max(-0.995, min(0.995, (y - y0) / ry))), c = cos(l);
  return [x + sin(a) * c * (rx + f), y0 + sin(l) * (ry + f), z + cos(a) * c * (rz + f)];
};
/** Plano, mirando hacia +z. */
export const PLANO: Piso = (s, y, f) => [s, y, f];

const E = 0.0012;
function normal(p: Piso, s: number, y: number, f: number): Tres {
  return cruz(p(s - E, y, f), p(s + E, y, f), p(s, y - E, f), p(s, y + E, f));
}
/** Perpendicular a las dos direcciones, a→b y c→d. Sin listas de por medio: se llama miles de veces por prenda. */
function cruz(a: Tres, b: Tres, c: Tres, d: Tres): Tres {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - c[0], wy = d[1] - c[1], wz = d[2] - c[2];
  return unitario([uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]);
}
const unitario = (v: Tres): Tres => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const plana = (a: Tres, b: Tres, c: Tres): Tres => cruz(a, b, a, c);

/** Junta triángulos sueltos y los da vuelta si quedaron mirando para adentro. */
class Obra {
  private pos: number[] = [];
  private nor: number[] = [];
  tri(a: Tres, b: Tres, c: Tres, na: Tres, nb = na, nc = na): void {
    const n = plana(a, b, c), al = n[0] * (na[0] + nb[0] + nc[0]) + n[1] * (na[1] + nb[1] + nc[1]) + n[2] * (na[2] + nb[2] + nc[2]) >= 0;
    const q = al ? b : c, r = al ? c : b, nq = al ? nb : nc, nr = al ? nc : nb;
    this.pos.push(a[0], a[1], a[2], q[0], q[1], q[2], r[0], r[1], r[2]); this.nor.push(na[0], na[1], na[2], nq[0], nq[1], nq[2], nr[0], nr[1], nr[2]);
  }
  g(): G {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    return g;
  }
}
/** Un pedazo de esa superficie, liso y sin costura, entre dos alturas y dos costados. `fuera` puede cambiar de un lugar a otro. */
export function malla(piso: Piso, [y0, y1]: readonly [number, number], [s0, s1]: readonly [number, number], filas: number, columnas: number, fuera: number | ((s: number, y: number) => number) = 0): G {
  const o = new Obra(), f = typeof fuera === 'number' ? () => fuera : fuera, p: Piso = typeof fuera === 'number' ? (s, y) => piso(s, y, fuera) : (s, y) => piso(s, y, f(s, y)), v: { p: Tres; n: Tres }[] = [];
  for (let i = 0; i <= filas; i++) for (let k = 0; k <= columnas; k++) { const y = y0 + ((y1 - y0) * i) / filas, s = s0 + ((s1 - s0) * k) / columnas; v.push({ p: p(s, y, 0), n: normal(p, s, y, 0) }); }
  for (let i = 0; i < filas; i++) for (let k = 0; k < columnas; k++) { const a = i * (columnas + 1) + k, [q, r, t, u] = [v[a]!, v[a + 1]!, v[a + columnas + 1]!, v[a + columnas + 2]!]; o.tri(q.p, r.p, t.p, q.n, r.n, t.n); o.tri(r.p, u.p, t.p, r.n, u.n, t.n); }
  return o.g();
}
/** Lo mismo, ya pintado y con los bordes del dibujo nítidos. */
export const forro = (piso: Piso, y: readonly [number, number], s: readonly [number, number], filas: number, columnas: number, fuera: number | ((s: number, y: number) => number), tono: Tono, clave?: string, variacion = 0.03): G => estampa(malla(piso, y, s, filas, columnas, fuera), tono, variacion, clave);

/** El contorno, con puntos de más para que siga la curva de donde se apoya. */
function tupido(borde: readonly Punto[], paso: number): [number, number][] {
  return borde.flatMap(([s, y], i) => { const [a, b] = borde[(i + 1) % borde.length]!, n = max(1, Math.ceil(hypot(a - s, b - y) / paso)); return Array.from({ length: n }, (_, k): [number, number] => [s + ((a - s) * k) / n, y + ((b - y) * k) / n]); });
}
const area = (l: readonly Punto[]): number => l.reduce((t, [s, y], i) => { const [a, b] = l[(i + 1) % l.length]!; return t + s * b - a * y; }, 0) / 2;
/** El contorno metido hacia adentro. */
function adentro(l: readonly Punto[], cuanto: number): [number, number][] {
  return l.map(([s, y], i) => {
    const [a, b] = l[(i + l.length - 1) % l.length]!, [c, d] = l[(i + 1) % l.length]!, h1 = hypot(s - a, y - b) || 1, h2 = hypot(c - s, d - y) || 1, n1 = [-(y - b) / h1, (s - a) / h1] as const, n2 = [-(d - y) / h2, (c - s) / h2] as const;
    const m = [n1[0] + n2[0], n1[1] + n2[1]] as const, k = cuanto / max(0.55, (m[0] * m[0] + m[1] * m[1]) / 2);
    return [s + m[0] * k, y + m[1] * k];
  });
}
export interface Placa { tono: Tono; /** El color del borde biselado; si falta, el mismo más claro. */ filo?: string; /** Cuánto sobresale, cuánto mide el bisel y desde dónde arranca. */ alto?: number; bisel?: number; base?: number; paso?: number; variacion?: number }
const claro = (c: string, k: number): string => igualQue(c, `#${new THREE.Color(c).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#000000'), Math.abs(k)).getHexString()}`);
/** Una chapa que sigue esa superficie, con el contorno limpio y el borde biselado. */
export function placa(piso: Piso, borde: readonly Punto[], { tono, filo, alto = 0.01, bisel = 0.005, base = 0, paso = 0.024, variacion = 0.03 }: Placa): G {
  let l = tupido(borde, paso);
  if (area(l) < 0) l = l.reverse();
  const q = adentro(l, bisel), cara = new Obra(), canto = new Obra(), pared = new Obra(), arriba = base + alto, medio = base + alto * 0.35;
  const hechos = new Map<number, { p: Tres; n: Tres }>();
  // Cada punto lo comparten unos seis triángulos: se calcula una vez.
  const deCara = ([s, y]: Punto) => { const k = Math.round(s * 1e6) * 1e7 + Math.round(y * 1e6); let v = hechos.get(k); if (!v) hechos.set(k, (v = { p: piso(s, y, arriba), n: normal(piso, s, y, arriba) })); return v; };
  const punto = ([s, y]: Punto, f: number) => piso(s, y, f), partir = (a: Punto, b: Punto, c: Punto): void => {
    const d = [hypot(a[0] - b[0], a[1] - b[1]), hypot(b[0] - c[0], b[1] - c[1]), hypot(c[0] - a[0], c[1] - a[1])], m = max(...d);
    // Se parte siempre el lado más largo: así los vecinos lo cortan por el mismo punto.
    if (m > paso * 1.05) { const i = d.indexOf(m), v = [a, b, c], x = v[i]!, y = v[(i + 1) % 3]!, z = v[(i + 2) % 3]!, w: Punto = [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2]; partir(x, w, z); partir(w, y, z); return; }
    const u = deCara(a), v = deCara(b), w = deCara(c);
    cara.tri(u.p, v.p, w.p, u.n, v.n, w.n);
  };
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(q.map(([s, y]) => new THREE.Vector2(s, y)), []) as [number, number, number][]) partir(q[a]!, q[b]!, q[c]!);
  l.forEach((p, i) => {
    const j = (i + 1) % l.length, a = punto(p, medio), b = punto(l[j]!, medio), c = punto(q[j]!, arriba), d = punto(q[i]!, arriba), n = plana(a, b, c), e = punto(p, base - 0.006), f = punto(l[j]!, base - 0.006);
    canto.tri(a, b, c, n); canto.tri(a, c, d, n);
    const m = plana(e, f, b); pared.tri(e, f, b, m); pared.tri(e, b, a, m);
  });
  const uno = typeof tono === 'string' ? tono : tono(...punto(q[0]!, arriba), 0), borda = filo ?? claro(uno, 0.22);
  return unir(piel(cara.g(), tono, variacion), piel(canto.g(), borda, 0), piel(pared.g(), claro(filo ?? uno, -0.3), 0));
}
/** Un cordón que corre por esa superficie. `r` puede afinarse a lo largo. */
export function ribete(piso: Piso, puntos: readonly Punto[], r: number | ((t: number) => number), tono: string, fuera = 0.002, cerrado = false): G {
  const l = tupido(puntos, 0.02), sobra = cerrado ? 0 : max(1, Math.ceil(hypot(puntos[0]![0] - puntos.at(-1)![0], puntos[0]![1] - puntos.at(-1)![1]) / 0.02)) - 1;
  if (cerrado) l.push([...l[0]!]); else if (sobra) l.length -= sobra;
  return piel(miembro(l.map(([s, y], i): [number, number, number, number] => [...piso(s, y, fuera), typeof r === 'number' ? r : r(i / (l.length - 1))]), 6, l.length * 2), tono, 0);
}
/** El contorno entero a partir de su mitad derecha, de arriba hacia abajo. */
export const simetrica = (mitad: readonly Punto[]): Punto[] => [...mitad, ...[...mitad].reverse().filter(([s]) => Math.abs(s) > 1e-6).map(([s, y]): Punto => [-s, y])];
/** Redondea las esquinas de un contorno cerrado. */
export const curvo = (l: readonly Punto[], cada = 4): Punto[] => new THREE.CatmullRomCurve3(l.map(([s, y]) => new THREE.Vector3(s, y, 0)), true, 'centripetal').getPoints(l.length * cada).slice(0, -1).map((p): Punto => [p.x, p.y]);
/** Una lámina recortada y parada, para aletas y crestas: el contorno va en el plano (z, y). */
export function aleta(borde: readonly Punto[], grosor: number, tono: Tono, filo?: string): G {
  const cara = placa(PLANO, borde, { tono, ...(filo ? { filo } : {}), alto: grosor / 2, bisel: grosor * 0.8, paso: 0.04 }), otra = cara.clone().rotateY(PI);
  // La de atrás es la misma, reflejada para que calcen los contornos.
  const atras = placa(PLANO, borde.map(([s, y]): Punto => [-s, y]), { tono, ...(filo ? { filo } : {}), alto: grosor / 2, bisel: grosor * 0.8, paso: 0.04 }).rotateY(PI);
  otra.dispose();
  return unir(cara, atras).rotateY(-PI / 2);
}
/** Bloques trabados como los de una pared, con las esquinas corridas y un hueco entre uno y otro. Devuelve el contorno de cada uno. */
export function trabados(alturas: readonly number[], cuantos: number, ancho: number, hueco: number, corre = 0.3): Punto[][] {
  const w = ancho / cuantos, ruido = (i: number, k: number, e: number) => { const v = sin(i * 127.1 + ((k + cuantos * 4) % cuantos) * 311.7 + e * 74.7) * 43758.5453; return (v - Math.floor(v) - 0.5) * 2; };
  // Una junta entre la hilera i−1 y la i: `k` cuenta de a medio bloque.
  const junta = (i: number, k: number): Punto => { const h = min(alturas[i + 1] ?? Infinity, Infinity) - alturas[i]!, d = Number.isFinite(h) ? h : 0.05, borde = i === 0 || i === alturas.length - 1; return [(k / 2) * w - ancho / 2 + ruido(i, k % (cuantos * 2), 1) * w * corre * 0.5, alturas[i]! + (borde ? 0 : ruido(i, k % (cuantos * 2), 2) * d * corre * 0.5)]; };
  const l: Punto[][] = [];
  for (let i = 0; i < alturas.length - 1; i++) for (let k = 0; k < cuantos; k++) { const o = k * 2 + (i % 2), b = [junta(i, o), junta(i, o + 1), junta(i, o + 2), junta(i + 1, o + 2), junta(i + 1, o + 1), junta(i + 1, o)]; l.push(adentro(area(b) < 0 ? [...b].reverse() : b, hueco / 2)); }
  return l;
}
