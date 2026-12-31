import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { paño, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { bola, cristal, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const P = Math.PI;
const caja = (x: number, y: number, z: number): G => new THREE.BoxGeometry(x, y, z), palo = (r: number, h: number, l = 10, R = r): G => new THREE.CylinderGeometry(r, R, h, l), cono = (r: number, h: number, l = 10): G => new THREE.ConeGeometry(r, h, l);
const roca = (r: number, k = 0.12): G => tallada(new THREE.DodecahedronGeometry(r, 1), r * k);
const MADERA: Color = '#8a6240', OSCURA: Color = '#5d422d', CLARA: Color = '#b08a5c', PIEDRA: Color = '#9c9688', PIEDRA2: Color = '#847e72', HIERRO: Color = '#4b4d54', LATON: Color = '#c79a45', CREMA: Color = '#efe3c8', ROJO: Color = '#b8413a';
/** Lo que alumbra solo, aunque sea de noche. */
export const brillo = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.5, 1.5) });
export const comun = materialModelo({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }, 0.7), metal = materialModelo({ vertexColors: true, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }, 0.4);
const vidrio = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false });
/** Los que usan todos los modelos: no se sueltan con ninguno. */
export const DE_TODOS: ReadonlySet<THREE.Material> = new Set([brillo, comun, metal, vidrio]);
const hechas = new Map<string, G>();
/** Cada modelo se arma una sola vez. */
export const una = (k: string, f: () => G): G => { let g = hechas.get(k); if (!g) { g = f(); g.computeBoundingSphere(); hechas.set(k, g); } return g; };
export const malla = (k: string, f: () => G, m: THREE.Material = comun): THREE.Mesh => { const o = new THREE.Mesh(una(k, f), m); o.castShadow = o.receiveShadow = m !== brillo && m !== vidrio; return o; };
const mover = (l: G[], x: number, y: number, z: number, giro = 0): G[] => l.map((g) => g.rotateY(giro).translate(x, y, z));
/** Una tabla parada en `y`, con la veta de su propio color. */
const tabla = (x: number, y: number, z: number, pos: Tres, c: Color = MADERA, giro: Tres = [0, 0, 0]): G => pieza(caja(x, y, z), c, pos, [1, 1, 1], giro);
const bolsa = (x: number, z: number, c: Color = '#cbb28a'): G[] => [pieza(torno([[0, 0], [0.27, 0.02], [0.32, 0.2], [0.26, 0.42], [0.09, 0.5], [0.13, 0.58], [0, 0.56]], 14), c, [x, 0, z]), pieza(new THREE.TorusGeometry(0.1, 0.018, 5, 14), OSCURA, [x, 0.5, z], [1, 1, 1], [P / 2, 0, 0])];
const lena = (r = 0.55): G[] => [...vuelta(5, (c, s, a) => pieza(palo(0.07, r * 1.3, 7), '#6b4a30', [c * r * 0.45, 0.13, s * r * 0.45], [1, 1, 1], [0, -a, P / 2 - 0.35])), ...vuelta(9, (c, s, _a, i) => pieza(roca(0.11 + (i % 3) * 0.02), i % 2 ? PIEDRA : PIEDRA2, [c * r, 0.06, s * r]))];
export const fuego = (): THREE.Mesh => malla('fuego', () => unir(...vuelta(6, (c, s, a, i) => pieza(cono(0.13 - (i % 2) * 0.03, 0.5 + (i % 3) * 0.12, 5), i % 2 ? '#ffb43a' : '#ff7a2a', [c * 0.12, 0.3, s * 0.12], [1, 1, 1], [s * 0.18, a, -c * 0.18])), pieza(cono(0.1, 0.5, 5), '#ffe58a', [0, 0.3, 0])), brillo);

/* ---- La Corona: el molino ---- */
export const EJE: Tres = [-2.2, 4.05, -0.42], NORIA: Tres = [2.6, 0, 1.2];
export const molino = (): THREE.Mesh => malla('molino', () => {
  const T = -2.2, piedras: G[] = [];
  // Piedras salidas, para que la pared no sea un cono liso.
  for (let f = 0; f < 7; f++) for (let i = 0; i < 11; i++) if ((i * 7 + f * 5) % 4 === 0) { const a = ((i + (f % 2) / 2) / 11) * P * 2, h = 0.4 + f * 0.62, r = 1.92 - h * 0.115; piedras.push(pieza(caja(0.62, 0.34, 0.16), f % 2 ? '#d8cdb4' : '#bfb39a', [T + Math.cos(a) * r, h, T + Math.sin(a) * r], [1, 1, 1], [0, P / 2 - a, 0])); }
  return unir(
    pieza(torno([[2.05, -0.5], [2.05, 0.25], [1.95, 0.3], [1.42, 4.7], [1.52, 4.72], [1.52, 4.9], [0, 4.9]], 26), '#e6dcc4', [T, 0, T]), ...piedras,
    pieza(torno([[1.78, 0], [1.72, 0.08], [0.9, 1.1], [0.12, 1.95], [0, 2]], 18), ROJO, [T, 4.85, T]), ...[0.35, 0.8, 1.25].map((h) => pieza(new THREE.TorusGeometry(1.62 - h * 0.86, 0.035, 5, 24), '#8f2f2a', [T, 4.9 + h, T], [1, 1, 1], [P / 2, 0, 0])), pieza(bola(0.13), LATON, [T, 6.95, T]),
    // Puerta en arco, ventana, escalón y el eje que sale del techo.
    pieza(caja(1.02, 1.95, 0.2), OSCURA, [T, 0.98, T + 1.86]), pieza(palo(0.51, 0.2, 18), OSCURA, [T, 1.95, T + 1.86], [1, 1, 1], [P / 2, 0, 0]), ...[-0.3, 0, 0.3].map((x) => tabla(0.26, 1.95, 0.06, [T + x, 1, T + 1.98], MADERA)), pieza(bola(0.05, 8), LATON, [T + 0.3, 1.05, T + 2.03]), tabla(1.5, 0.16, 0.6, [T, 0.08, T + 2.2], PIEDRA),
    pieza(caja(0.62, 0.72, 0.14), CLARA, [T, 3.0, T + 1.62]), pieza(caja(0.46, 0.56, 0.16), '#5a7f93', [T, 3.0, T + 1.64]), tabla(0.05, 0.56, 0.2, [T, 3, T + 1.64], CLARA), tabla(0.8, 0.09, 0.26, [T, 2.6, T + 1.7], CLARA), ...[-0.25, 0, 0.25].map((x, i) => pieza(bola(0.1, 8), (i === 1 ? '#f0b93c' : '#d8503f'), [T + x, 2.73, T + 1.74])),
    pieza(palo(0.13, 1.1), OSCURA, [T, EJE[1], EJE[2] - 0.45], [1, 1, 1], [P / 2, 0, 0]),
    ...bolsa(-0.1, -1.4), ...bolsa(-0.35, -2.1, '#d8c39c'), ...bolsa(0.35, -1.9, '#bfa57a'), pieza(palo(0.62, 0.2, 22), PIEDRA, [-4.4, 0.62, -0.6], [1, 1, 1], [P / 2 - 0.25, 0, 0]), pieza(palo(0.12, 0.22, 10), OSCURA, [-4.4, 0.62, -0.58], [1, 1, 1], [P / 2 - 0.25, 0, 0]),
    // La base de la rueda y el surco de tanto dar vueltas.
    pieza(palo(0.42, 0.3, 16, 0.55), PIEDRA2, [NORIA[0], 0.12, NORIA[2]]), pieza(new THREE.RingGeometry(1.75, 2.5, 40), '#a98d5f', [NORIA[0], 0.018, NORIA[2]], [1, 1, 1], [-P / 2, 0, 0]),
  );
});
export const aspas = (): THREE.Mesh => malla('aspas', () => unir(pieza(palo(0.2, 0.34, 12), LATON, [0, 0, 0], [1, 1, 1], [P / 2, 0, 0]), pieza(bola(0.16), ROJO, [0, 0, 0.2]), ...[0, 1, 2, 3].flatMap((i) => [
  tabla(0.1, 3.1, 0.08, [0, 1.6, 0], OSCURA), ...[0.8, 1.35, 1.9, 2.45, 3].map((y) => tabla(0.72, 0.05, 0.05, [0.3, y, 0.02], MADERA)), tabla(0.05, 2.3, 0.05, [0.63, 1.9, 0.02], MADERA),
  piel(paño(10, 4, (u, v) => [0.06 + v * 0.55, 0.82 + u * 2.16, 0.05 + Math.sin(v * P) * 0.07]), (_x, y) => (y > 2.78 ? ROJO : CREMA), 0.05),
].map((g) => g.rotateZ((i * P) / 2 + 0.4)))));
export const noria = (): THREE.Mesh => malla('noria', () => unir(pieza(palo(0.15, 1.5, 12, 0.2), OSCURA, [0, 0.85, 0]), pieza(palo(0.3, 0.14, 14), LATON, [0, 1.12, 0]), pieza(bola(0.19), LATON, [0, 1.62, 0]), ...[0, 1, 2, 3].flatMap((i) => [pieza(palo(0.06, 1.95, 8), MADERA, [0.98, 1.12, 0], [1, 1, 1], [0, 0, P / 2]), pieza(palo(0.075, 0.42, 8), ROJO, [1.72, 1.12, 0], [1, 1, 1], [0, 0, P / 2])].map((g) => g.rotateY((i * P) / 2)))));

