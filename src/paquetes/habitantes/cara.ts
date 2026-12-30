import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { corteEn, en, esfera, miembro, paño, par, piel, torso, type Corte } from '../../render/animales';
import { unir } from '../../render/piezas';
import type { Personaje } from './personajes';

type G = THREE.BufferGeometry;
type Punto = [x: number, y: number, z: number, r: number];

/** Lo que hace distinta a una cara esculpida. Los largos van en metros; lo demás, 1 es lo común. */
export interface Rasgos {
  /** Ancho de la mandíbula y cuánto sale el mentón. */
  mandibula: number;
  /** Alto de la cara, de la nariz al mentón. */
  alto: number;
  menton: number;
  pomulos: number;
  /** Cachetes llenos, cuánto más separados están los ojos (en metros) y tamaño de las orejas. */
  mofletes?: number;
  separa?: number;
  orejas?: number;
  nariz: { largo: number; ancho: number; /** Altura de la punta. */ punta: number; /** Lomo en el puente. */ lomo: number };
  /** Radio del ojo, y cuánto abren los párpados de arriba y de abajo, en radianes. */
  ojo: number;
  abre: [arriba: number, abajo: number];
  /** Ancho de la boca, grosor de los labios y cuánto sonríe. */
  boca: number;
  labios: number;
  sonrisa: number;
  pestanas: number;
  /** Grosor de las cejas y cuánto baja la punta de afuera. */
  cejas: number;
  caida: number;
  cuello: number;
  /** Cuánto sube la piel hasta el párpado de abajo; si falta, 1. Con más, no se ven ojeras. */
  bolsa?: number;
  /** De 0 a 1: arrugas y ojeras. */
  edad: number;
}
export interface Rostro {
  /** Lo que se mueve con los gestos: la piel de la cara, la boca y las cejas. Lleva un morph por cada uno de `GESTOS`. */
  cara: G;
  /** Cuello y orejas. */
  fija: G;
  /** El derecho y el izquierdo, cada uno centrado en su lugar, y los brillos, que no giran con ellos. */
  ojos: [G, G];
  brillos: G;
  /** Párpados de arriba y de abajo. Giran en x alrededor de `eje`. */
  parpados: G;
  bajos: G;
  /** Centro de los ojos: a cuánto del medio, alto y fondo. */
  eje: [x: number, y: number, z: number];
  /** Cuánto gira el de arriba para cerrarse del todo. */
  cierra: number;
}
const QUIETO: [number, number, number] = [0, 0, 0];
/** Los movimientos sueltos con los que se arma cualquier expresión. */
export const GESTOS = ['sonrie', 'triste', 'abre', 'redonda', 'cejaAlta', 'ceno', 'pena'] as const;
export type Gesto = (typeof GESTOS)[number];

/** Cabeza de abajo hacia arriba, con el cuello en y = 0: [alto, adelante, medio ancho, medio fondo]. */
export const CABEZA: Corte[] = [[-0.012, 0.05, 0.02, 0.018], [0.008, 0.038, 0.044, 0.05], [0.045, 0.022, 0.059, 0.07], [0.09, 0.012, 0.07, 0.083], [0.14, 0.004, 0.076, 0.093], [0.19, -0.004, 0.074, 0.092], [0.232, -0.01, 0.05, 0.064], [0.252, -0.012, 0.004, 0.005]];
/** Mismo cráneo que `CABEZA` de la frente para arriba, así le quedan bien el pelo y los sombreros de siempre. */
export const CRANEO: Corte[] = [[-0.014, 0.046, 0.016, 0.02], [0.002, 0.036, 0.042, 0.05], [0.04, 0.022, 0.06, 0.068], [0.09, 0.011, 0.073, 0.083], [0.14, 0.004, 0.077, 0.093], [0.19, -0.004, 0.074, 0.092], [0.232, -0.01, 0.05, 0.064], [0.252, -0.012, 0.004, 0.005]];
const OJO: [x: number, y: number] = [0.0335, 0.115];
const VUELTA = Math.PI * 2;

