import * as THREE from 'three';
import { materialModelo } from '../../render/materiales';
import type { DefVarita } from './legendarias';
import { bola, cordon, cristal, mango, pieza, rombo, tubo, unir, vuelta } from '../../render/piezas';

type Palo = Pick<DefVarita, 'punta' | 'madera' | 'cuero' | 'hilo'>;
const COMUN: Palo = { punta: '#ffd98a', madera: '#a98f70', cuero: '#6b4a38', hilo: '#d8b98a' };
/** Una rama con un pedazo de luz de faro atado en la punta. Las legendarias llevan además una corona de luces. */
export const varita = (v: Palo = COMUN): THREE.BufferGeometry => unir(
  ...mango(-0.2, 0.34, 0.026, v.madera, v.cuero),
  pieza(cordon(0.036, 0.24, 0.32, 4, 0.01), v.hilo, [0, 0, 0]),
  ...vuelta(3, (c, s, a) => pieza(new THREE.ConeGeometry(0.018, 0.13, 5), v === COMUN ? '#8d7556' : v.madera, [c * 0.045, 0.37, s * 0.045], [1, 1, 1], [0, -a, 0])),
  pieza(cristal(), v.punta, [0, 0.35, 0], [0.095, 0.17, 0.095]),
  ...(v === COMUN ? [] : [pieza(new THREE.TorusGeometry(0.085, 0.009, 5, 18), v.hilo, [0, 0.43, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), ...vuelta(5, (c, s) => pieza(rombo(), v.punta, [c * 0.085, 0.44, s * 0.085], [0.035, 0.06, 0.035]))]),
);
/** La llama de un faro: tres lenguas de luz, una adentro de otra. Apoyada en y = 0. */
export const llamarada = (alto: number): THREE.Mesh => {
  const luz = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false });
  const lengua = (r: number, h: number) => new THREE.LatheGeometry([[0, 0], [r * 0.8, h * 0.1], [r, h * 0.28], [r * 0.62, h * 0.6], [r * 0.2, h * 0.88], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const m = new THREE.Mesh(lengua(alto * 0.3, alto), luz('#ffb347', 0.38));
  m.add(new THREE.Mesh(lengua(alto * 0.2, alto * 0.78), luz('#ffdf8a', 0.6)), new THREE.Mesh(lengua(alto * 0.11, alto * 0.52), luz('#fffbe6', 0.95)));
  return m;
};
/** El círculo que marca hasta dónde llega una llama. Radio 1. */
export const cerco = (): THREE.Mesh => new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe3a6', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false }));
/** Un puntito de luz: la chispa y la luz que sigue. */
export const brillo = (radio: number, color: string): THREE.Mesh => {
  const m = new THREE.Mesh(bola(radio, 8), new THREE.MeshBasicMaterial({ color, fog: false }));
  m.add(new THREE.Mesh(bola(radio * 1.9, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false, fog: false })));
  return m;
};
/** Raíces que salen del piso y se cierran arriba. Apoyadas en y = 0, para algo de medio metro de ancho. */
export const raiz = (): THREE.Mesh => new THREE.Mesh(unir(...vuelta(7, (c, s, a, i) => {
  const alto = 0.55 + (i % 3) * 0.16, t = 0.5;
  return pieza(tubo([[c * 0.75, -0.1, s * 0.75], [c * 0.62, alto * 0.45, s * 0.62], [Math.cos(a + t) * 0.42, alto * 0.85, Math.sin(a + t) * 0.42], [Math.cos(a + t * 2) * 0.26, alto, Math.sin(a + t * 2) * 0.26]], 0.06, 0.25), i % 2 ? '#7a5a3a' : '#5f7a3a', [0, 0, 0]);
})), materialModelo({ vertexColors: true, roughness: 0.9 }));
/** Una marca que se ve a través de las paredes. */
export const marca = (color: string): THREE.Mesh => {
  const m = new THREE.Mesh(rombo().scale(0.5, 0.7, 0.5), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthTest: false, depthWrite: false, fog: false }));
  m.renderOrder = 5;
  return m;
};
/** El farolito que guía, con la luz adentro. Centrado en el origen. */
export const farolito = (): THREE.Mesh => {
  const m = new THREE.Mesh(unir(
    pieza(new THREE.CylinderGeometry(0.075, 0.1, 0.04, 8), '#8a3b32', [0, 0.13, 0]), pieza(new THREE.CylinderGeometry(0.1, 0.07, 0.04, 8), '#8a3b32', [0, -0.13, 0]),
    ...vuelta(6, (c, s) => pieza(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 4), '#6b2f2a', [c * 0.105, 0, s * 0.105])),
    pieza(new THREE.TorusGeometry(0.035, 0.008, 5, 10), '#6b4a38', [0, 0.18, 0]), pieza(new THREE.CylinderGeometry(0.012, 0.002, 0.12, 5), '#d8b98a', [0, -0.21, 0]),
  ), materialModelo({ vertexColors: true, roughness: 0.8 }));
  m.add(new THREE.Mesh(bola(0.07, 8), new THREE.MeshBasicMaterial({ color: '#e0903c', fog: false })));
  return m;
};