/* ---- Voltaje: la antena ---- */
const NEON: Color = '#5ff0ff', ROSA: Color = '#ff62cc';
export const torreAntena = (): THREE.Mesh => malla('torre-antena', () => unir(
  pieza(palo(0.75, 0.3, 8, 0.95), '#39414f', [0, 0.1, -1]), ...vuelta(3, (c, s) => pieza(tubo([[c * 0.8, 0.1, s * 0.8 - 1], [c * 0.34, 1.4, s * 0.34 - 1], [c * 0.16, 2.6, s * 0.16 - 1]], 0.05), '#77839a', [0, 0, 0])), ...[0.7, 1.4, 2.05].map((y) => pieza(new THREE.TorusGeometry(0.72 - y * 0.24, 0.028, 5, 3), '#77839a', [0, y, -1], [1, 1, 1], [P / 2, 0, P])), pieza(palo(0.14, 0.5), '#39414f', [0, 2.75, -1]),
  // La consola, con su manivela.
  pieza(caja(1.15, 0.85, 0.5), '#2d3444', [0, 0.45, 1.6]), pieza(caja(1.2, 0.08, 0.62), '#5b6678', [0, 0.9, 1.62], [1, 1, 1], [0.3, 0, 0]), ...[-0.4, 0.4].map((x) => pieza(caja(0.12, 0.2, 0.4), '#1f2430', [x, 0.05, 1.6])), ...[-0.38, -0.2, -0.02].map((x, i) => pieza(palo(0.05, 0.07, 10), (['#f0b93c', ROSA, '#8fd6cb'] as Color[])[i]!, [x, 0.98, 1.68], [1, 1, 1], [0.3, 0, 0])),
  pieza(tubo([[0, 0.12, -0.3], [0.5, 0.05, 0.3], [-0.2, 0.05, 0.9], [0, 0.25, 1.35]], 0.04, 1, 20), '#1f2430', [0, 0, 0]), pieza(tubo([[-0.7, 0.08, -1], [-1.8, 0.05, -0.6], [-2.4, 0.05, 0.5]], 0.035, 1, 16), '#a8443a', [0, 0, 0]),
  ...[[-2.5, 0.7, 0.62, 0], [2.3, -0.9, 0.55, 0.5], [2.35, -0.85, 0.4, 0.2]].map(([x, z, t, g], i) => pieza(caja(t!, t!, t!), i % 2 ? '#8a5c38' : '#4a5468', [x!, (i === 2 ? 0.55 : 0) + t! / 2, z!], [1, 1, 1], [0, g!, 0])),
), metal);
export const plato = (): THREE.Mesh => malla('plato', () => unir(pieza(torno([[0.02, 0], [0.5, 0.07], [0.95, 0.26], [1.32, 0.56], [1.36, 0.55], [0.98, 0.21], [0.5, 0.02], [0, -0.05]], 30), '#cfd6e0', [0, 0.35, 0.2], [1, 1, 1], [P / 2 - 0.5, 0, 0]), ...vuelta(3, (c, s) => pieza(tubo([[c * 1.0, 0.3, s * 1.0], [c * 0.3, 1, s * 0.3], [0, 1.15, 0]] as Tres[], 0.02), '#5b6678', [0, 0.35, 0.2], [1, 1, 1], [P / 2 - 0.5, 0, 0])), pieza(caja(0.24, 0.6, 0.24), '#39414f', [0, 0.1, -0.02]), pieza(new THREE.TorusGeometry(1.34, 0.03, 5, 40), '#e0803a', [0, 0.35, 0.2], [1, 1, 1], [-0.5, 0, 0]).translate(0, 0.27, 0.49)), metal);
export const foco = (): THREE.Mesh => malla('foco', () => unir(pieza(bola(0.11, 12), NEON, [0, 0.35 + 1.15 * Math.cos(P / 2 - 0.5), 0.2 + 1.15 * Math.sin(P / 2 - 0.5)])), new THREE.MeshBasicMaterial({ vertexColors: true }));
export const luzConsola = (): THREE.Mesh => malla('luz-consola', () => pieza(caja(0.42, 0.05, 0.24), NEON, [0.32, 0.965, 1.66], [1, 1, 1], [0.3, 0, 0]), new THREE.MeshBasicMaterial({ vertexColors: true }));
export const manivela = (): THREE.Mesh => malla('manivela', () => unir(pieza(palo(0.05, 0.16), LATON, [0, 0, 0], [1, 1, 1], [0, 0, P / 2]), tabla(0.05, 0.36, 0.06, [0.08, 0.16, 0], LATON), pieza(palo(0.045, 0.2), ROJO, [0.18, 0.32, 0], [1, 1, 1], [0, 0, P / 2])), metal);