const paso = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Loma suave: 1 en el centro y casi 0 a dos anchos. */
const loma = (x: number, y: number, cx: number, cy: number, ax: number, ay: number) => Math.exp(-(((x - cx) / ax) ** 2) - ((y - cy) / ay) ** 2);
/** Surco a lo largo de un segmento. */
const surco = (x: number, y: number, a: [number, number], b: [number, number], ancho: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.exp(-(((x - a[0] - dx * t) ** 2 + (y - a[1] - dy * t) ** 2) / ancho ** 2));
};
/** Puntos de `desde` a `hasta`, con la separación pedida en cada tramo. */
function reparto(desde: number, tramos: [hasta: number, cuantos: number][]): number[] {
  const l = [desde];
  for (const [hasta, n] of tramos) { const a = l.at(-1)!; for (let i = 1; i <= n; i++) l.push(a + ((hasta - a) * i) / n); }
  return l;
}
/** Más puntos donde hay detalle: boca, nariz y ojos. */
const LABIOS = 0.0405;
/** De qué lado de la boca está un punto: abajo o arriba de los labios, y 2 si es la parte de adentro. Los dientes son 3. */
type Lado = -2 | -1 | 1 | 2 | 3;
interface Malla { EN_LABIOS: number; RENGLONES: [y: number, lado: Lado][]; COLUMNAS: number[] }
function malla(filas: number[], mitad: number[]): Malla {
  const EN_LABIOS = filas.findIndex((y) => Math.abs(y - LABIOS) < 1e-9);
  // La fila de los labios va repetida: el borde de abajo, el interior y el borde de arriba. Cerrada, no se nota.
  return { EN_LABIOS, RENGLONES: [...filas.slice(0, EN_LABIOS + 1).map((y): [number, Lado] => [y, -1]), [LABIOS, -2], [LABIOS, 2], ...filas.slice(EN_LABIOS).map((y): [number, Lado] => [y, 1])], COLUMNAS: [...mitad.slice(1).reverse().map((a) => -a), ...mitad] };
}
/** La de los personajes con nombre, y la de la gente, que es mucha a la vez. */
const FINA = malla(reparto(-0.014, [[0.026, 11], [LABIOS, 12], [0.056, 12], [0.066, 5], [0.09, 17], [0.142, 20], [0.252, 12]]), reparto(0, [[0.42, 17], [0.95, 10], [Math.PI, 6]]));
const LIVIANA = malla(reparto(-0.014, [[0.026, 6], [LABIOS, 7], [0.056, 7], [0.066, 3], [0.09, 10], [0.142, 11], [0.252, 7]]), reparto(0, [[0.42, 11], [0.95, 6], [Math.PI, 5]]));

/** Pinta punto por punto mezclando colores, y deja la pieza lista para `unir`. */
function pintar(g: G, tono: (x: number, y: number, z: number, c: THREE.Color) => void): G {
  const s = g.index ? g.toNonIndexed() : g, p = s.getAttribute('position'), l = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { tono(p.getX(i), p.getY(i), p.getZ(i), c); c.toArray(l, i * 3); }
  s.setAttribute('color', new THREE.BufferAttribute(l, 3));
  s.deleteAttribute('uv');
  return s;
}

/** Las medidas de una cabeza en tabla: se consultan decenas de miles de veces por persona. */
const PASOS = 532;
export function enTabla(cortes: Corte[]): (y: number) => Corte {
  const abajo = cortes[0]![0], arriba = cortes.at(-1)![0], tabla = Array.from({ length: PASOS + 1 }, (_, i) => corteEn(cortes, abajo + ((arriba - abajo) * i) / PASOS));
  return (y) => {
    const u = Math.max(0, Math.min(PASOS, ((y - abajo) / (arriba - abajo)) * PASOS)), i = Math.min(PASOS - 1, Math.floor(u)), t = u - i, a = tabla[i]!, b = tabla[i + 1]!;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
  };
}
const craneo = enTabla(CRANEO);
const liso = enTabla(CABEZA);

/** Lo mismo que `computeVertexNormals`, sin pasar por los atributos: se hace ocho veces por cara. */
function perpendiculares(p: Float32Array, idx: ArrayLike<number>): Float32Array {
  const l = new Float32Array(p.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3, bx = p[b]!, by = p[b + 1]!, bz = p[b + 2]!;
    const ux = p[c]! - bx, uy = p[c + 1]! - by, uz = p[c + 2]! - bz, vx = p[a]! - bx, vy = p[a + 1]! - by, vz = p[a + 2]! - bz, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    l[a]! += x; l[a + 1]! += y; l[a + 2]! += z; l[b]! += x; l[b + 1]! += y; l[b + 2]! += z; l[c]! += x; l[c + 1]! += y; l[c + 2]! += z;
  }
  for (let i = 0; i < l.length; i += 3) { const d = Math.hypot(l[i]!, l[i + 1]!, l[i + 2]!) || 1; l[i]! /= d; l[i + 1]! /= d; l[i + 2]! /= d; }
  return l;
}

