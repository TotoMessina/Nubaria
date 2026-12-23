import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, pieza, tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';

const caja = (tam: Tres) => tallada(new THREE.BoxGeometry(...tam, 3, 2, 2), 0.008);
/** Media caña acostada: la tapa. */
const curva = (r: number, largo: number) => new THREE.CylinderGeometry(r, r, largo, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);

export function cofre(madera: Color, metal: Color, gema: Color, abierto = false): THREE.BufferGeometry {
  const giro: Tres = abierto ? [-1.75, 0, 0] : [0, 0, 0];
  // La tapa gira sobre la bisagra de atrás.
  const tapa = (g: THREE.BufferGeometry, pos: Tres, color: Color, tam?: Tres) => {
    const p = new THREE.Vector3(...pos).applyEuler(new THREE.Euler(...giro));
    return pieza(g, color, [p.x, p.y + 0.44, p.z - 0.27], tam, giro);
  };
  return unir(
    pieza(caja([0.8, 0.4, 0.54]), madera, [0, 0.24, 0]),
    ...[-0.3, 0.3].map((x) => pieza(caja([0.09, 0.42, 0.58]), metal, [x, 0.24, 0])),
    pieza(caja([0.84, 0.06, 0.58]), metal, [0, 0.05, 0]),
    ...(abierto ? [pieza(caja([0.68, 0.02, 0.42]), '#2b211c', [0, 0.446, 0])] : []),
    tapa(curva(0.27, 0.8), [0, 0, 0.27], madera),
    ...[-0.3, 0.3].map((x) => tapa(curva(0.29, 0.09), [x, 0, 0.27], metal)),
    tapa(caja([0.15, 0.17, 0.05]), [0, 0, 0.56], metal),
    tapa(new THREE.OctahedronGeometry(0.055), [0, 0, 0.59], gema),
  );
}

export const engranaje = () => unir(
  pieza(torno([[0.05, -0.03], [0.12, -0.03], [0.12, 0.03], [0.05, 0.03], [0.05, -0.03]], 16).rotateX(Math.PI / 2), '#c79a4b', [0, 0.05, 0]),
  ...vuelta(8, (c, s, a) => pieza(caja([0.055, 0.05, 0.055]), '#a87d38', [c * 0.135, 0.05 + s * 0.135, 0], [1, 1, 1], [0, 0, a])),
  pieza(bola(0.035), '#8fd6cb', [0, 0.05, 0]),
);
export const latido = () => unir(
  ...[-1, 1].map((k) => pieza(bola(0.085, 12), '#ff7d61', [k * 0.055, 0.1, 0], [1, 1, 0.8])),
  pieza(new THREE.ConeGeometry(0.128, 0.2, 14), '#ff7d61', [0, 0, 0], [1, 1, 0.62], [Math.PI, 0, 0]),
  pieza(bola(0.03), '#ffe3a6', [-0.05, 0.13, 0.065]),
);
