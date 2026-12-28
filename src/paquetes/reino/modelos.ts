import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, cordon, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import { blason } from './reglas';

type G = THREE.BufferGeometry;
const MADERA: Color = '#8a6440', OSCURA: Color = '#5f4329', ORO: Color = '#d9a441', CREMA: Color = '#efe6d0';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(tallada(new THREE.BoxGeometry(...tam), 0.003), color, pos, [1, 1, 1], giro);
const lisa = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), color, pos, [1, 1, 1], giro);
const palo = (r: number, h: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], lados = 8): G => pieza(new THREE.CylinderGeometry(r, r, h, lados), color, pos, [1, 1, 1], giro);

/** Trono de madera y oro, con almohadón. Mira hacia +z. */
export const trono = (): G => unir(
  caja([0.96, 0.12, 0.96], '#6f6a66', [0, 0.06, 0]), caja([0.74, 0.3, 0.62], OSCURA, [0, 0.27, -0.03]), caja([0.62, 0.1, 0.54], '#a8362f', [0, 0.46, 0]),
  caja([0.74, 1.0, 0.12], MADERA, [0, 0.88, -0.33]), caja([0.5, 0.72, 0.04], '#a8362f', [0, 0.9, -0.255]),
  ...[-1, 1].flatMap((k) => [caja([0.1, 0.3, 0.56], MADERA, [k * 0.37, 0.56, -0.03]), pieza(bola(0.065, 9), ORO, [k * 0.37, 0.74, 0.23]), caja([0.1, 1.2, 0.14], OSCURA, [k * 0.37, 0.8, -0.33]), pieza(torno([[0.05, 0], [0.06, 0.04], [0.02, 0.09], [0.035, 0.13], [0, 0.18]], 10), ORO, [k * 0.37, 1.4, -0.33])]),
  pieza(torno([[0.09, 0], [0.13, 0.1], [0.11, 0.1], [0.08, 0.02]], 14), ORO, [0, 1.38, -0.33]), ...vuelta(5, (c, s) => pieza(new THREE.ConeGeometry(0.026, 0.09, 5), ORO, [c * 0.115, 1.51, -0.33 + s * 0.115])),
);
export const tronoChico = (): G => trono().scale(0.36, 0.36, 0.36).translate(0, -0.27, 0);

/** Un paño partido en dos colores, con flecos. Cuelga desde y = 0 y mira hacia +z. */
const paño = (a: Color, b: Color, ancho: number, largo: number): G[] => [
  lisa([ancho / 2, largo, 0.02], a, [-ancho / 4, -largo / 2, 0]), lisa([ancho / 2, largo, 0.02], b, [ancho / 4, -largo / 2, 0]),
  lisa([ancho * 0.34, ancho * 0.34, 0.03], b, [-ancho * 0.12, -largo * 0.42, 0], [0, 0, Math.PI / 4]), lisa([ancho * 0.34, ancho * 0.34, 0.034], a, [ancho * 0.12, -largo * 0.42, 0], [0, 0, Math.PI / 4]),
  ...[-1.5, -0.5, 0.5, 1.5].map((k) => pieza(new THREE.ConeGeometry(ancho / 8, ancho * 0.24, 4), k < 0 ? a : b, [(k * ancho) / 4, -largo - ancho * 0.11, 0], [1, 1, 0.12], [Math.PI, 0, 0])),
];
/** Pendón parado sobre su mástil. */
export const pendon = (n = 0): G => { const { a, b } = blason(n); return unir(
  pieza(torno([[0, 0], [0.18, 0], [0.16, 0.05], [0.05, 0.1], [0, 0.1]], 12), '#6f6a66', [0, 0, 0]), palo(0.028, 1.9, OSCURA, [0, 0.98, 0]), palo(0.018, 0.74, OSCURA, [0, 1.84, 0.05], [0, 0, Math.PI / 2]), pieza(bola(0.05, 9), ORO, [0, 1.95, 0]),
  ...paño(a, b, 0.64, 1.05).map((g) => g.translate(0, 1.82, 0.06)),
); };
export const pendonChico = (): G => pendon().scale(0.3, 0.3, 0.3).translate(0, -0.3, 0);

/** Silbato de hueso con cordón. */
export const silbato = (): G => unir(palo(0.035, 0.22, CREMA, [0, 0, 0], [0, 0, Math.PI / 2 - 0.3], 10), pieza(new THREE.TorusGeometry(0.036, 0.008, 6, 14), ORO, [0.09, 0.028, 0], [1, 1, 1], [0, Math.PI / 2, 0.3]), pieza(tubo([[-0.1, -0.03, 0], [-0.15, 0.09, 0.03], [-0.02, 0.16, 0], [0.1, 0.12, -0.03], [0.11, 0.035, 0]], 0.008, 1, 16, 5), '#a8362f', [0, 0, 0]));