/** Por dónde pasa la piel de una cara. */
function superficie(r: Rasgos) {
  const { nariz: n } = r, ox = OJO[0] + (r.separa ?? 0), oy = OJO[1];
  /** Cuánto mide el cráneo a esa altura, con la mandíbula de cada uno. */
  const corte = (y: number): Corte => { const [a, z, an, fo] = craneo(y), k = 1 + (r.mandibula - 1) * (1 - paso(0.03, 0.1, y)); return [a, z, an * k, fo]; };
  /** La línea entre los labios, que sube en las comisuras. */
  const linea = (x: number) => LABIOS + r.sonrisa * 0.0055 * Math.min(1.3, Math.abs(x) / r.boca) ** 2;
  const lleno = (x: number) => Math.sqrt(Math.max(0, 1 - (x / r.boca) ** 2));
  const arriba = (x: number) => 0.0068 * r.labios * lleno(x) ** 0.8 * (1 - 0.22 * Math.exp(-((x / 0.0035) ** 2))), abajo = (x: number) => 0.0086 * r.labios * lleno(x);

  /** Lo que sale o se hunde la cara sobre el cráneo liso. */
  const relieve = (x0: number, y: number): number => {
    const x = Math.abs(x0), dy = y - linea(x), q = lleno(x), sube = (0.137 - y) / (0.137 - n.punta);
    let z = 0;
    // Cuencas, arco de las cejas, pómulos y sienes.
    z -= 0.0095 * loma(x, y, ox - 0.001, oy + 0.004, 0.021, y > oy + 0.004 ? 0.0165 : 0.0115);
    z += (0.0062 + 0.0016 * r.edad) * (r.bolsa ?? 1) * loma(x, y, ox + 0.005, oy - 0.0185, 0.022, (0.0115 - 0.0027 * r.edad) * (y < oy - 0.0185 && r.bolsa ? 1.35 * r.bolsa : 1));
    z += 0.0042 * loma(x, y, 0.03, 0.143, 0.027, 0.0095) - 0.003 * loma(x, y, 0, 0.134, 0.011, 0.01);
    z += 0.0048 * r.pomulos * loma(x, y, 0.043, 0.077, 0.022, 0.02);
    if (r.mofletes) z += 0.0052 * r.mofletes * loma(x, y, 0.044, 0.05, 0.02, 0.022);
    // Nariz: puente que crece hacia la punta, bola y aletas.
    const largo = sube <= 0 ? 0 : sube < 1 ? n.largo * (0.16 * paso(0, 0.3, sube) + 0.84 * sube ** 1.7) : n.largo * Math.sqrt(Math.max(0, 1 - ((n.punta - y) / 0.0125) ** 2));
    z += largo * Math.exp(-((Math.abs(x) / ((0.0072 + 0.0042 * Math.min(1, Math.max(0, sube)) ** 2) * n.ancho)) ** 2.2));
    z += n.lomo * loma(x, y, 0, 0.106, 0.008, 0.012);
    z += 0.005 * loma(x, y, 0, n.punta + 0.001, 0.0095 * n.ancho, 0.0085) + 0.0072 * loma(x, y, 0.0125 * n.ancho, n.punta - 0.002, 0.0062 * n.ancho, 0.0068);
    z -= 0.003 * loma(x, y, 0.0066 * n.ancho, n.punta - 0.0098, 0.0034, 0.0022);
    // Surco bajo la nariz, labios y mentón.
    z -= 0.0013 * loma(x, y, 0, 0.0565, 0.0035, 0.007);
    z += 0.0046 * loma(x, y, 0, 0.042, 0.03, 0.017);
    z += 0.0042 * r.labios * q * Math.exp(-(((dy - 0.0034) / 0.0036) ** 2)) + 0.0056 * r.labios * q * Math.exp(-(((dy + 0.0046) / 0.0042) ** 2)) - 0.0034 * q * Math.exp(-((dy / 0.0014) ** 2));
    z -= 0.0026 * loma(x, y, r.boca + 0.002, linea(r.boca), 0.0038, 0.0045);
    z += 0.0075 * r.menton * loma(x, y, 0, 0.008, 0.02, 0.0115) - 0.0032 * loma(x, y, 0, 0.0245, 0.016, 0.0048);
    if (r.edad) {
      z -= r.edad * 0.0021 * surco(x, y, [0.0195, 0.078], [0.034, 0.05], 0.0028);
      z -= r.edad * 0.0016 * surco(x, y, [0.02, 0.094], [0.041, 0.09], 0.0026);
      z -= r.edad * 0.0011 * (1 - paso(0.03, 0.05, x)) * (Math.exp(-(((y - 0.158) / 0.0024) ** 2)) + Math.exp(-(((y - 0.17) / 0.0024) ** 2)));
    }
    return z;
  };
  const enCara = (x: number, y: number) => { const [, z, an, fo] = corte(y); return z + fo * Math.sqrt(Math.max(0, 1 - (x / an) ** 2)) + relieve(x, y); };
  // De la nariz para abajo la cara se acorta o se alarga entera, con la boca.
  const alto = (y: number) => (y < 0.085 ? 0.085 + (y - 0.085) * r.alto : y);
  return { ox, oy, corte, linea, lleno, arriba, abajo, relieve, enCara, alto };
}
/** Corre barbas, bigotes y lo demás que se apoya en `CABEZA` hasta la piel de una esculpida. */
export function acomodar(g: G, r: Rasgos): G {
  const { corte, relieve, alto } = superficie(r), p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0.1 || z < 0) continue;
    const h = Math.max(0.004, y), [, z0, an0, fo0] = liso(h), a = Math.atan2(x / an0, (z - z0) / fo0), c = Math.cos(a), s = Math.sin(a), k = paso(0, 0.3, c) * (1 - paso(0.075, 0.1, y));
    if (k <= 0) continue;
    const [, z1, an1, fo1] = corte(h), x1 = s * an1;
    p.setXYZ(i, x + (x1 - s * an0) * k, y + (alto(h) - h) * k, z + (z1 + c * fo1 + Math.max(0, relieve(x1, h)) - z0 - c * fo0) * k);
  }
  return g;
}

