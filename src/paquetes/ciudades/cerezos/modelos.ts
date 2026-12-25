import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import { paño, piel } from '../../../render/animales';
import { bola, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { vidriar } from '../../../render/vidrio';

type G = THREE.BufferGeometry;
const LACA = '#a8382e', MADERA = '#6b4a45', CLARA = '#c9a37e', CAÑA = '#a9a45c', NUDO = '#7f7b3f', PIEDRA = '#8d9089', MUSGO = '#6f8054', PAPEL = '#f3e7d0', TINTA = '#2b2730', PETALO = '#f2a9c2', ORO = '#d9b25a';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.008), color, pos, [1, 1, 1], giro);
const vara = (p: Tres[], r: number, color: Color, punta = 1, tramos = p.length * 3, lados = 7) => pieza(tubo(p, r, punta, tramos, lados), color, [0, 0, 0]);
const aro = (r: number, g: number, color: Color, pos: Tres, giro: Tres = [Math.PI / 2, 0, 0]) => pieza(new THREE.TorusGeometry(r, g, 6, 24), color, pos, [1, 1, 1], giro);
/** Renglones pintados con pincel sobre algo que mira a +z. */
const letras = (x: number, y: number, z: number, alto: number, n: number, color: Color = TINTA) => Array.from({ length: n }, (_, i) => { const k = (i * 7 + Math.round(x * 50)) % 5; return pieza(new THREE.BoxGeometry(0.03 + (k % 3) * 0.014, 0.012, 0.004), color, [x + ((k % 2) - 0.5) * 0.012, y + alto / 2 - (i + 0.5) * (alto / n), z], [1, 1, 1], [0, 0, (k - 2) * 0.16]); });
/** Una flor de cinco pétalos, de frente a +z. */
const flor = (x: number, y: number, z: number, r: number, color: Color = PETALO) => [...vuelta(5, (c, s) => pieza(bola(r * 0.5, 8), color, [x + c * r * 0.62, y + s * r * 0.62, z], [1, 1, 0.22])), pieza(bola(r * 0.22, 7), ORO, [x, y, z + r * 0.12], [1, 1, 0.5])];

/** Costillas de un farol de papel, redondo y achatado. */
const costillas = (r: number, y0: number, y1: number, n: number) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return aro(r * (0.62 + 0.4 * Math.sin(t * Math.PI)), 0.006, MADERA, [0, y0 + (y1 - y0) * t, 0]); });
const papel = (r: number, y0: number, y1: number, fuerza: number) => vidriar(torno(Array.from({ length: 11 }, (_, i): [number, number] => { const t = i / 10; return [r * (0.6 + 0.4 * Math.sin(t * Math.PI)), y0 + (y1 - y0) * t]; }), 20), (_x, y) => { const t = (y - y0) / (y1 - y0); return t > 0.75 ? '#ffc98a' : t > 0.3 ? '#ffe0ac' : '#ffb877'; }, 0.93, fuerza);
export const farol = (): G => unir(
  vara([[0, 1, 0], [0, 0.74, 0]], 0.008, TINTA, 1, 3, 5), pieza(new THREE.CylinderGeometry(0.11, 0.14, 0.05, 14), LACA, [0, 0.73, 0]), pieza(new THREE.CylinderGeometry(0.14, 0.11, 0.05, 14), LACA, [0, 0.29, 0]), ...costillas(0.215, 0.31, 0.71, 5),
  vara([[0, 0.27, 0], [0, 0.17, 0]], 0.007, LACA, 1, 3, 5), piel(paño(5, 8, (u, v) => { const a = v * Math.PI * 2, r = 0.012 + u * 0.022; return [Math.cos(a) * r, 0.19 - u * 0.15, Math.sin(a) * r]; }), LACA, 0.12),
);
export const luzFarol = (): G => papel(0.21, 0.31, 0.71, 1.4);

/** El farol de la plaza: alto como una persona, sobre un pie de laca. */
export const grande = (): G => unir(
  ...[-1, 1].flatMap((k) => [caja([0.09, 0.2, 0.9], LACA, [k * 0.3, 0.1, 0]), caja([0.9, 0.09, 0.09], LACA, [0, 0.24, k * 0.3])]), pieza(new THREE.CylinderGeometry(0.34, 0.38, 0.09, 20), TINTA, [0, 0.33, 0]), ...costillas(0.46, 0.38, 1.6, 9),
  pieza(new THREE.CylinderGeometry(0.34, 0.31, 0.09, 20), TINTA, [0, 1.63, 0]), pieza(torno([[0, 1.95], [0.05, 1.86], [0.4, 1.74], [0.56, 1.75], [0.54, 1.7], [0, 1.68]], 6), LACA, [0, 0, 0]), pieza(bola(0.05), ORO, [0, 1.97, 0]),
  ...vuelta(4, (_c, _s, a) => { const g = unir(...letras(0, 0.98, 0.468, 0.7, 9)); g.rotateY(a); return g; }),
);
export const luzGrande = (): G => papel(0.45, 0.38, 1.6, 1.25);