/* ---- Cañón Rojo: el campamento ---- */
export const campamento = (): THREE.Mesh => malla('campamento', () => {
  const lona = (k: number): G => piel(paño(8, 10, (u, v) => [-3.2 + v * 2.6, 1.75 * (1 - u) + 0.02 - Math.sin(u * P) * 0.08, -2.2 + k * u * 1.15]), (x) => (Math.floor((x + 5) * 2.3) % 2 ? '#e2cfa4' : '#cf9a5e'), 0.06);
  return unir(lona(1), lona(-1), ...[-3.3, -0.5].map((x) => pieza(palo(0.05, 1.95, 7), OSCURA, [x, 0.95, -2.2])), pieza(palo(0.04, 3, 7), OSCURA, [-1.9, 1.78, -2.2], [1, 1, 1], [0, 0, P / 2]), pieza(caja(2.2, 0.1, 0.8), '#7a4a3a', [-1.95, 0.07, -2.2]), pieza(bola(0.22, 10), CREMA, [-2.8, 0.2, -2.2], [0.8, 0.5, 1.4]),
    ...lena(0.5), ...mover([...[-1, 1].map((s) => pieza(tubo([[s * 0.7, 0, 0], [s * 0.6, 1.05, 0]] as Tres[], 0.035), HIERRO, [0, 0, 0])), pieza(palo(0.03, 1.25, 7), HIERRO, [0, 1.05, 0], [1, 1, 1], [0, 0, P / 2]), pieza(torno([[0, 0], [0.16, 0.02], [0.22, 0.14], [0.19, 0.26], [0.17, 0.26], [0.17, 0.05], [0, 0.03]], 16), HIERRO, [0, 0.66, 0])], 0, 0, 0, 0.5),
    // La canaleta para lavar arena, con su balde.
    ...mover([tabla(2.3, 0.06, 0.5, [0, 0.62, 0], MADERA, [0, 0, 0.16]), ...[-1, 1].map((s) => tabla(2.3, 0.2, 0.05, [0, 0.72, s * 0.25], CLARA, [0, 0, 0.16])), ...[-0.7, -0.3, 0.1, 0.5].map((x) => tabla(0.04, 0.08, 0.46, [x, 0.67 + x * 0.16, 0], OSCURA)), ...[-0.95, 0.95].flatMap((x) => [-0.2, 0.2].map((z) => tabla(0.07, 0.62 + x * 0.16, 0.07, [x, 0.3 + x * 0.08, z], OSCURA)))], 2.7, 0, -1.2, 0.5),
    pieza(torno([[0.15, 0], [0.2, 0.3], [0.18, 0.3], [0.13, 0.03], [0, 0.03]], 14), '#8d949e', [1.3, 0, -1.9]), ...[[2.2, 1.9], [2.55, 2.2], [2, 2.35]].map(([x, z], i) => pieza(roca(0.24 - i * 0.04), '#b4552f', [x!, 0.1, z!])),
    // Una pala y un pico clavados.
    pieza(palo(0.03, 1.2, 7), CLARA, [-1, 0.62, 1.9], [1, 1, 1], [0.12, 0, 0.1]), pieza(caja(0.24, 0.32, 0.03), HIERRO, [-0.95, 0.12, 1.83], [1, 1, 1], [0.12, 0, 0.1]), pieza(palo(0.03, 1.1, 7), CLARA, [-1.5, 0.55, 2.0], [1, 1, 1], [0, 0, -0.2]), pieza(tubo([[-1.75, 0.95, 2], [-1.4, 1.12, 2], [-1.02, 1.06, 2]], 0.04, 0.4), HIERRO, [0, 0, 0]),
  );
});
export const varilla = (): THREE.Mesh => malla('varilla', () => unir(pieza(tubo([[0, 0, 0], [0, 0.35, 0], [0.16, 0.7, 0]], 0.022), MADERA, [0, 0, 0]), pieza(tubo([[0, 0.35, 0], [-0.16, 0.7, 0]], 0.02), MADERA, [0, 0, 0])));

/* ---- Selva Honda: el ídolo ---- */
const MUSGO: Color = '#5d7d3e', JADE: Color = '#7fe0a8';
export const CABEZAS: readonly [number, number][] = [[-2.7, 1.5], [0, 3], [2.7, 1.5]];
export const idolo = (): THREE.Mesh => malla('idolo', () => unir(
  pieza(tallada(caja(3, 0.5, 2.2), 0.05), PIEDRA2, [0, 0.12, -1.6]), pieza(tallada(caja(2.4, 0.4, 1.8), 0.05), PIEDRA, [0, 0.52, -1.6]),
  // La cara: frente, ojos hundidos, nariz ancha, boca con dientes, orejeras.
  pieza(tallada(caja(1.75, 2.1, 1.25), 0.05), PIEDRA, [0, 1.75, -1.6]), pieza(tallada(caja(2.05, 0.5, 1.4), 0.05), PIEDRA2, [0, 2.95, -1.6]), pieza(tallada(caja(1.4, 0.45, 1.1), 0.04), PIEDRA, [0, 3.4, -1.6]), pieza(tallada(cono(0.5, 0.6, 4), 0.03), PIEDRA2, [0, 3.9, -1.6], [1, 1, 1], [0, P / 4, 0]),
  pieza(caja(1.6, 0.2, 0.25), PIEDRA2, [0, 2.42, -0.92]), pieza(tallada(caja(0.36, 0.75, 0.34), 0.03), PIEDRA2, [0, 1.95, -0.86]), ...[-1, 1].flatMap((s) => [pieza(palo(0.26, 0.08, 14), '#3c3a34', [s * 0.45, 2.12, -0.95], [1, 1, 1], [P / 2, 0, 0]), pieza(tallada(palo(0.36, 0.3, 12), 0.02), PIEDRA2, [s * 1, 1.85, -1.55], [1, 1, 1], [0, 0, P / 2])]),
  pieza(caja(1.05, 0.34, 0.1), '#3c3a34', [0, 1.2, -0.95]), ...[-0.36, -0.12, 0.12, 0.36].map((x) => pieza(caja(0.17, 0.24, 0.12), CREMA, [x, 1.22, -0.91])),
  // Las raíces que lo abrazan.
  ...([[[-2.3, -0.1, 0.1], [-1.4, 0.55, -0.8], [-1.05, 1.9, -1.1], [-0.7, 3.2, -1.1], [0.2, 3.75, -1.5]], [[2.4, -0.1, -0.5], [1.5, 0.6, -0.9], [1.12, 2.1, -1.3], [0.9, 3, -1.9], [0.2, 3.7, -2]], [[1.4, -0.1, 0.6], [0.95, 0.4, -0.5], [1, 1.3, -0.85], [1.15, 2.5, -1.1]], [[-1.6, -0.1, -3], [-1.1, 1, -2.4], [-0.9, 2.6, -2.2], [0, 3.8, -1.8]]] as Tres[][]).map((l, i) => pieza(tubo(l, 0.17 - i * 0.02, 0.45, 26, 8), i % 2 ? '#6d5138' : '#7b5d40', [0, 0, 0])),
  ...[[-0.7, 3.25, -1], [0.8, 3.2, -1.2], [-1.2, 0.8, -0.8], [1.3, 0.42, -0.8], [0.3, 4, -1.6]].map(([x, y, z], i) => pieza(bola(0.3 - (i % 3) * 0.05, 9), MUSGO, [x!, y!, z!], [1.3, 0.35, 1])),
  ...CABEZAS.flatMap(([x, z]) => [pieza(tallada(palo(0.42, 0.55, 8, 0.52), 0.03), PIEDRA2, [x, 0.22, z]), pieza(palo(0.46, 0.08, 8), PIEDRA, [x, 0.53, z])]),
));
/** Mira hacia +z. */
export const cabezaPiedra = (): THREE.Mesh => malla('cabeza-piedra', () => unir(pieza(tallada(caja(0.62, 0.72, 0.6), 0.03), PIEDRA, [0, 0.36, 0]), pieza(tallada(caja(0.72, 0.18, 0.68), 0.02), PIEDRA2, [0, 0.78, 0]), pieza(caja(0.14, 0.26, 0.14), PIEDRA2, [0, 0.38, 0.34]), pieza(caja(0.34, 0.08, 0.06), '#3c3a34', [0, 0.16, 0.3]), ...[-1, 1].map((s) => pieza(bola(0.075, 8), JADE, [s * 0.17, 0.48, 0.3], [1, 1, 0.5])), pieza(bola(0.16, 8), MUSGO, [0.2, 0.86, -0.1], [1.3, 0.4, 1])));
export const ojosIdolo = (): THREE.Mesh => malla('ojos-idolo', () => unir(...[-1, 1].map((s) => pieza(bola(0.17, 12), JADE, [s * 0.45, 2.12, -0.9], [1, 1, 0.4]))), new THREE.MeshBasicMaterial({ vertexColors: true }));