/** Pecas en las mejillas y la nariz, un lunar o una cicatriz vieja. `z` es dónde está la piel. */
export function senas(p: Personaje, z: (x: number, y: number) => number): { g: G; tono: Color }[] {
  const tono = (k: string, t: number): Color => `#${new THREE.Color(p.piel).lerp(new THREE.Color(k), t).getHexString()}`, punto = (x: number, y: number, r: number, c: Color) => ({ g: en(esfera(r, 6), [x, y, z(x, y)], [1, 1, 0.35]), tono: c });
  if (p.marca === 'pecas') return Array.from({ length: 22 }, (_, i) => { const lado = i % 2 ? 1 : -1, x = lado * (0.013 + ((i * 0.618) % 1) * 0.036), y = 0.078 + ((i * 0.381) % 1) * 0.024; return punto(x, y, 0.0011 + (i % 3) * 0.0003, tono('#7a3a1c', 0.5)); });
  if (p.marca === 'lunar') return [punto(0.029, 0.054, 0.0024, tono('#1d0f0a', 0.75))];
  if (p.marca === 'cicatriz') return [{ g: miembro([[-0.044, 0.158, z(0.044, 0.158), 0.0008], [-0.038, 0.136, z(0.038, 0.136) + 0.0025, 0.0017], [-0.043, 0.098, z(0.043, 0.098) + 0.0008, 0.0018], [-0.04, 0.078, z(0.04, 0.078), 0.0007]], 6), tono: tono('#f6c9bd', 0.55) }];
  return [];
}

