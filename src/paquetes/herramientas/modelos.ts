import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { cordon, mango, pieza, tallada, tubo, unir, type Tres } from '../../render/piezas';

const PALO = '#a98f70', CUERO = '#6b4a38', SOGA = '#d8b98a';

/** Pico: cabeza curva con dos puntas, atada al palo. */
export const pico = (cabeza: Color, palo: Color = PALO, filo: Color = cabeza): THREE.BufferGeometry => unir(
  ...mango(-0.24, 0.42, 0.034, palo, CUERO),
  ...[-1, 1].flatMap((k) => [
    pieza(tallada(tubo([[0, 0.4, 0], [k * 0.12, 0.395, 0], [k * 0.23, 0.35, 0], [k * 0.31, 0.27, 0]], 0.052, 0.12, 8, 6), 0.005), cabeza, [0, 0, 0]),
    pieza(tallada(tubo([[k * 0.25, 0.335, 0], [k * 0.29, 0.295, 0], [k * 0.325, 0.25, 0]], 0.03, 0.05, 4, 6), 0.003), filo, [0, 0, 0]),
  ]),
  pieza(tallada(new THREE.BoxGeometry(0.12, 0.12, 0.11, 2, 2, 2), 0.008), cabeza, [0, 0.4, 0]),
  pieza(cordon(0.05, 0.27, 0.33, 3, 0.011), SOGA, [0, 0, 0]),
);

/** Espada: hoja recta con nervio al medio, guarda, mango de cuero y pomo. */
export function espada(hoja: Color, guarda: Color = PALO, nervio: Color = hoja): THREE.BufferGeometry {
  const f = new THREE.Shape();
  f.moveTo(-0.058, 0); f.lineTo(0.058, 0); f.lineTo(0.048, 0.62); f.lineTo(0, 0.76); f.lineTo(-0.048, 0.62); f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.034, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, steps: 1 }).translate(0, 0.08, -0.017);
  return unir(
    ...mango(-0.2, 0.06, 0.03, PALO, CUERO),
    pieza(g, hoja, [0, 0, 0]),
    pieza(new THREE.BoxGeometry(0.022, 0.56, 0.062), nervio, [0, 0.37, 0]),
    pieza(tallada(new THREE.BoxGeometry(0.29, 0.055, 0.085, 3, 1, 1), 0.005), guarda, [0, 0.07, 0]),
    pieza(tallada(new THREE.BoxGeometry(0.085, 0.07, 0.085), 0.006), guarda, [0, -0.22, 0]),
  );
}

/** Pala: hoja ahuecada, con la punta redonda. */
export function pala(hoja: Color): THREE.BufferGeometry {
  const f = new THREE.Shape();
  f.moveTo(-0.115, 0.3); f.lineTo(0.115, 0.3); f.lineTo(0.12, 0.48); f.quadraticCurveTo(0.1, 0.62, 0, 0.66); f.quadraticCurveTo(-0.1, 0.62, -0.12, 0.48); f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.035, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.017), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * 3.5);
  g.computeVertexNormals();
  return unir(...mango(-0.32, 0.36, 0.032, PALO, CUERO), pieza(g, hoja, [0, 0, 0]), pieza(cordon(0.047, 0.24, 0.3, 3, 0.011), SOGA, [0, 0, 0]));
}

/** Hacha: hoja ancha de un solo lado, con el filo curvo. */
export function hacha(cabeza: Color): THREE.BufferGeometry {
  const f = new THREE.Shape();
  f.moveTo(-0.07, 0.3); f.lineTo(0.05, 0.3); f.quadraticCurveTo(0.15, 0.28, 0.24, 0.17);
  f.quadraticCurveTo(0.33, 0.35, 0.24, 0.53); f.quadraticCurveTo(0.15, 0.43, 0.05, 0.42); f.lineTo(-0.07, 0.42); f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.09, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.045), p = g.getAttribute('position');
  // Se afina hacia el filo.
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * Math.max(0.06, 1 - Math.max(0, p.getX(i) - 0.03) * 4));
  g.computeVertexNormals();
  const cruz: Tres = [0, 0, 0];
  return unir(...mango(-0.24, 0.46, 0.034, PALO, CUERO), pieza(tallada(g, 0.005), cabeza, cruz), pieza(cordon(0.05, 0.22, 0.28, 3, 0.011), SOGA, cruz));
}