/** Un farol de piedra, con musgo de tantos años. */
const cuerpoPiedra = (): G[] => [
  piel(torno([[0, 0], [0.3, 0], [0.32, 0.08], [0.2, 0.15], [0.115, 0.2], [0.1, 0.52], [0.18, 0.58], [0.27, 0.62], [0.27, 0.67], [0, 0.67]], 12), (_x, y) => (y < 0.09 ? MUSGO : PIEDRA), 0.12), ...[0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + i * Math.PI / 2; return caja([0.065, 0.24, 0.065], PIEDRA, [Math.cos(a) * 0.215, 0.79, Math.sin(a) * 0.215], [0, -a, 0]); }),
  piel(torno([[0, 1.18], [0.05, 1.14], [0.07, 1.08], [0.16, 1.03], [0.38, 0.93], [0.42, 0.95], [0.4, 0.89], [0, 0.9]], 6), (x, y) => (y > 0.95 && Math.sin(x * 19 + y * 31) > 0.35 ? MUSGO : PIEDRA), 0.12),
];
export const apagado = (): G => unir(...cuerpoPiedra(), pieza(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 9), '#d8d2c2', [0, 0.72, 0]));
export const piedra = (): G => unir(...cuerpoPiedra(), pieza(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 9), '#d8d2c2', [0, 0.72, 0]));
export const luzPiedra = (): G => vidriar(new THREE.CylinderGeometry(0.17, 0.17, 0.22, 12), (_x, y) => (y > 0 ? '#ffe2a8' : '#ffb35c'), 0.75, 1.5).translate(0, 0.785, 0);

/** Papel tenso en un bastidor de listones: es ventana y es pared. */
export const celosia = (): G => unir(
  ...[-0.47, 0.47].map((x) => caja([0.06, 1, 0.1], MADERA, [x, 0.5, 0])), ...[0.03, 0.97].map((y) => caja([0.9, 0.06, 0.1], MADERA, [0, y, 0])), ...[-0.23, 0, 0.23].map((x) => caja([0.022, 0.9, 0.06], MADERA, [x, 0.5, 0])), ...[0.27, 0.5, 0.73].map((y) => caja([0.9, 0.022, 0.06], MADERA, [0, y, 0])),
);
export const luzCelosia = (): G => vidriar(new THREE.BoxGeometry(0.9, 0.9, 0.02), '#f6dfb4', 0.94, 0.92).translate(0, 0.5, 0);

/** Tiras de papel con deseos escritos, que cuelgan de una viga. */
export const cintas = (): G => unir(vara([[-0.5, 0.95, 0], [0, 0.9, 0], [0.5, 0.95, 0]], 0.012, CLARA, 1, 8, 5), ...[-0.38, -0.19, 0, 0.19, 0.38].flatMap((x, i) => { const largo = 0.42 + (i * 3 % 4) * 0.08; return [piel(paño(9, 3, (u, v) => [x + (v - 0.5) * 0.1, 0.91 - u * largo, Math.sin(u * 4 + i) * 0.03 * u]), i % 2 ? PETALO : PAPEL, 0.06), ...letras(x, 0.88 - largo * 0.45, 0.02, largo * 0.6, 5)]; }));
export const estandarte = (): G => unir(
  piel(paño(18, 12, (u, v) => { const x = v - 0.5; return [x * 0.6, 0.94 - u * 1.55, -0.41 + Math.sin(u * 5 + v * 4) * 0.016 + u * 0.03]; }), (x, y) => (y > 0.86 || y < -0.55 ? '#5b3a5e' : Math.abs(x) > 0.27 ? ORO : PAPEL), 0.05),
  pieza(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), MADERA, [0, 0.97, -0.4], [1, 1, 1], [0, 0, Math.PI / 2]), ...[-0.4, 0.4].map((x) => pieza(bola(0.035), ORO, [x, 0.97, -0.4])), ...flor(0, 0.42, -0.375, 0.19), ...letras(0, -0.08, -0.36, 0.42, 6),
);

