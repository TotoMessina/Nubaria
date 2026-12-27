import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { pieza, torno, unir, vuelta } from '../../render/piezas';

const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), palo = (r: number, alto: number, r2 = r, lados = 12) => new THREE.CylinderGeometry(r2, r, alto, lados);
/** Caballete con los planos de la torre, un martillo y una regla. El frente mira a +z. */
export const mesa = () => unir(
  pieza(caja(0.96, 0.07, 0.74), '#8a6240', [0, 0.74, 0], [1, 1, 1], [0.22, 0, 0]),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pieza(caja(0.08, 0.76, 0.08), '#5b3b23', [x * 0.38, 0.36, z * 0.24], [1, 1, 1], [z * -0.12, 0, x * 0.08]))),
  pieza(caja(0.78, 0.05, 0.05), '#5b3b23', [0, 0.3, 0]),
  pieza(caja(0.7, 0.012, 0.52), '#3f6d92', [-0.05, 0.786, 0], [1, 1, 1], [0.22, 0, 0]),
  // El dibujo: una torre con su luz.
  ...([[0.13, 0.05, 0.13], [0.1, 0.05, 0.05], [0.075, 0.05, -0.03], [0.12, 0.02, -0.075], [0.07, 0.05, -0.12]] as const).map(([an, al, z]) => pieza(caja(an, 0.006, al + 0.02), z < -0.1 ? '#ffd27a' : '#dcebf2', [-0.05, 0.796 - z * 0.223, z], [1, 1, 1], [0.22, 0, 0])),
  pieza(palo(0.018, 0.26), '#a87443', [0.38, 0.81, 0.04], [1, 1, 1], [Math.PI / 2 + 0.22, 0, 0.3]), pieza(caja(0.13, 0.05, 0.05), '#85898f', [0.35, 0.845, -0.08], [1, 1, 1], [0.22, 0.3, 0]),
);
export const mesaChica = () => mesa().translate(0, -0.45, 0).scale(0.42, 0.42, 0.42).rotateY(-0.5);

/** Piso de listones sobre dos vigas: deja pasar la luz. */
export const pasarela = () => unir(
  ...[-0.4, -0.2, 0, 0.2, 0.4].map((x, i) => pieza(caja(0.15, 0.1, 1), i % 2 ? '#8a6240' : '#9a7049', [x, 0.95, 0])),
  ...[-0.3, 0.3].map((z) => pieza(caja(1, 0.14, 0.12), '#5b3b23', [0, 0.83, z])),
);
export const pasarelaChica = () => pasarela().translate(0, -0.9, 0).scale(0.4, 0.4, 0.4);

/** El faro entero en chico, con los colores de cada piso. */
export const maqueta = () => unir(
  pieza(palo(0.36, 0.08, 0.34, 18), '#64863f', [0, 0.04, 0]),
  pieza(palo(0.19, 0.24, 0.175), '#b0603f', [0, 0.2, 0]), pieza(palo(0.16, 0.22, 0.15), '#d9a08e', [0, 0.43, 0]), pieza(palo(0.135, 0.2, 0.125), '#e3d3ac', [0, 0.64, 0]),
  pieza(palo(0.2, 0.025, 0.2, 18), '#8a6240', [0, 0.75, 0]), ...vuelta(8, (c, s) => pieza(caja(0.012, 0.06, 0.012), '#5b3b23', [c * 0.185, 0.79, s * 0.185])),
  ...vuelta(6, (c, s) => pieza(caja(0.018, 0.13, 0.018), '#a9d3e6', [c * 0.11, 0.83, s * 0.11])),
  pieza(new THREE.OctahedronGeometry(0.075), '#ffd27a', [0, 0.83, 0]),
  pieza(torno([[0, 1.04], [0.05, 0.98], [0.17, 0.9], [0, 0.9]], 14), '#e58fae', [0, 0, 0]), pieza(new THREE.SphereGeometry(0.022, 8, 6), '#ffd24a', [0, 1.05, 0]),
);
export const maquetaChica = () => maqueta().translate(0, -0.52, 0).scale(0.42, 0.42, 0.42);

/** Largo de cada haz y vueltas por segundo. */
const LARGO = 95, GIRO = 0.05;
/** Dos haces que dan la vuelta al archipiélago. De noche se ven más. */
export class Haces {
  readonly objeto = new THREE.Group();
  private material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending });
  constructor([x, y, z]: Vec3) {
    // Finos en la luz y anchos a lo lejos, donde se deshacen.
    const g = new THREE.CylinderGeometry(5, 0.5, LARGO, 20, 6, true).translate(0, LARGO / 2, 0).rotateX(Math.PI / 2 - 0.05), p = g.getAttribute('position'), c = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) c.set([1, 0.83, 0.5, 0.2 * Math.max(0, 1 - Math.hypot(p.getX(i), p.getZ(i)) / LARGO) ** 1.4], i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    for (const giro of [0, Math.PI]) { const m = new THREE.Mesh(g, this.material); m.rotation.y = giro; m.frustumCulled = false; this.objeto.add(m); }
    this.objeto.position.set(x + 0.5, y + 0.5, z + 0.5);
  }
  actualizar(dt: number, noche: boolean): void {
    this.objeto.rotation.y = (this.objeto.rotation.y + dt * GIRO * Math.PI * 2) % (Math.PI * 2);
    this.material.opacity += ((noche ? 1 : 0.4) - this.material.opacity) * Math.min(1, dt);
  }
  liberar(): void { (this.objeto.children[0] as THREE.Mesh).geometry.dispose(); this.material.dispose(); }
}