/* ---- Noche Larga: el carruaje ---- */
export const FAROLES: readonly [number, number][] = [[-3.6, 2.8], [3.6, 2.8], [3.6, -2.8], [-3.6, -2.8]];
const NEGRO: Color = '#2b2636', VIOLETA: Color = '#5b3f7a';
export const carruaje = (): THREE.Mesh => malla('carruaje', () => {
  const rueda = (x: number, z: number, r: number): G[] => [pieza(new THREE.TorusGeometry(r, 0.055, 7, 28), NEGRO, [x, r, z]), pieza(new THREE.TorusGeometry(r - 0.07, 0.02, 5, 28), LATON, [x, r, z]), ...vuelta(4, (_c, _s, a) => pieza(caja(r * 1.9, 0.05, 0.05), OSCURA, [x, r, z], [1, 1, 1], [0, 0, a / 2])), pieza(palo(0.1, 0.16), LATON, [x, r, z], [1, 1, 1], [P / 2, 0, 0])];
  return unir(...[-0.68, 0.68].flatMap((z) => [...rueda(-0.95, z, 0.62), ...rueda(1.05, z, 0.48)]), pieza(palo(0.05, 1.4), HIERRO, [-0.95, 0.62, 0], [1, 1, 1], [P / 2, 0, 0]), pieza(palo(0.05, 1.4), HIERRO, [1.05, 0.48, 0], [1, 1, 1], [P / 2, 0, 0]), tabla(2.7, 0.12, 0.6, [0.1, 0.72, 0], OSCURA),
    // La cabina, panzona abajo.
    piel(paño(14, 40, (u, v) => { const a = v * P * 2, k = 0.62 + 0.38 * Math.sin(Math.min(1, u * 1.5) * P * 0.5), q = (n: number) => Math.sign(n) * Math.abs(n) ** 0.45; return [-0.35 + q(Math.cos(a)) * 0.92 * k, 0.8 + u * 1.45, q(Math.sin(a)) * 0.58 * k]; }), (_x, y) => (y < 1.42 ? VIOLETA : NEGRO), 0.05), pieza(torno([[1.05, 0], [1.08, 0.06], [0.8, 0.2], [0, 0.3]], 26), NEGRO, [-0.35, 2.22, 0], [1, 1, 0.68]), ...vuelta(4, (c, s) => pieza(cono(0.05, 0.22, 6), LATON, [-0.35 + Math.sign(c + s * 0.01) * 0.75, 2.42, Math.sign(s + c * 0.01) * 0.42])).slice(0, 4), pieza(new THREE.TorusGeometry(1.0, 0.025, 5, 40), LATON, [-0.35, 1.43, 0], [0.94, 0.62, 1], [P / 2, 0, 0]),
    ...[-1, 1].flatMap((s) => [pieza(caja(0.56, 1.12, 0.05), NEGRO, [-0.35, 1.38, s * 0.585]), pieza(caja(0.4, 0.42, 0.07), '#f0c46a', [-0.35, 1.68, s * 0.585]), pieza(bola(0.035, 7), LATON, [-0.15, 1.32, s * 0.63]), pieza(caja(0.5, 0.05, 0.28), HIERRO, [-0.35, 0.55, s * 0.72])]),
    // El pescante y la vara.
    tabla(0.55, 0.1, 0.95, [0.98, 1.18, 0], VIOLETA), tabla(0.1, 0.5, 0.95, [0.72, 1.42, 0], VIOLETA), tabla(0.5, 0.06, 0.95, [1.4, 0.82, 0], OSCURA, [0, 0, 0.35]), pieza(tubo([[1.4, 0.65, 0], [2.4, 0.62, 0], [3.1, 0.8, 0]], 0.045), OSCURA, [0, 0, 0]), tabla(0.08, 0.08, 1.1, [2.9, 0.76, 0], OSCURA), tabla(0.5, 0.4, 0.8, [-1.5, 1.0, 0], MADERA), ...[-0.25, 0.25].map((z) => tabla(0.52, 0.42, 0.06, [-1.5, 1.0, z], '#3a2a20')),
  );
});
export const posteFarol = (): THREE.Mesh => malla('poste-farol', () => unir(pieza(palo(0.13, 0.14, 8, 0.17), '#2b2733', [0, 0.07, 0]), pieza(palo(0.04, 1.5, 8), '#2b2733', [0, 0.8, 0]), pieza(palo(0.17, 0.05, 6), '#2b2733', [0, 1.55, 0]), ...vuelta(6, (c, s) => pieza(palo(0.014, 0.34, 5), '#2b2733', [c * 0.15, 1.74, s * 0.15])), pieza(cono(0.22, 0.2, 6), '#2b2733', [0, 2.0, 0]), pieza(new THREE.TorusGeometry(0.045, 0.014, 5, 12), '#2b2733', [0, 2.13, 0]), pieza(palo(0.045, 0.16, 8), CREMA, [0, 1.65, 0])));
export const llama = (): THREE.Mesh => malla('llama', () => unir(pieza(bola(0.05, 8), '#ffb43a', [0, 1.77, 0], [1, 1.5, 1]), pieza(cono(0.035, 0.12, 7), '#ffe58a', [0, 1.87, 0])), brillo);

