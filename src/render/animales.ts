import * as THREE from 'three';
import { hash2 } from '../motor/azar';
import { anotar, materiaDe, type Materia } from './materias';
import type { Tres } from './piezas';

/** Corte de un cuerpo: dónde está a lo largo (z), a qué altura, y su medio ancho y medio alto. */
export type Corte = [z: number, y: number, ancho: number, alto: number];

const suave = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function entre(filas: readonly number[][], t: number): number[] {
  const u = t * (filas.length - 1), i = Math.min(filas.length - 2, Math.floor(u)), f = (k: number) => filas[Math.max(0, Math.min(filas.length - 1, k))]!;
  return f(i).map((_, e) => suave(f(i - 1)[e]!, f(i)[e]!, f(i + 1)[e]!, f(i + 2)[e]!, u - i));
}

/** El corte que le toca a ese punto del largo, sobre la misma curva que dibuja `lomo`. */
export function corteEn(cortes: Corte[], z: number): Corte {
  let a = 0, b = 1;
  for (let k = 0; k < 18; k++) { const m = (a + b) / 2; if (entre(cortes, m)[0]! < z) a = m; else b = m; }
  return entre(cortes, (a + b) / 2) as Corte;
}

/** Cuerpo liso que pasa por los cortes, cerrado en las puntas. Los cortes van de atrás (−z) hacia adelante. */
export function lomo(cortes: Corte[], lados = 14, tramos = cortes.length * 3): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= tramos; i++) {
    const [z, y, an, al] = entre(cortes, i / tramos) as Corte;
    for (let l = 0; l < lados; l++) { const a = (l / lados) * Math.PI * 2; pos.push(Math.cos(a) * Math.max(0.0005, an), y + Math.sin(a) * Math.max(0.0005, al), z); }
  }
  const anillo = (i: number, l: number) => i * lados + (l % lados), atras = pos.length / 3, adelante = atras + 1;
  pos.push(0, cortes[0]![1], cortes[0]![0], 0, cortes.at(-1)![1], cortes.at(-1)![0]);
  for (let l = 0; l < lados; l++) {
    for (let i = 0; i < tramos; i++) { const a = anillo(i, l), b = anillo(i, l + 1), c = anillo(i + 1, l), d = anillo(i + 1, l + 1); idx.push(a, b, c, b, d, c); }
    idx.push(atras, anillo(0, l + 1), anillo(0, l), adelante, anillo(tramos, l), anillo(tramos, l + 1));
  }
  return malla(pos, idx);
}
/** Lo mismo pero parado: cada corte es [altura, hacia adelante, medio ancho, medio fondo], de abajo hacia arriba. */
export const torso = (cortes: Corte[], lados = 16, tramos = cortes.length * 3) =>
  lomo(cortes.map(([alto, z, an, fo]) => [alto, -z, an, fo]), lados, tramos).rotateX(-Math.PI / 2);

/** Pata, brazo, cuello o cola: un tubo con su propio grosor en cada punto y las puntas redondeadas. */
export function miembro(puntos: [x: number, y: number, z: number, r: number][], lados = 8, tramos = puntos.length * 3): THREE.BufferGeometry {
  const curva = new THREE.CatmullRomCurve3(puntos.map(([x, y, z]) => new THREE.Vector3(x, y, z))), g = new THREE.TubeGeometry(curva, tramos, 1, lados), p = g.getAttribute('position');
  for (let i = 0; i <= tramos; i++) {
    // El primer y el último anillo tapan las puntas. getPoint y no getPointAt: el grosor sigue a los puntos dados.
    const punta = i === 0 || i === tramos, u = Math.max(0, Math.min(1, (i - 1) / (tramos - 2))), antes = curva.getPointAt(i / tramos), c = curva.getPoint(u), r = punta ? 0.0005 : entre(puntos, u)[3]!;
    for (let l = 0; l <= lados; l++) { const n = i * (lados + 1) + l; p.setXYZ(n, c.x + (p.getX(n) - antes.x) * r, c.y + (p.getY(n) - antes.y) * r, c.z + (p.getZ(n) - antes.z) * r); }
  }
  g.computeVertexNormals();
  // El primer punto y el último de cada anillo son el mismo: si no comparten la luz, se ve una costura a lo largo.
  const luz = g.getAttribute('normal'), n = new THREE.Vector3();
  for (let i = 0; i <= tramos; i++) { const a = i * (lados + 1), b = a + lados; n.set(luz.getX(a) + luz.getX(b), luz.getY(a) + luz.getY(b), luz.getZ(a) + luz.getZ(b)).normalize(); luz.setXYZ(a, n.x, n.y, n.z); luz.setXYZ(b, n.x, n.y, n.z); }
  return g;
}