/** Un mueble con tablillas de madera: un nombre en cada una. */
export const nombres = (): G => unir(
  ...[-0.46, 0.46].map((x) => caja([0.06, 1, 0.34], MADERA, [x, 0.5, -0.32])), caja([0.96, 1, 0.04], '#573b37', [0, 0.5, -0.47]), ...[0.02, 0.5, 0.98].map((y) => caja([0.96, 0.04, 0.34], MADERA, [0, y, -0.32])),
  ...[0.06, 0.54].flatMap((y, f) => Array.from({ length: 7 }, (_, i) => { const x = -0.36 + i * 0.12, alto = 0.33 + ((i * 5 + f * 3) % 4) * 0.018; return [caja([0.09, alto, 0.022], (i + f) % 3 ? CLARA : '#dbbd9a', [x, y + alto / 2, -0.24 + ((i * 3) % 2) * 0.03], [-0.06, 0, 0]), ...letras(x, y + alto / 2, -0.215 + ((i * 3) % 2) * 0.03, alto * 0.75, 5)]; }).flat()),
);
/** Una piedra parada, grabada de un lado. */
export const lapida = (): G => unir(
  piel(tallada(new THREE.BoxGeometry(0.62, 1.25, 0.26, 6, 10, 4), 0.05).translate(0, 0.62, 0), (x, y, z) => (y < 0.16 || (y > 1.12 && Math.sin(x * 23) > -0.2) || Math.sin(x * 17 + y * 13 + z * 9) > 0.93 ? MUSGO : PIEDRA), 0.1),
  ...[-0.17, 0, 0.17].flatMap((x, i) => letras(x, 0.68, 0.142, 0.72 - i * 0.08, 8 - i, '#3b3f3c')), pieza(torno([[0, 0], [0.42, 0], [0.4, 0.07], [0, 0.09]], 9), PIEDRA, [0, 0, 0]), pieza(torno([[0, 0.02], [0.07, 0.03], [0.09, 0.09], [0.07, 0.085], [0, 0.05]], 12), LACA, [0.26, 0.05, 0.27]), ...flor(0.26, 0.15, 0.27, 0.06),
);
/** La mesa baja del libro: tintero, pincel y hojas dobladas en acordeón. */
export const libro = (): G => unir(
  caja([0.92, 0.06, 0.6], LACA, [0, 0.5, 0]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => caja([0.07, 0.48, 0.07], LACA, [x * 0.4, 0.24, z * 0.24]))), caja([0.84, 0.05, 0.05], LACA, [0, 0.12, 0]),
  piel(paño(6, 28, (u, v) => [(v - 0.5) * 0.62, 0.55 + Math.abs(((v * 4) % 1) - 0.5) * 0.05, (u - 0.5) * 0.36 + 0.04]), PAPEL, 0.03), ...[-0.22, -0.07, 0.08, 0.23].flatMap((x) => { const g = unir(...letras(x, 0, 0, 0.26, 6)); g.rotateX(-Math.PI / 2).translate(0, 0.585, 0.04); return [g]; }),
  caja([0.14, 0.04, 0.1], TINTA, [0.36, 0.55, -0.18]), vara([[0.2, 0.56, -0.24], [0.42, 0.64, -0.12]], 0.011, CLARA, 0.7, 5, 6), pieza(new THREE.ConeGeometry(0.014, 0.05, 7), TINTA, [0.19, 0.555, -0.245], [1, 1, 1], [0, 0, 1.4]),
);
/** El biombo pintado que tapa la salita. */
export const biombo = (): G => unir(
  caja([1, 1, 0.07], MADERA, [0, 0.5, 0]), ...[-1, 1].flatMap((k) => [caja([0.92, 0.94, 0.02], '#e9d4a4', [0, 0.5, k * 0.036]), vara([[-0.45, 0.05, k * 0.052], [-0.1, 0.4, k * 0.052], [0.12, 0.7, k * 0.052], [0.42, 0.95, k * 0.052]], 0.022, MADERA, 0.4, 14, 5), ...[[-0.2, 0.5], [0.05, 0.8], [0.25, 0.7], [0.36, 0.95], [-0.34, 0.42], [0.1, 0.58]].map(([x, y]) => pieza(unir(...flor(0, 0, 0, 0.09)), PETALO, [x!, y! * 0.94, k * 0.055]))]),
);
/** La tablilla que rasparon: de lejos no dice nada. */
export const borrada = (): G => unir(
  caja([0.66, 0.4, 0.4], MADERA, [0, 0.2, -0.1]), caja([0.74, 0.05, 0.48], LACA, [0, 0.42, -0.1]), caja([0.26, 0.62, 0.05], CLARA, [0, 0.77, -0.1], [-0.12, 0, 0]), ...Array.from({ length: 9 }, (_, i) => pieza(new THREE.BoxGeometry(0.17 - (i % 3) * 0.03, 0.009, 0.004), '#8f6c50', [(i % 2 - 0.5) * 0.03, 0.55 + i * 0.05, -0.05 - i * 0.006], [1, 1, 1], [0, 0, (i % 4 - 1.5) * 0.1])),
  ...[-0.24, 0.24].map((x) => pieza(torno([[0, 0.45], [0.05, 0.45], [0.06, 0.5], [0.02, 0.56], [0, 0.55]], 12), ORO, [x, 0, -0.02])), ...flor(-0.24, 0.6, -0.02, 0.06, PAPEL), ...flor(0.24, 0.6, -0.02, 0.06, PAPEL),
);
/** El poste de un timón: la tabla que desvía el agua se dibuja aparte, porque se mueve. */
export const timon = (): G => unir(caja([0.13, 1.15, 0.13], MADERA, [0.41, 0.4, 0.41]), aro(0.085, 0.018, LACA, [0.41, 0.8, 0.41]), pieza(bola(0.075, 10), LACA, [0.41, 1.0, 0.41]), vara([[0.41, 0.92, 0.41], [0.12, 0.96, 0.12]], 0.026, CLARA, 0.7, 5, 6));
export const tabla = (): G => unir(caja([0.84, 0.36, 0.06], CLARA, [0, 0, 0.4]), caja([0.88, 0.05, 0.09], LACA, [0, 0.2, 0.4]), ...[-0.25, 0.25].map((x) => caja([0.05, 0.34, 0.08], MADERA, [x, 0, 0.4])));
/** Un caño de caña que cruza el canal y deja caer un chorro. */
export const caño = (): G => unir(
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => vara([[x * 0.47, -0.05, z * 0.47], [x * 0.2, 1.5, z * 0.2]], 0.035, CAÑA, 0.85, 5, 7))), vara([[-0.5, 1.33, 0], [0.5, 1.33, 0]], 0.055, CAÑA, 1, 4, 9), vara([[0, 1.33, -0.5], [0, 1.33, 0.5]], 0.055, CAÑA, 1, 4, 9), ...[-0.3, 0.3].flatMap((k) => [aro(0.058, 0.01, NUDO, [k, 1.33, 0], [0, Math.PI / 2, 0]), aro(0.058, 0.01, NUDO, [0, 1.33, k], [0, 0, 0])]), aro(0.26, 0.016, '#8a6a4c', [0, 1.42, 0]),
);
export const chorro = (): G => vidriar(unirCrudo(vuelta(4, (c, s) => tubo([[c * 0.03, 1.28, s * 0.03], [c * 0.05, 0.6, s * 0.05], [c * 0.09, -0.1, s * 0.09]], 0.035, 1.5, 8, 6)).concat(torno([[0.05, 0], [0.16, 0.03], [0.3, -0.05]], 14))), (_x, y) => (y < 0.1 ? '#f2fbff' : '#bfe2ee'), 0.6);
const unirCrudo = (l: G[]): G => { const m = l.map((g) => { const s = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(s.attributes)) if (k !== 'position' && k !== 'normal') s.deleteAttribute(k); return s; }); return unir(...m); };
/** Donde se arman y se sueltan los faroles que van al agua. */
export const embarcadero = (): G => unir(caja([0.94, 0.07, 0.7], CLARA, [0, 0.52, 0]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => caja([0.07, 0.5, 0.07], MADERA, [x * 0.4, 0.25, z * 0.28]))), ...[[-0.27, 0.05], [0.05, -0.12], [0.3, 0.1]].flatMap(([x, z]) => [caja([0.22, 0.03, 0.22], MADERA, [x!, 0.57, z!]), caja([0.16, 0.2, 0.16], PAPEL, [x!, 0.68, z!])]), vara([[-0.42, 0.56, -0.28], [-0.1, 0.57, -0.29]], 0.012, LACA, 1, 3, 5));
/** El farol que navega: una balsita con cuatro papeles. La base queda a la altura del agua. */
export const balsa = (): G => unir(caja([0.44, 0.06, 0.44], CLARA, [0, 0.02, 0]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => caja([0.025, 0.36, 0.025], MADERA, [x * 0.15, 0.22, z * 0.15]))), ...[-1, 1].flatMap((k) => [caja([0.32, 0.025, 0.025], MADERA, [0, 0.39, k * 0.15]), caja([0.025, 0.025, 0.32], MADERA, [k * 0.15, 0.39, 0])]), ...flor(0.17, 0.06, 0.19, 0.05));
export const luzBalsa = (): G => vidriar(new THREE.BoxGeometry(0.285, 0.34, 0.285, 1, 4, 1), (_x, y) => (y < -0.05 ? '#ffb45e' : '#ffe3b0'), 0.92, 1.45).translate(0, 0.22, 0);
export const chico = (f: () => G, k: number, y: number) => (): G => f().translate(0, -y, 0).scale(k, k, k);