/* ---- Escarcha: el refugio ---- */
export const refugio = (): THREE.Mesh => malla('refugio', () => {
  const TRONCO: Color = '#7a5a40', NIEVE: Color = '#f4f8fb', pared: G[] = [];
  for (let i = 0; i < 7; i++) { const y = 0.16 + i * 0.3; pared.push(pieza(palo(0.16, 4.3, 9), i % 2 ? TRONCO : '#6d4f38', [0, y, -3], [1, 1, 1], [0, 0, P / 2])); for (const s of [-1, 1]) pared.push(pieza(palo(0.16, 2.7, 9), i % 2 ? '#6d4f38' : TRONCO, [s * 2, y, -1.75], [1, 1, 1], [P / 2, 0, 0])); }
  const techo = (y: number, g: number, c: Color, x: number, z: number): G => pieza(caja(x, g, z), c, [0, y, -1.65], [1, 1, 1], [0.26, 0, 0]);
  return unir(...pared, techo(2.62, 0.12, OSCURA, 4.9, 3.5), techo(2.76, 0.18, NIEVE, 5, 3.55), ...[-2.1, -1.2, -0.3, 0.7, 1.7].map((x, i) => pieza(cono(0.05, 0.34 + (i % 3) * 0.12, 6), '#cfe8f5', [x, 2.02 - (i % 3) * 0.05, 0.02], [1, 1, 1], [P, 0, 0])), ...[-2.05, 2.05].map((x) => pieza(palo(0.12, 2.2, 9), OSCURA, [x, 1.1, -0.25])),
    // Banco con piel, estante, el fuego y sus piedras.
    tabla(3.2, 0.1, 0.6, [0, 0.5, -2.45], CLARA), ...[-1.3, 1.3].map((x) => tabla(0.12, 0.46, 0.5, [x, 0.23, -2.45], OSCURA)), pieza(bola(0.5, 12), '#d8cbb8', [-0.8, 0.56, -2.45], [1.3, 0.12, 0.6]), tabla(1.6, 0.07, 0.3, [0.9, 1.55, -2.75], CLARA), ...[0.3, 0.65, 1.0, 1.4].map((x, i) => pieza(torno([[0, 0], [0.09, 0], [0.11, 0.16], [0.08, 0.2], [0, 0.2]], 10), (['#a5573a', '#4f7f8f', '#c9a04a', '#7f8f5a'] as Color[])[i]!, [x, 1.58, -2.75])),
    ...mover(lena(0.52), 0, 0, 0.3), ...mover([...[-1, 1].map((s) => pieza(tubo([[s * 0.85, 0, 0], [s * 0.75, 1.35, 0]] as Tres[], 0.045), OSCURA, [0, 0, 0])), pieza(palo(0.035, 1.6, 7), HIERRO, [0, 1.33, 0], [1, 1, 1], [0, 0, P / 2]), pieza(palo(0.012, 0.4, 5), HIERRO, [0, 1.15, 0])], 0, 0, 0.3),
    ...[[2.9, 1.2], [-2.9, 0.9], [2.7, -3.2], [-2.8, -3.3]].map(([x, z], i) => pieza(bola(0.6 + (i % 2) * 0.2, 11), NIEVE, [x!, 0.02, z!], [1.2, 0.45, 1])),
  );
});
export const olla = (): THREE.Mesh => malla('olla', () => unir(pieza(torno([[0, 0], [0.24, 0.02], [0.34, 0.18], [0.31, 0.36], [0.34, 0.39], [0.29, 0.39], [0.27, 0.3], [0, 0.28]], 20), HIERRO, [0, 0.62, 0.3]), pieza(palo(0.28, 0.02, 18), '#d8923a', [0, 0.94, 0.3]), ...[[0.1, 0.05, '#e8622f'], [-0.12, -0.03, '#7fae4f'], [0.02, -0.13, '#f0d9a0'], [-0.05, 0.12, '#e8622f']].map(([x, z, c]) => pieza(bola(0.045, 7), c as Color, [x as number, 0.955, 0.3 + (z as number)]))));
export const troncos = (): THREE.Mesh => malla('troncos', () => unir(...[[0, 0.1, 0], [0.2, 0.1, 0.02], [0.1, 0.27, 0]].flatMap(([x, y, z]) => [pieza(palo(0.095, 0.7, 9), '#7a5a40', [x!, y!, z!], [1, 1, 1], [P / 2, 0, 0]), ...[-1, 1].map((s) => pieza(palo(0.075, 0.01, 9), '#d8b98a', [x!, y!, z! + s * 0.352], [1, 1, 1], [P / 2, 0, 0]))]), pieza(new THREE.TorusGeometry(0.21, 0.02, 5, 18), '#c9a05a', [0.1, 0.17, 0], [1, 0.8, 1])));

/* ---- Mar de los Palmares: la botella ---- */
export const orillaRestos = (): THREE.Mesh => malla('orilla-restos', () => unir(
  // Media proa que trajo el mar, y un remo.
  ...mover([...[0, 1, 2, 3].flatMap((k) => [-1, 1].map((s) => pieza(tubo([[-1.5, 0.12 + k * 0.2, s * (0.62 + k * 0.06)], [-0.4, 0.1 + k * 0.21, s * (0.66 + k * 0.06)], [0.7, 0.2 + k * 0.23, s * (0.36 + k * 0.04)], [1.35, 0.4 + k * 0.24, s * 0.03]] as Tres[], 0.075, 0.9, 14, 6), k % 2 ? '#8d6a49' : '#a9825a', [0, 0, 0]))), ...[-1.2, -0.4, 0.4].map((x) => pieza(tubo([[x, 0.75, -0.72], [x, 0.05, 0], [x, 0.7, 0.72]] as Tres[], 0.045, 1, 12), OSCURA, [0, 0, 0])), pieza(palo(0.08, 1.5, 8), OSCURA, [1.4, 0.95, 0], [1, 1, 1], [0, 0, -0.35])], -2.3, -0.1, -1.6, 0.6),
  pieza(palo(0.035, 2.1, 7), CLARA, [2.1, 0.12, -1.5], [1, 1, 1], [P / 2, 0, 0.7]), pieza(caja(0.24, 0.05, 0.6), CLARA, [1.3, 0.12, -2.16], [1, 1, 1], [0, 0.95, 0]), ...[[1.2, 1.6], [-1.4, 1.9], [2.6, 0.4], [-2.8, 0.6]].map(([x, z], i) => pieza(roca(0.16 + (i % 2) * 0.07), i % 2 ? '#d9ccb0' : '#b9ab90', [x!, 0.05, z!])),
  pieza(bola(0.6, 14), '#f0e2bc', [0, -0.08, 0], [1.2, 0.35, 1]),
));
export const botella = (): THREE.Group => { const g = new THREE.Group(); g.add(malla('mensaje', () => unir(pieza(palo(0.05, 0.34, 10), '#f4e6c4', [0, 0.24, 0]), pieza(new THREE.TorusGeometry(0.053, 0.01, 5, 14), ROJO, [0, 0.24, 0], [1, 1, 1], [P / 2, 0, 0]), pieza(palo(0.05, 0.12, 10, 0.045), '#b98a5a', [0, 0.71, 0]))), malla('botella', () => pieza(torno([[0, 0.02], [0.13, 0], [0.15, 0.04], [0.15, 0.36], [0.12, 0.46], [0.055, 0.54], [0.05, 0.66], [0.062, 0.67], [0.062, 0.7], [0.045, 0.7]], 20), '#8fe0c8', [0, 0, 0]), vidrio)); return g; };
export const cofre = (): THREE.Mesh => malla('cofre', () => unir(pieza(caja(0.9, 0.42, 0.56), MADERA, [0, 0.2, 0]), ...[-0.32, 0.32].map((x) => pieza(caja(0.08, 0.45, 0.6), LATON, [x, 0.2, 0])), ...[0, 1, 2, 3, 4].map((i) => pieza(caja(0.9, 0.04, 0.2), MADERA, [0, 0.42 + Math.sin((i / 4) * P) * 0.18 + 0.08, -0.34 - Math.cos((i / 4) * P) * 0.2], [1, 1, 1], [((i - 2) / 4) * -P * 0.8 - 0.4, 0, 0])), pieza(bola(0.36, 12), '#f0c24a', [0, 0.36, 0], [1.1, 0.35, 0.65]), ...vuelta(9, (c, s, a, i) => pieza(palo(0.06, 0.02, 10), '#ffd86a', [c * 0.27, 0.46 + (i % 2) * 0.03, s * 0.14], [1, 1, 1], [c * 0.6, a, s * 0.5])), pieza(caja(1.6, 0.04, 1.3), '#e0cf9f', [0, -0.01, 0])));