/** El centro, la dirección y el grosor de ese punto del largo (0 a 1), sobre la misma curva que dibuja `miembro`. */
export function puntoDe(puntos: [x: number, y: number, z: number, r: number][]): (u: number) => { c: THREE.Vector3; t: THREE.Vector3; r: number } {
  const curva = new THREE.CatmullRomCurve3(puntos.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return (u) => ({ c: curva.getPoint(u), t: curva.getTangent(u), r: entre(puntos, u)[3]! });
}

/** Superficie a partir de una grilla de puntos: alas, membranas, orejas y aletas. */
export function paño(filas: number, columnas: number, punto: (u: number, v: number) => Tres): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= filas; i++) for (let k = 0; k <= columnas; k++) {
    pos.push(...punto(i / filas, k / columnas));
    if (i < filas && k < columnas) { const a = i * (columnas + 1) + k; idx.push(a, a + 1, a + columnas + 1, a + 1, a + columnas + 2, a + columnas + 1); }
  }
  return malla(pos, idx);
}
function malla(pos: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export type Tono = string | ((x: number, y: number, z: number, arriba: number) => string);
const colores = new Map<string, THREE.Color>();
const color = (c: string) => { let x = colores.get(c); if (!x) colores.set(c, (x = new THREE.Color(c))); return x; };
/** Pinta punto por punto y deja la pieza lista para `unir`. `arriba` va de −1 (panza) a 1 (lomo). Los colores se usan tal cual. */
export function piel(g: THREE.BufferGeometry, tono: Tono, variacion = 0.1): THREE.BufferGeometry {
  const s = g.index ? g.toNonIndexed() : g, p = s.getAttribute('position'), n = s.getAttribute('normal'), c = new Float32Array(p.count * 3), de: (Materia | undefined)[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), cual = typeof tono === 'string' ? tono : tono(x, y, z, n.getY(i)), k = color(cual);
    de.push(materiaDe(cual));
    const v = 1 + (hash2(Math.round(x * 400), Math.round(z * 400), Math.round(y * 400)) - 0.5) * 2 * variacion;
    c.set([k.r * v, k.g * v, k.b * v], i * 3);
  }
  s.setAttribute('color', new THREE.BufferAttribute(c, 3));
  anotar(s, p.count, (i) => de[i]);
  s.deleteAttribute('uv');
  return s;
}
export const en = (g: THREE.BufferGeometry, pos: Tres, tam: Tres = [1, 1, 1], giro: Tres = [0, 0, 0]) =>
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...tam)));
export const esfera = (r: number, lados = 12) => new THREE.SphereGeometry(r, lados, Math.ceil(lados * 0.75));
/** Refleja una pieza de un lado al otro, sin darla vuelta del revés. */
export function espejo(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const s = (g.index ? g.toNonIndexed() : g.clone()).scale(-1, 1, 1);
  for (const a of Object.values(s.attributes) as THREE.BufferAttribute[]) for (let i = 0; i < a.count; i += 3) for (let e = 0; e < a.itemSize; e++) {
    const b = a.getComponent(i + 1, e);
    a.setComponent(i + 1, e, a.getComponent(i + 2, e));
    a.setComponent(i + 2, e, b);
  }
  return s;
}
/** La pieza y su reflejo. */
export const par = (g: THREE.BufferGeometry): THREE.BufferGeometry[] => { const s = g.index ? g.toNonIndexed() : g; return [s, espejo(s)]; };