/** Una cara modelada en una sola superficie, con los ojos y los párpados aparte para que se muevan. */
export function esculpir(p: Personaje, r: Rasgos, fina = true): Rostro {
  const { EN_LABIOS, RENGLONES, COLUMNAS } = fina ? FINA : LIVIANA, l1 = (n: number) => (fina ? n : Math.ceil(n * 0.6));
  const tez = new THREE.Color(p.piel), hacia = (k: string, t: number) => tez.clone().lerp(new THREE.Color(k), t);
  const claridad = Math.max(...[1, 3, 5].map((i) => parseInt(p.piel.slice(i, i + 2), 16))) / 255, rubor = hacia('#d2503f', 0.34 * Math.min(1, 0.3 + claridad * 0.85)), labio = hacia('#a83a3c', 0.5), sombra = tez.clone().multiplyScalar(0.62), hondo = tez.clone().multiplyScalar(0.3), hex = (c: THREE.Color) => `#${c.getHexString()}`;
  const { nariz: n } = r, separa = r.separa ?? 0, { ox, oy, corte, linea, lleno, arriba, abajo, relieve, enCara, alto } = superficie(r);

  /** Los puntos que se mueven con los gestos, y de qué lado de la boca está cada uno. */
  const sueltas: G[] = [], ladoDe: Lado[] = [];
  const suma = (g: G, lado: (i: number) => Lado, tono: (x: number, y: number, z: number, c: THREE.Color, lado: Lado) => void): void => {
    const q = g.getAttribute('position'), l = new Float32Array(q.count * 3), c = new THREE.Color();
    for (let i = 0; i < q.count; i++) { const k = lado(i); ladoDe.push(k); tono(q.getX(i), q.getY(i), q.getZ(i), c, k); c.toArray(l, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(l, 3));
    g.deleteAttribute('uv');
    sueltas.push(g);
  };
  const FONDO_BOCA = new THREE.Color('#2a0c0d'), LENGUA = new THREE.Color('#8c3b3a');
  suma(paño(RENGLONES.length - 1, COLUMNAS.length - 1, (u, v) => {
    const [y0, lado] = RENGLONES[Math.round(u * (RENGLONES.length - 1))]!, a = COLUMNAS[Math.round(v * (COLUMNAS.length - 1))]!, adelante = Math.cos(a);
    // Las filas acompañan la curva de la boca, así los labios se abren justo por la línea.
    const x0 = Math.sin(a) * corte(y0)[2], y = y0 + (adelante > 0 ? (linea(x0) - LABIOS) * Math.exp(-(((y0 - LABIOS) / 0.011) ** 2)) * (1 - paso(1.05, 1.9, Math.abs(x0) / r.boca)) : 0);
    const [, z, an, fo] = corte(y), x = Math.sin(a) * an;
    return [x, y, z + adelante * fo + relieve(x, y) * paso(0.02, 0.4, adelante) - (Math.abs(lado) === 2 && adelante > 0 ? 0.005 * Math.min(1, lleno(x) * 2) : 0)];
  }), (i) => RENGLONES[Math.floor(i / COLUMNAS.length)]![1], (x0, y, z, c, lado) => {
    const x = Math.abs(x0);
    c.copy(tez);
    if (z < 0.02) return;
    c.lerp(rubor, 0.55 * loma(x, y, 0.045, 0.073, 0.021, 0.017) + 0.55 * loma(x, y, 0, n.punta, 0.013, 0.01));
    c.lerp(sombra, 0.34 * loma(x, y, ox, oy + 0.01, 0.021, 0.011) + 0.3 * loma(x, y, 0, 0.0245, 0.016, 0.004));
    c.lerp(sombra, r.edad * (0.3 * surco(x, y, [0.0195, 0.078], [0.034, 0.05], 0.0024) + 0.35 * surco(x, y, [0.02, 0.094], [0.041, 0.09], 0.0026)));
    c.lerp(hondo, 0.85 * loma(x, y, 0.0066 * n.ancho, n.punta - 0.0102, 0.0034, 0.0018));
    const dy = y - linea(x);
    if (x < r.boca) c.lerp(labio, dy > 0 ? 1 - paso(arriba(x) - 0.0008, arriba(x) + 0.0008, dy) : 1 - paso(abajo(x) - 0.001, abajo(x) + 0.001, -dy));
    // El borde donde se juntan los labios, y lo de adentro.
    if (x < r.boca * 1.04) { if (Math.abs(lado) === 2) c.copy(lado > 0 ? FONDO_BOCA : LENGUA); else if (Math.abs(dy) < 0.0003) c.lerp(hondo, 0.62); }
  });

  // Ojos: el blanco, y el iris hundido detrás de la córnea.
  const R = r.ojo, oz = enCara(ox, oy) + 0.0125 - R * 0.86, IRIS = 0.63, PUPILA = 0.27, iris = new THREE.Color(p.ojos);
  const claro = iris.clone().multiplyScalar(2.1).lerp(new THREE.Color('#ffffff'), 0.06), borde = iris.clone().multiplyScalar(0.28), blanco = new THREE.Color('#f3eee7'), tapado = new THREE.Color('#a08f8a').lerp(tez, 0.25), negro = new THREE.Color('#070506');
  const anillos = [0, PUPILA * 0.6, PUPILA, PUPILA + 0.012, 0.36, 0.48, IRIS - 0.012, IRIS, IRIS + 0.03, 0.85, 1.15, 1.6];
  const globo = (): G => pintar(paño(anillos.length - 1, l1(28), (u, v) => {
    const t = anillos[Math.round(u * (anillos.length - 1))]!, a = v * VUELTA, h = t < IRIS ? 1 - 0.1 * (1 - t / IRIS) : 1;
    return [Math.sin(t) * Math.sin(a) * R, Math.sin(t) * Math.cos(a) * R, Math.cos(t) * R * h];
  }), (x, y, _z, c) => {
    const dx = x / R, dy = y / R, t = Math.asin(Math.min(1, Math.hypot(dx, dy)));
    if (t <= PUPILA + 0.004) c.copy(negro);
    else if (t < IRIS + 0.004) {
      // Más claro abajo, donde junta la luz, y con rayitas.
      c.copy(iris).lerp(claro, Math.max(0, Math.min(1, 0.45 - (dy / IRIS) * 0.75)) * (0.82 + 0.18 * Math.sin(Math.atan2(dx, dy) * 18))).lerp(borde, paso(0.48, IRIS, t));
    } else c.copy(blanco).lerp(tapado, 0.12 + 0.3 * paso(0.55, 1, Math.abs(dx)));
    // La sombra del párpado de arriba.
    c.multiplyScalar(1 - 0.5 * paso(Math.sin(r.abre[0]) - 0.34, Math.sin(r.abre[0]), dy));
  });
  const brillo = (lado: number) => [[-0.2, 0.25, 0.115], [0.2, -0.24, 0.05]].map(([x, y, t]) => piel(en(esfera(R * t!, 8), [lado * ox + x! * R, oy + y! * R, oz + R * 0.915], [1, 1, 0.5]), '#ffffff', 0));

  // Párpados: gajos de esfera que terminan en punta en las comisuras.
  const gajo = (lado: number, de: number, a: number, k: number): G => paño(7, l1(18), (u, v) => {
    // La primera fila dobla hacia adentro y le da espesor al borde.
    const largo = 0.05 + v * (Math.PI - 0.1), g = u === 0 ? de : de + (a - de) * ((u - 1 / 7) / (6 / 7)) ** 1.5, q = R * (u === 0 ? 1.0 : k), s = Math.sin(largo);
    return [lado * ox + Math.cos(largo) * q, oy + Math.sin(g) * s * q, oz + Math.cos(g) * s * q];
  });
  const tapa = tez.clone().lerp(rubor, 0.3).lerp(sombra, 0.16), pintada = (g: G) => pintar(g, (_x, _y, _z, c) => { c.copy(tapa); });
  const pestana = new THREE.Color(p.pelo).lerp(new THREE.Color('#120b09'), r.edad ? 0.1 : 0.75);
  const pestanas = (lado: number): G => {
    const filo = (t: number, q: number): [number, number, number] => [lado * ox - lado * Math.cos(t) * q, oy + Math.sin(r.abre[0]) * Math.sin(t) * q, oz + Math.cos(r.abre[0]) * Math.sin(t) * q], q = R * 1.075, g = 0.0011 * r.pestanas;
    // t va del lagrimal a la sien, y ahí se escapa un poco hacia arriba.
    const fin = filo(2.72, q);
    return piel(miembro([...[0.42, 0.9, 1.57, 2.2].map((t, i) => [...filo(t, q), g * [0.45, 0.9, 1.15, 1.4][i]!] as Punto), [...fin, g * 1.35] as Punto, [fin[0] + lado * 0.0034 * r.pestanas, fin[1] + 0.0026 * r.pestanas, fin[2] + 0.0005, g * 0.3]], l1(6), l1(22)), hex(pestana), 0);
  };
  const lados = [-1, 1], [arribaAbre, bajo] = r.abre;
  const parpados = unir(...lados.flatMap((l) => [pintada(gajo(l, arribaAbre, 2.6, 1.075)), pestanas(l)])).translate(0, -oy, -oz);

  // Cejas: una forma que se afina hacia afuera y, con los años, mechones sueltos que se escapan.
  const enCeja = (t: number): [number, number] => [0.0125 + separa + t * 0.041, 0.142 + Math.sin(Math.PI * Math.min(1, t * 0.78 + 0.06)) * 0.0085 - t * t * r.caida];
  const cana = new THREE.Color(p.pelo), pelos = (lado: number, l: [x: number, y: number, r: number][], tramos: number): void => suma(miembro(l.map(([x, y, g]) => [lado * x, y, enCara(x, y) + 0.0004 + g * 0.25, g]), l1(8), l1(tramos)), () => 1, (x, y, _z, c) => { c.copy(cana).multiplyScalar(1 + 0.1 * Math.sin(x * 2600 + y * 900)); });
  for (const lado of lados) {
    pelos(lado, [0, 0.12, 0.35, 0.6, 0.82, 1].map((t, i) => [...enCeja(t), 0.0034 * r.cejas * [0.62, 0.98, 1, 0.82, 0.55, 0.16][i]!]), 16);
    for (let i = 0; i < Math.round(r.edad * 7); i++) { const [x, y] = enCeja(0.08 + i * 0.13), g = 0.0019 * r.cejas, sube = 0.0035 + ((i * 0.618) % 1) * 0.0035; pelos(lado, [[x, y, g], [x + 0.005, y + sube * 0.8, g * 0.85], [x + 0.0115, y + sube, g * 0.15]], 6); }
  }
  for (const { g, tono } of senas(p, (x, y) => enCara(x, y))) { const c0 = new THREE.Color(tono); suma(g, () => 1, (_x, _y, _z, c) => { c.copy(c0); }); }
  // Oreja con su borde enrollado, el hueco y el lóbulo.
  const oreja = unir(
    piel(en(esfera(0.02, 12), [0.0775, 0.106, -0.004], [0.32, 1.25, 0.8], [0.1, 0.35, 0]), hex(tez.clone().lerp(rubor, 0.25)), 0),
    piel(miembro([[0.0785, 0.112, 0.009, 0.0026], [0.0815, 0.126, 0.008, 0.0036], [0.0845, 0.134, -0.004, 0.0042], [0.086, 0.123, -0.0165, 0.004], [0.084, 0.106, -0.0165, 0.0036], [0.081, 0.09, -0.008, 0.0044], [0.079, 0.084, 0.001, 0.0046], [0.078, 0.092, 0.0065, 0.0026]], l1(8), l1(26)), hex(tez.clone().lerp(rubor, 0.45)), 0),
    piel(en(esfera(0.0095, 10), [0.0815, 0.106, -0.001], [0.35, 1.25, 0.8], [0.1, 0.35, 0]), hex(sombra), 0),
  );
  if (r.orejas) oreja.translate(-0.0775, -0.106, 0.004).scale(r.orejas, r.orejas, r.orejas).translate(0.0775, 0.106, -0.004);
  /** Cuánto corre cada punto un gesto hecho del todo. */
  const mueve = (gesto: Gesto, x0: number, y: number, z0: number, lado: Lado): [number, number, number] => {
    if (z0 < 0 || y > 0.19) return QUIETO;
    // Los dientes no siguen a los labios: sólo se angostan para no asomar por las comisuras.
    if (lado === 3) return gesto === 'redonda' ? [-x0 * 0.55, 0, -0.001] : gesto === 'triste' ? [-x0 * 0.2, 0, -0.001] : [0, 0, 0];
    const x = Math.abs(x0), s = Math.tanh(x0 / 0.006), cy = linea(r.boca), comisura = (a: number) => loma(x, y, r.boca, cy, a, a);
    if (gesto === 'sonrie') { const k = comisura(0.014), m = loma(x, y, 0.041, 0.076, 0.019, 0.015); return [s * 0.0052 * k, 0.006 * k + 0.0026 * m, 0.0034 * m - 0.0022 * k]; }
    if (gesto === 'triste') { const k = comisura(0.013), m = loma(x, y, 0, 0.017, 0.015, 0.01); return [-s * 0.001 * k, 0.0018 * m - 0.0088 * k, 0.0016 * m]; }
    if (gesto === 'redonda') return [-s * 0.0088 * comisura(0.0145), 0, 0.0048 * loma(x, y, 0, LABIOS, 0.018, 0.013)];
    if (gesto === 'abre') {
      const q = lleno(x) ** 0.9, hondura = Math.abs(lado) === 2 ? 0.016 * q : 0;
      if (lado > 0) return [0, 0.0026 * q * Math.exp(-Math.max(0, y - linea(x)) / 0.008), -hondura];
      // Baja la mandíbula entera; en las comisuras los labios siguen juntos.
      const lejos = paso(0, 0.014 + 0.022 * paso(0.8, 1.5, x / r.boca), linea(x) - y), k = (1 - lejos) * q + lejos * Math.exp(-((x / 0.048) ** 2)) * paso(0, 0.05, z0);
      return [0, -0.0165 * k, -hondura - 0.004 * k * lejos];
    }
    if (gesto === 'cejaAlta') return [0, 0.0068 * loma(x, y, 0.034, 0.147, 0.027, 0.0125), 0];
    if (gesto === 'ceno') { const k = loma(x, y, 0.014, 0.144, 0.0155, 0.012); return [-(x0 / 0.014) * 0.0034 * k, 0.0022 * loma(x, y, 0.05, 0.145, 0.013, 0.011) - 0.0064 * k, 0.0014 * k]; }
    const k = loma(x, y, 0.014, 0.144, 0.0145, 0.0125);
    return [-(x0 / 0.014) * 0.0012 * k, 0.0072 * k - 0.0034 * loma(x, y, 0.052, 0.142, 0.015, 0.012), 0];
  };
  const armarCara = (): G => {
    const g = unir(...sueltas), q = g.getAttribute('position') as THREE.BufferAttribute, suelta = q.clone(), n = q.count, normales = () => {
      const l = perpendiculares(q.array as Float32Array, g.index!.array), ancho = COLUMNAS.length, v = new THREE.Vector3();
      // Pasadas las comisuras, las filas repetidas son la misma piel: con luces distintas se vería un tajo en la mejilla.
      for (let c = 0; c < ancho; c++) {
        const filas = [0, 1, 2, 3].map((k) => (EN_LABIOS + k) * ancho + c), medio = filas[0]!;
        if (Math.abs(suelta.getX(medio)) < r.boca && suelta.getZ(medio) > 0) continue;
        v.set(0, 0, 0);
        for (const i of [filas[0]!, filas[3]!]) v.add(new THREE.Vector3().fromArray(l, i * 3));
        v.normalize();
        for (const i of filas) v.toArray(l, i * 3);
      }
      return l;
    };
    const poner = (gesto: Gesto | null) => { for (let i = 0; i < n; i++) { const x = suelta.getX(i), y = suelta.getY(i), z = suelta.getZ(i), [a, b, c] = gesto ? mueve(gesto, x, y, z, ladoDe[i]!) : QUIETO; q.setXYZ(i, x + a, alto(y + b), z + c); } };
    poner(null);
    const base = (q.array as Float32Array).slice(), quieta = normales(), puntos: THREE.BufferAttribute[] = [], luces: THREE.BufferAttribute[] = [];
    for (const gesto of GESTOS) {
      poner(gesto);
      const nueva = normales();
      puntos.push(new THREE.BufferAttribute((q.array as Float32Array).map((v, i) => v - base[i]!), 3));
      luces.push(new THREE.BufferAttribute(nueva.map((v, i) => v - quieta[i]!), 3));
    }
    g.setAttribute('position', new THREE.BufferAttribute(base, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(quieta, 3));
    g.morphAttributes.position = puntos;
    g.morphAttributes.normal = luces;
    g.morphTargetsRelative = true;
    for (const x of sueltas) x.dispose();
    return g;
  };
  suma(paño(3, 14, (u, v) => { const x = (v - 0.5) * 1.8 * r.boca, y = linea(x) + 0.002 - u * 0.0062; return [x, y, enCara(x, linea(x)) - 0.0035]; }), () => 3, (_x, _y, _z, c) => { c.set('#efe7da'); });
  return {
    cara: armarCara(),
    fija: unir(
      piel(torso([[-0.115, -0.012, 0.056, 0.056], [-0.085, -0.01, 0.052, 0.052], [-0.04, -0.005, 0.047, 0.047], [0.0, 0, 0.047, 0.05], [0.03, 0.0, 0.05, 0.054], [0.075, -0.012, 0.046, 0.058]].map(([y, z, a, b]) => [y, z, a! * r.cuello, b! * r.cuello] as Corte), 24, 12), (_x, y) => (y > -0.03 ? hex(tez.clone().lerp(sombra, 0.22)) : p.piel), 0),
      ...par(oreja),
    ),
    ojos: [globo(), globo()], brillos: unir(...lados.flatMap(brillo)), parpados,
    bajos: unir(...lados.map((l) => pintar(gajo(l, -bajo, -2.4, r.bolsa ? 1.025 : 1.04), (_x, _y, _z, c) => { c.copy(tez).lerp(rubor, 0.3).multiplyScalar(1.12); }))).translate(0, -oy, -oz),
    eje: [ox, oy, oz], cierra: arribaAbre + bajo - 0.03,
  };
}

/** Joven, curiosa, de cara ancha arriba y mentón chico. */
export const CARA_TILA: Rasgos = {
  mandibula: 0.92, alto: 0.84, menton: 0.7, pomulos: 1.15, nariz: { largo: 0.0165, ancho: 0.8, punta: 0.081, lomo: 0 }, ojo: 0.0225, abre: [0.5, 0.42],
  boca: 0.0215, labios: 1.1, sonrisa: 0.85, pestanas: 1.15, cejas: 0.85, caida: 0.004, cuello: 0.84, edad: 0,
};
/** Viejo y bueno: nariz grande, cejas tupidas y los párpados un poco caídos. */
export const CARA_ORMO: Rasgos = {
  mandibula: 1, alto: 1, menton: 0.7, pomulos: 1.25, nariz: { largo: 0.0215, ancho: 1.3, punta: 0.079, lomo: 0.0025 }, ojo: 0.0205, abre: [0.4, 0.38],
  boca: 0.0225, labios: 0.8, sonrisa: 0.7, pestanas: 0.5, cejas: 1.6, caida: 0.008, cuello: 1, edad: 1,
};