/** Dos palos cruzados: acá es. */
export const cruz = (): THREE.Mesh => malla('cruz', () => unir(...[-1, 1].map((s) => tabla(0.11, 0.05, 0.95, [0, 0.03 + s * 0.012, 0], s > 0 ? ROJO : CLARA, [0, (s * P) / 4, 0]))));

/* ---- Tinta: el dibujo sin terminar ---- */
const TINTA: Color = '#1b1a20', PAPEL: Color = '#f6f3ea';
export const hojaGrande = (): THREE.Mesh => malla('hoja-grande', () => unir(
  pieza(new THREE.PlaneGeometry(11, 9), '#d5d0c2', [0, 0.012, 0], [1, 1, 1], [-P / 2, 0, 0]), pieza(new THREE.PlaneGeometry(10.8, 8.8), PAPEL, [0, 0.02, 0], [1, 1, 1], [-P / 2, 0, 0]), ...[-1, 1].flatMap((s) => [pieza(caja(10.3, 0.02, 0.07), TINTA, [0, 0.026, s * 4.15]), pieza(caja(0.07, 0.02, 8.36), TINTA, [s * 5.15, 0.026, 0])]), ...[-4.3, 4.3].flatMap((x) => [-3.4, 3.4].map((z) => pieza(palo(0.09, 0.05, 14), ROJO, [x * 1.2, 0.05, z * 1.24]))),
  // El tintero volcado y un lápiz enorme clavado.
  ...mover([pieza(torno([[0, 0], [0.42, 0.02], [0.46, 0.4], [0.24, 0.58], [0.24, 0.7], [0.3, 0.72], [0.2, 0.72]], 20), '#3a4a5c', [0, 0, 0]), pieza(palo(0.2, 0.04, 14), TINTA, [0, 0.69, 0])], 4.7, 0.02, -3.3), ...mover([pieza(palo(0.17, 2.4, 6), '#e8b13a', [0, 1.45, 0]), pieza(cono(0.17, 0.4, 6), '#f0d2a0', [0, 0.1, 0], [1, 1, 1], [P, 0, 0]), pieza(palo(0.18, 0.2, 12), '#b9bec7', [0, 2.72, 0]), pieza(palo(0.17, 0.24, 12), '#e58a94', [0, 2.92, 0])].map((g) => g.rotateZ(0.22)), -4.6, 0, -3.2),
));
/** Lo que aparece al unir los puntos, en x y z de la hoja. */
export const DIBUJOS: readonly { nombre: string; dice: string; puntos: readonly [number, number][]; ojo: [number, number] }[] = [
  { nombre: 'un pez', dice: 'El pez se sacudió las gotas de tinta y salió nadando por el aire.', ojo: [-2.5, -0.5], puntos: [[-3.8, 0], [-2.2, -1.7], [0, -2.1], [1.7, -1.1], [3.6, -2.4], [3, 0], [3.6, 2.4], [1.7, 1.1], [0, 2.1], [-2.2, 1.7]] },
  { nombre: 'un pájaro', dice: 'El pájaro probó las alas, se acomodó una pluma y levantó vuelo.', ojo: [-2.7, -1.7], puntos: [[-4, -1.3], [-2.8, -2.6], [-1.3, -1.6], [1, -3], [1.4, -1], [3.9, -1.9], [3.1, 0.3], [1, 1.9], [-1, 2], [-2.3, 0.4]] },
  { nombre: 'un gato', dice: 'El gato se estiró, dio tres vueltas en el aire y se fue sin saludar, como corresponde.', ojo: [-0.9, -0.5], puntos: [[-2.4, -3], [-0.9, -1.9], [0.9, -1.9], [2.4, -3], [2.7, -0.2], [1.6, 1.6], [2.4, 3], [0, 2.3], [-2.4, 3], [-1.6, 1.6], [-2.7, -0.2]] },
];
export const punto = (): THREE.Mesh => malla('punto', () => pieza(palo(0.16, 0.03, 16), TINTA, [0, 0.035, 0]));
/** Un trazo de un punto a otro, apoyado en la hoja. */
export function trazo([a, b]: readonly [number, number], [c, d]: readonly [number, number]): THREE.Mesh { const l = Math.hypot(c - a, d - b), o = malla('trazo', () => pieza(caja(1, 0.03, 0.13), TINTA, [0, 0.036, 0])); o.scale.set(l, 1, 1); o.position.set((a + c) / 2, 0, (b + d) / 2); o.rotation.y = -Math.atan2(d - b, c - a); return o; }
/** El dibujo entero, parado: x a los costados y la z de la hoja, para abajo. */
export const figura = (i: number): THREE.Mesh => malla(`figura${i}`, () => { const q = DIBUJOS[i]!, l = [...q.puntos, q.puntos[0]!].map(([x, z]): Tres => [x * 0.45, -z * 0.45, 0]), forma = new THREE.Shape(q.puntos.map(([x, z]) => new THREE.Vector2(x * 0.45, -z * 0.45))); return unir(...l.slice(1).map((b, k) => pieza(tubo([l[k]!, b], 0.045, 1, 2, 6), TINTA, [0, 0, 0])), ...l.map((b) => pieza(bola(0.045, 7), TINTA, b)), pieza(new THREE.ShapeGeometry(forma), PAPEL, [0, 0, 0]), ...[-0.01, 0.01].map((z) => pieza(new THREE.CircleGeometry(0.1, 14), TINTA, [q.ojo[0] * 0.45, -q.ojo[1] * 0.45, z]))); });
/** El número de un punto, dibujado a mano. */
export function numero(n: number): THREE.Mesh | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); if (!x) return null;
  x.font = 'bold 46px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TINTA; x.fillText(String(n), 32, 34);
  const o = new THREE.Mesh(una('plano-numero', () => new THREE.PlaneGeometry(0.75, 0.75).rotateX(-P / 2)), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  o.renderOrder = 2;
  return o;
}

