import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, lamina, pieza, torno, tubo, unir, vuelta } from '../../render/piezas';

const ROJO: Color = '#9a3427', OSCURO: Color = '#5d1f1c', ORO: Color = '#d9a441', CUERNO: Color = '#ddcfae';
/** Una escama parada, con la punta para arriba y mirando a +z. */
const hoja = (x: number, y: number, z: number, k: number, color: Color) => pieza(lamina(0.3, 0.24, 0.05, 0.4, 5), color, [x, y, z], [k, k, k], [Math.PI / 2, 0, -Math.PI / 2]);

export const escama = (): THREE.BufferGeometry => unir(
  pieza(lamina(0.34, 0.27, 0.06, 0.4, 6), ROJO, [0, -0.16, 0], [1, 1, 1], [0, 0, Math.PI / 2]).rotateY(-Math.PI / 2),
  pieza(tubo([[0, -0.15, 0.02], [0, 0, 0.03], [0, 0.13, 0.04]], 0.012, 0.3, 6, 5), ORO, [0, 0, 0]),
);
/** Huevo con escamas en relieve, apoyado en y = 0. */
export const huevo = (): THREE.BufferGeometry => unir(
  pieza(torno([[0, 0], [0.13, 0.02], [0.22, 0.13], [0.245, 0.26], [0.2, 0.43], [0.11, 0.55], [0, 0.6]], 16), '#4a3f63', [0, 0, 0]),
  ...[0.12, 0.24, 0.36, 0.47].flatMap((y, f) => vuelta(f > 2 ? 5 : 8, (c, s, a) => { const r = [0.215, 0.243, 0.225, 0.165][f]!; return pieza(bola(0.05, 6), f % 2 ? '#d9a441' : '#7b63a8', [c * r, y, s * r], [1, 1.25, 0.4], [0, -a + Math.PI / 2, 0]); })),
);
export const huevoChico = (): THREE.BufferGeometry => huevo().translate(0, -0.3, 0).scale(0.55, 0.55, 0.55);
export const cuerno = (): THREE.BufferGeometry => unir(
  pieza(tubo([[-0.17, 0.1, 0], [-0.06, -0.04, 0], [0.08, -0.05, 0], [0.18, 0.08, 0]], 0.065, 0.25, 12, 9), CUERNO, [0, 0, 0]),
  pieza(new THREE.TorusGeometry(0.066, 0.012, 6, 16), ORO, [-0.17, 0.1, 0], [1, 1, 1], [Math.PI / 2, 0.65, 0]),
  pieza(bola(0.022, 7), ORO, [0.18, 0.08, 0]),
);
/** Escudo cubierto de escamas, con borde de oro. El frente mira hacia +z. */
export const escudo = (): THREE.BufferGeometry => unir(
  pieza(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 20), OSCURO, [0, 0, 0], [0.88, 1, 1.12], [Math.PI / 2, 0, 0]),
  ...[[-0.1, 0.1], [0.02, 0.1], [0.12, 0.1], [-0.06, 0], [0.06, 0], [-0.1, -0.1], [0.02, -0.1], [0.12, -0.1]].map(([x, y], i) => hoja(x!, y! + 0.07, 0.03 + (i % 3) * 0.004, 0.52, i % 2 ? ROJO : '#87291f')),
  pieza(new THREE.TorusGeometry(0.21, 0.018, 6, 22), ORO, [0, 0, 0.008], [0.88, 1.12, 1]),
  ...[-1, 1].map((k) => pieza(new THREE.ConeGeometry(0.022, 0.13, 6), CUERNO, [k * 0.13, 0.22, 0.01], [1, 1, 1], [0, 0, -k * 0.5])),
  pieza(bola(0.04, 9), ORO, [0, 0, 0.04]),
  pieza(tubo([[-0.09, 0.02, -0.01], [-0.05, 0.02, -0.06], [0.05, 0.02, -0.06], [0.09, 0.02, -0.01]], 0.013, 1, 10, 6), OSCURO, [0, 0, 0]),
);