/** Blanco de paja con aros. Mira hacia +z y mide 1 de radio. */
export const diana = (): G => unir(
  pieza(new THREE.CylinderGeometry(1, 1, 0.2, 24), '#d8b774', [0, 0, -0.1], [1, 1, 1], [Math.PI / 2, 0, 0]),
  ...([[0.94, CREMA], [0.72, '#345a96'], [0.48, '#c8453a'], [0.22, ORO]] as const).map(([k, c], i) => pieza(new THREE.CylinderGeometry(k, k, 0.03, 24), c, [0, 0, 0.01 + i * 0.012], [1, 1, 1], [Math.PI / 2, 0, 0])),
);
/** El globo que sostiene un blanco o una punta de la pasarela. Mide 1 de radio, con la soga hacia abajo. */
export const globo = (a: Color, b: Color): G => unir(...vuelta(8, (_c, _s, ang, i) => pieza(new THREE.SphereGeometry(1, 4, 12, ang, Math.PI / 4), i % 2 ? a : b, [0, 0, 0], [1, 1.12, 1])), pieza(new THREE.ConeGeometry(0.2, 0.3, 8), a, [0, -1.18, 0], [1, 1, 1]), palo(0.03, 1.6, OSCURA, [0, -2, 0]));

/** Lanza de torneo: despuntada y a rayas. Apunta hacia −z desde la mano. */
export const lanzaDeTorneo = (n: number, rota = false): G => { const { a, b } = blason(n), k = rota ? 4 : 9; return unir(
  ...Array.from({ length: k }, (_, i) => palo(0.045 - i * 0.002, 0.36, i % 2 ? a : b, [0, 0, 0.5 - i * 0.35], [Math.PI / 2, 0, 0])),
  pieza(torno([[0.05, 0], [0.16, 0.13], [0.165, 0.15], [0.05, 0.03]], 16), ORO, [0, 0, -0.05], [1, 1, 1], [Math.PI / 2, 0, 0]),
  ...(rota ? vuelta(5, (c, s) => pieza(new THREE.ConeGeometry(0.02, 0.26, 4), '#d8b98a', [c * 0.025, s * 0.025, -0.85], [1, 1, 1], [-Math.PI / 2, 0, 0])) : [pieza(torno([[0, 0], [0.06, 0.01], [0.065, 0.06], [0.03, 0.08]], 10), '#8b949c', [0, 0, -2.62], [1, 1, 1], [-Math.PI / 2, 0, 0])]),
); };
/** Espada de madera para el combate, con la empuñadura en el origen y la punta hacia arriba. */
export const espadaDeMadera = (): G => unir(caja([0.07, 0.72, 0.03], '#c9a877', [0, 0.46, 0]), caja([0.24, 0.05, 0.06], OSCURA, [0, 0.1, 0]), palo(0.024, 0.2, MADERA, [0, 0, 0]), pieza(cordon(0.028, -0.07, 0.07, 6, 0.008), '#a8362f', [0, 0, 0]));
export const escudoDeTorneo = (n: number): G => { const { a, b } = blason(n); return unir(lisa([0.24, 0.52, 0.05], a, [-0.12, 0.04, 0]), lisa([0.24, 0.52, 0.05], b, [0.12, 0.04, 0]), pieza(new THREE.CylinderGeometry(0.277, 0.277, 0.05, 3), a, [0, -0.358, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(bola(0.07, 9), ORO, [0, 0.04, 0.03], [1, 1, 0.6])); };

/** La pasarela de las justas, a lo largo de z y con el piso en y = 0. */
export const LARGO = 48, ANCHO = 8;
export function pasarela(n: number): G {
  const { a, b } = blason(n), l: G[] = [], medio = LARGO / 2;
  for (let i = 0; i < LARGO; i++) l.push(lisa([ANCHO, 0.16, 0.94], i % 3 ? '#a98357' : '#9a764d', [0, -0.08, i - medio + 0.5]));
  for (const x of [-3, 0, 3]) l.push(lisa([0.3, 0.3, LARGO], OSCURA, [x, -0.3, 0]));
  // Aserrín en los dos carriles.
  for (const x of [-1, 1]) l.push(lisa([1.5, 0.02, LARGO - 2], '#d8b98a', [x * 1.15, 0.01, 0]));
  for (let i = 0; i < 18; i++) l.push(lisa([0.1, 0.62, 2], i % 2 ? a : b, [0, 0.62, (i - 8.5) * 2]));
  for (let i = 0; i <= 18; i++) l.push(palo(0.06, 1.05, OSCURA, [0, 0.52, (i - 9) * 2]));
  for (const x of [-1, 1]) for (let i = 0; i <= 12; i++) { const z = (i - 6) * 3.9; l.push(palo(0.05, 1, OSCURA, [x * 3.8, 0.5, z])); if (i < 12) l.push(lisa([0.06, 0.08, 3.9], MADERA, [x * 3.8, 0.95, z + 1.95]), pieza(new THREE.ConeGeometry(0.28, 0.42, 4), i % 2 ? a : b, [x * 3.8, 0.68, z + 1.95], [0.1, 1, 1], [Math.PI, 0, 0])); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) l.push(pendon(n).scale(1.7, 1.7, 1.7).rotateY(z > 0 ? Math.PI : 0).translate(x * 3.4, 0, z * (medio - 0.6)));
  return unir(...l);
}
