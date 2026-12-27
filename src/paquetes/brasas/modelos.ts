import * as THREE from 'three';
import { pieza, rombo, unir } from '../../render/piezas';

/** La brasa de cada celda del pozo: una tapa entera, así las de al lado se juntan sin costura. */
export const brasa = (): THREE.BufferGeometry => pieza(new THREE.BoxGeometry(1, 0.7, 1), '#ff6a1f', [0, 0.35, 0]);
/** El remolino que gira encima: brazos claros que se cierran hacia un centro oscuro. */
export function remolino(): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const lisa = new THREE.RingGeometry(0.02, 1.48, 72, 22).rotateX(-Math.PI / 2), p = lisa.getAttribute('position'), color = new Float32Array(p.count * 4), claro = new THREE.Color('#ffd27a'), medio = new THREE.Color('#ff5a14'), hondo = new THREE.Color('#3a0a04'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / 1.48, brazo = (0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 3 + r * 9)) ** 2;
    c.copy(medio).lerp(claro, brazo).lerp(hondo, Math.max(0, 1 - r * 2.6)).multiplyScalar(1.3);
    color.set([c.r, c.g, c.b, Math.min(1, (1 - r) * 6)], i * 4);
  }
  lisa.setAttribute('color', new THREE.BufferAttribute(color, 4));
  return new THREE.Mesh(lisa, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
}
/** Un fuelle: dos tablas en cuña, el cuero en el medio y el pico de hierro. */
export const fuelle = (): THREE.BufferGeometry => unir(
  pieza(new THREE.BoxGeometry(0.26, 0.3, 0.035), '#8a5a34', [0, 0.36, 0.085], [1, 1, 1], [0.22, 0, 0]),
  pieza(new THREE.BoxGeometry(0.26, 0.3, 0.035), '#8a5a34', [0, 0.36, -0.085], [1, 1, 1], [-0.22, 0, 0]),
  ...[0.27, 0.36, 0.45].map((y, i) => pieza(new THREE.BoxGeometry(0.21, 0.05, 0.1 + i * 0.045), i % 2 ? '#c98a5a' : '#a86a42', [0, y, 0])),
  pieza(new THREE.CylinderGeometry(0.045, 0.022, 0.2, 8), '#b9c1c8', [0, 0.11, 0]),
  pieza(new THREE.CylinderGeometry(0.022, 0.026, 0.16, 7), '#6e4527', [0, 0.58, 0.12], [1, 1, 1], [0.22, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.022, 0.026, 0.16, 7), '#6e4527', [0, 0.58, -0.12], [1, 1, 1], [-0.22, 0, 0]),
  pieza(rombo(), '#ffb347', [0, 0.02, 0], [0.05, 0.07, 0.05]),
);