/* ---- Umbría: la ronda ---- */
const TONOS: readonly Color[] = ['#c9566a', '#d8863f', '#d8b84a', '#7fae5a', '#4f9f8f', '#4f7fb8', '#7a62b8', '#b25aa0'];
export const RONDA = 3.1;
export const hongo = (i: number): THREE.Mesh => malla(`hongo${i}`, () => unir(pieza(torno([[0.2, -0.1], [0.17, 0.12], [0.22, 0.24]], 14), '#e8dcc6', [0, 0, 0]), pieza(torno([[0, 0.42], [0.34, 0.39], [0.6, 0.29], [0.68, 0.2], [0.62, 0.17], [0.2, 0.22]], 26), TONOS[i]!, [0, 0, 0]), ...vuelta(7, (c, s, _a, k) => pieza(bola(0.07 + (k % 2) * 0.025, 9), '#f6ecd8', [c * 0.42, 0.36, s * 0.42], [1, 0.3, 1])), pieza(bola(0.1, 10), '#f6ecd8', [0.04, 0.41, 0], [1, 0.3, 1])));
export const aroHongo = (): THREE.Mesh => malla('aro-hongo', () => pieza(new THREE.TorusGeometry(0.76, 0.05, 6, 36), '#a7ffd8', [0, 0.12, 0], [1, 1, 1], [P / 2, 0, 0]), brillo);
export const centroRonda = (): THREE.Mesh => malla('centro-ronda', () => unir(
  pieza(torno([[0.42, -0.1], [0.3, 0.5], [0.24, 1.3], [0.32, 1.7]], 18), '#dccdb4', [0, 0, 0]), pieza(torno([[0, 2.6], [0.5, 2.5], [1.0, 2.15], [1.3, 1.72], [1.22, 1.62], [0.3, 1.78]], 30), '#6a5590', [0, 0, 0]), ...vuelta(9, (c, s, _a, i) => pieza(bola(0.12 + (i % 3) * 0.04, 9), '#cdbbe8', [c * (0.72 + (i % 2) * 0.22), 2.3 - (i % 2) * 0.2, s * (0.72 + (i % 2) * 0.22)], [1, 0.5, 1])), ...vuelta(7, (c, s) => pieza(tubo([[c * 0.9, 1.72, s * 0.9], [c * 0.92, 1.45, s * 0.92]], 0.012), '#cdbbe8', [0, 0, 0])),
  ...vuelta(12, (c, s, _a, i) => pieza(roca(0.13 + (i % 3) * 0.03), i % 2 ? '#7d7488' : '#94899f', [c * 4.5, 0.04, s * 4.5])), ...vuelta(6, (c, s, _a, i) => pieza(bola(0.16, 8), '#6f8a4e', [c * 0.62, 0.03, s * 0.62], [1.4, 0.4 + (i % 2) * 0.2, 1])),
));
export const gotas = (): THREE.Mesh => malla('gotas-ronda', () => unir(...vuelta(7, (c, s) => pieza(bola(0.055, 8), '#a7ffd8', [c * 0.92, 1.4, s * 0.92]))), brillo);

/* ---- Prisma: los cristales ---- */
export const CRISTALES: readonly { x: number; z: number; alto: number; color: Color }[] = [{ x: -2.9, z: 0.6, alto: 1.7, color: '#ff8ad0' }, { x: -1.6, z: -0.9, alto: 2.5, color: '#8ad8ff' }, { x: 0, z: -1.5, alto: 1.9, color: '#c9a0ff' }, { x: 1.6, z: -0.9, alto: 2.8, color: '#ffe08a' }, { x: 2.9, z: 0.6, alto: 1.5, color: '#8affc8' }];
export const lecho = (): THREE.Mesh => malla('lecho', () => unir(...CRISTALES.flatMap(({ x, z }, i) => [pieza(palo(0.6, 0.16, 8, 0.72), '#b89ab8', [x, 0.04, z]), ...vuelta(5, (c, s, a) => pieza(cristal(), i % 2 ? '#e8c4ee' : '#c4dcf4', [x + c * 0.58, 0, z + s * 0.58], [0.16, 0.34 + ((i + a) % 1) * 0.3, 0.16], [s * 0.35, a, -c * 0.35]))]), pieza(new THREE.TorusGeometry(3.7, 0.06, 5, 48, P * 0.92), '#b89ab8', [0, 0.03, 0.9], [1, 1, 1], [-P / 2, 0, P * 0.04])));
export const cristalGrande = (i: number): THREE.Mesh => { const q = CRISTALES[i]!, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.88, emissive: new THREE.Color(q.color), emissiveIntensity: 0.12, flatShading: true }); const o = malla(`cristal${i}`, () => unir(pieza(cristal(), q.color, [0, 0.05, 0], [0.62, q.alto, 0.62]), pieza(cristal(), q.color, [0.3, 0.05, 0.12], [0.3, q.alto * 0.5, 0.3], [0.1, 0.5, -0.25])), m); o.position.set(q.x, 0, q.z); return o; };

/* ---- Valle Cerezo: la casita de té ---- */
export const casita = (): THREE.Mesh => malla('casita', () => {
  const N: Color = '#4a3028', T: Color = '#5f6f78', paja: Color = '#d8c78a';
  // Techo de cuatro aguas con las puntas hacia arriba.
  const techo = (r: number, y: number, h: number, c: Color): G => piel(paño(10, 48, (u, v) => { const a = v * P * 2, k = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), q = 0.25 + (r - 0.25) * u, e = (1 / k - 1) / 0.414; return [(Math.cos(a) / k) * q, y + h * (1 - u) ** 1.7 + e * u ** 3 * 0.42, (Math.sin(a) / k) * q * 0.86]; }), (x, _y, z) => (Math.sin((Math.abs(x) > Math.abs(z) / 0.86 ? z : x) * 16) > 0.7 ? '#4c5a62' : c), 0.05);
  return unir(pieza(caja(4.4, 0.34, 3.7), PIEDRA, [0, -0.06, -0.9]), pieza(caja(4.1, 0.08, 3.4), paja, [0, 0.13, -0.9]), ...[-1.35, 0, 1.35].map((x) => tabla(0.05, 0.02, 3.4, [x, 0.18, -0.9], '#6a7a4a')), ...[-1.8, 1.8].flatMap((x) => [-2.35, 0.55].map((z) => tabla(0.17, 2.5, 0.17, [x, 1.4, z], N))), ...[-2.35, 0.55].map((z) => tabla(3.9, 0.16, 0.16, [0, 2.55, z], N)), ...[-1.8, 1.8].map((x) => tabla(0.16, 0.16, 3.1, [x, 2.55, -0.9], N)),
    techo(2.95, 2.6, 1.25, T), pieza(caja(1.0, 0.16, 0.2), '#3f4c54', [0, 3.9, -0.02]), ...[-1, 1].map((s) => pieza(bola(0.12, 9), LATON, [s * 0.5, 3.98, -0.02])),
    // Pared de papel, con una rama pintada.
    pieza(caja(3.5, 2.1, 0.05), '#f6efdf', [0, 1.25, -2.35]), ...[-1.15, -0.58, 0, 0.58, 1.15].map((x) => tabla(0.05, 2.1, 0.09, [x, 1.25, -2.35], N)), ...[0.75, 1.75].map((y) => tabla(3.5, 0.05, 0.09, [0, y, -2.35], N)), pieza(tubo([[-1.5, 1.1, -2.3], [-0.7, 1.55, -2.29], [0.3, 1.6, -2.29], [1.1, 2.05, -2.29]], 0.022, 0.5), '#5a4038', [0, 0, 0]), ...[[-0.8, 1.7], [-0.35, 1.45], [0.2, 1.75], [0.65, 1.62], [0.95, 2.1]].map(([x, y]) => pieza(bola(0.075, 8), '#f0a3b8', [x!, y!, -2.29], [1, 1, 0.3])),
    // La mesa baja, los almohadones y el brasero de la tetera.
    tabla(1.7, 0.08, 0.75, [0, 0.5, -0.3], '#7a3a2c'), ...[-0.75, 0.75].flatMap((x) => [-0.6, 0].map((z) => tabla(0.08, 0.34, 0.08, [x, 0.32, z], N))), ...[[-1.35, 0.1, '#b8324a'], [1.35, 0.1, '#4f7f8f'], [0, -1.25, '#c9a04a']].map(([x, z, c]) => pieza(palo(0.32, 0.1, 18, 0.34), c as Color, [x as number, 0.22, z as number])),
    ...[-2.6, 2.6].flatMap((x) => [pieza(palo(0.2, 0.1, 6), '#a5a69e', [x, 0.05, 1.5]), pieza(palo(0.07, 0.6, 8), '#a5a69e', [x, 0.38, 1.5]), pieza(palo(0.17, 0.26, 6), '#f4dfae', [x, 0.8, 1.5]), pieza(cono(0.34, 0.24, 6), '#8b8d86', [x, 1.05, 1.5])]), ...[[-0.6, 1.5], [0.1, 2.0], [-0.4, 2.7], [0.3, 3.3]].map(([x, z]) => pieza(tallada(palo(0.32, 0.08, 9), 0.02), '#9a9b93', [x!, 0.02, z!])),
  );
});
export const tetera = (): THREE.Mesh => malla('tetera', () => unir(pieza(torno([[0, 0], [0.13, 0.01], [0.17, 0.1], [0.12, 0.2], [0, 0.21]], 18), '#3f4c46', [0, 0, 0]), pieza(bola(0.028, 8), LATON, [0, 0.225, 0]), pieza(tubo([[0.14, 0.08, 0], [0.22, 0.14, 0], [0.26, 0.2, 0]], 0.026, 0.7), '#3f4c46', [0, 0, 0]), pieza(new THREE.TorusGeometry(0.12, 0.013, 6, 18, P), '#8a5a3a', [0, 0.17, 0])));
export const tacita = (): THREE.Mesh => malla('tacita', () => pieza(torno([[0, 0], [0.055, 0], [0.085, 0.06], [0.09, 0.14], [0.08, 0.14], [0.07, 0.05], [0, 0.03]], 18), '#dfeae6', [0, 0, 0]));
export const teServido = (): THREE.Mesh => malla('te', () => pieza(palo(0.074, 0.012, 16), '#a8963a', [0, 0, 0]));
export const chorro = (): THREE.Mesh => malla('chorro', () => pieza(palo(0.012, 0.34, 6), '#c9b85a', [0, 0, 0]));

/* ---- Tierra Brasa: la forja ---- */
export const YUNQUE: Tres = [0, 0, 0.9], FUELLE: Tres = [-2.4, 0, -0.4];
export const forja = (): THREE.Mesh => malla('forja', () => unir(
  // El horno, con la boca abierta hacia el yunque y la chimenea torcida.
  pieza(tallada(caja(2.5, 1.05, 1.5), 0.05), '#4a4244', [0, 0.45, -1.9]), pieza(tallada(caja(2.1, 0.9, 1.2), 0.05), '#574c4c', [0, 1.4, -2]), pieza(tallada(caja(0.95, 1.6, 0.85), 0.05), '#4a4244', [0.2, 2.6, -2.1]), pieza(tallada(caja(1.12, 0.18, 1), 0.02), '#6a5c58', [0.2, 3.45, -2.1]), pieza(caja(1.2, 0.62, 0.3), '#1d1717', [0, 1.28, -1.32]), pieza(caja(1.5, 0.14, 0.4), '#6a5c58', [0, 0.98, -1.15]), pieza(caja(1.5, 0.16, 0.3), '#6a5c58', [0, 1.68, -1.35]),
  // El yunque sobre su tronco.
  pieza(palo(0.36, 0.5, 14, 0.4), '#5d4632', [0, 0.22, 0.9]), pieza(new THREE.TorusGeometry(0.385, 0.025, 5, 22), HIERRO, [0, 0.36, 0.9], [1, 1, 1], [P / 2, 0, 0]), pieza(caja(0.4, 0.12, 0.28), HIERRO, [0, 0.52, 0.9]), pieza(caja(0.24, 0.16, 0.2), HIERRO, [0, 0.64, 0.9]), pieza(caja(0.72, 0.15, 0.3), '#5b5e67', [0, 0.78, 0.9]), pieza(cono(0.13, 0.42, 10), '#5b5e67', [0.55, 0.8, 0.9], [1, 1, 1], [0, 0, -P / 2]),
  // Balde de agua, herramientas colgadas y lingotes.
  pieza(torno([[0.24, 0], [0.3, 0.5], [0.27, 0.5], [0.22, 0.04], [0, 0.04]], 16), MADERA, [1.5, 0, 0.3]), ...[0.12, 0.4].map((y) => pieza(new THREE.TorusGeometry(0.26 + y * 0.1, 0.018, 5, 20), HIERRO, [1.5, y, 0.3], [1, 1, 1], [P / 2, 0, 0])), pieza(palo(0.26, 0.02, 14), '#4a7f98', [1.5, 0.42, 0.3]),
  ...[2.1, 3.3].map((x) => tabla(0.1, 1.7, 0.1, [x, 0.85, -1.4], OSCURA)), tabla(1.5, 0.1, 0.1, [2.7, 1.55, -1.4], OSCURA), ...[2.35, 2.7, 3.05].flatMap((x, i) => [pieza(palo(0.022, 0.6, 6), CLARA, [x, 1.2, -1.32]), i === 1 ? pieza(new THREE.TorusGeometry(0.1, 0.022, 5, 14, P * 1.6), HIERRO, [x, 0.85, -1.32]) : pieza(caja(0.2, 0.12, 0.11), HIERRO, [x, 0.88, -1.32])]), ...[0, 1, 2].map((i) => pieza(caja(0.4, 0.1, 0.18), i === 2 ? '#b8693f' : '#8d949e', [2.7 + (i % 2) * 0.12, 0.06 + i * 0.1, -0.9], [1, 1, 1], [0, i * 0.3, 0])),
  // La base del fuelle.
  tabla(1.1, 0.5, 0.14, [FUELLE[0], 0.25, FUELLE[2] - 0.35], OSCURA), tabla(1.1, 0.5, 0.14, [FUELLE[0], 0.25, FUELLE[2] + 0.35], OSCURA), pieza(palo(0.05, 0.9, 8), HIERRO, [-1.6, 0.7, -1.0], [1, 1, 1], [0, 0.75, P / 2 - 0.12]),
));
export const lava = (): THREE.Mesh => malla('lava', () => unir(pieza(caja(1.1, 0.12, 0.35), '#ff7a2a', [0, 1.06, -1.28]), ...[-0.35, 0, 0.35].map((x, i) => pieza(cono(0.13, 0.4 + (i % 2) * 0.12, 6), i % 2 ? '#ffd24a' : '#ff9a2a', [x, 1.3, -1.34])), pieza(tubo([[-1.2, 0.03, -2.4], [-2.4, 0.02, -2.7], [-3.4, 0.02, -2.2], [-4.4, 0.02, -2.6]], 0.13, 0.6, 20, 6), '#ff6a1a', [0, 0, 0], [1, 0.4, 1])), new THREE.MeshBasicMaterial({ vertexColors: true }));
export const fuelle = (): THREE.Mesh => malla('fuelle', () => unir(tabla(1.1, 0.07, 0.75, [0, 0.36, 0], MADERA), tabla(1.1, 0.07, 0.75, [0, 0, 0], MADERA), ...[0.09, 0.18, 0.27].map((y) => pieza(caja(1.0, 0.06, 0.66), '#7a3a2c', [0, y, 0])), pieza(palo(0.03, 0.7, 7), CLARA, [-0.75, 0.42, 0], [1, 1, 1], [0, 0, P / 2])));
/** El hierro sobre el yunque: blanco, para teñirlo con el calor. */
export const hierro = (): THREE.Mesh => malla('hierro', () => pieza(caja(0.62, 0.07, 0.1), '#ffffff', [0, 0.89, 0.9]), new THREE.MeshBasicMaterial({ vertexColors: true }));
