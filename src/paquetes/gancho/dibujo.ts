import * as THREE from 'three';
import type { Jugador } from '../../motor/jugador';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, cordon, mango, pieza, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import type { Mira } from './tiro';

/** Tres uñas curvas y su argolla, con la punta hacia arriba. */
const garfio = (y: number, k = 1) => [
  pieza(new THREE.CylinderGeometry(0.022 * k, 0.03 * k, 0.2 * k, 8), '#c79a4b', [0, y + 0.1 * k, 0]),
  pieza(bola(0.04 * k), '#6fe0cf', [0, y + 0.21 * k, 0]),
  ...vuelta(3, (c, s) => pieza(tubo(([[0.01, 0.17], [0.09, 0.22], [0.15, 0.15], [0.145, 0.05]] as const).map(([r, a]): Tres => [c * r * k, y + a * k, s * r * k]), 0.02 * k, 0.15), '#8d8c99', [0, 0, 0])),
];
export const enMano = () => unir(
  ...mango(-0.24, 0.2, 0.038, '#a98f70', '#6b4a38'),
  pieza(new THREE.TorusGeometry(0.075, 0.028, 8, 16), '#d8b98a', [0, 0.25, 0], [1, 1, 1.6], [0, Math.PI / 2, 0]),
  pieza(cordon(0.05, 0.17, 0.22, 3, 0.012), '#d8b98a', [0, 0, 0]),
  ...garfio(0.3),
);

const ARRIBA = new THREE.Vector3(0, 1, 0);

/** El garfio en vuelo, la soga y la marca de dónde se clavaría. */
export class DibujoGancho {
  readonly objeto = new THREE.Group();
  private punta = new THREE.Mesh(unir(...garfio(-0.2, 1.3)), materialModelo({ vertexColors: true, side: THREE.DoubleSide }));
  private soga = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.009, 1, 6).translate(0, 0.5, 0), materialModelo({ color: '#d8b98a' }));
  private marca = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 24), new THREE.MeshBasicMaterial({ color: '#6fe0cf', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthTest: false, fog: false }));

  constructor() {
    this.punta.frustumCulled = this.soga.frustumCulled = false;
    this.marca.renderOrder = 110;
    this.objeto.add(this.punta, this.soga, this.marca);
    this.ocultar();
  }
  ocultar(): void { this.punta.visible = this.soga.visible = this.marca.visible = false; }

  actualizar(j: Jugador, punta: Vec3 | null, mira: Mira | null): void {
    this.punta.visible = this.soga.visible = !!punta;
    this.marca.visible = !!mira;
    if (mira) {
      const n = new THREE.Vector3(...mira.normal), p = new THREE.Vector3(...mira.punto).addScaledVector(n, 0.03);
      this.marca.position.copy(p);
      this.marca.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      // Se agranda con la distancia, para que se vea siempre parecida.
      this.marca.scale.setScalar(0.5 + p.distanceTo(new THREE.Vector3(...j.ojos)) * 0.06);
    }
    if (!punta) return;
    const [x, y, z] = j.ojos, d = j.mirada, c = Math.cos(j.yaw), s = Math.sin(j.yaw);
    const mano = new THREE.Vector3(x + c * 0.28 + d[0] * 0.45, y - 0.28 + d[1] * 0.45, z + s * 0.28 + d[2] * 0.45), fin = new THREE.Vector3(...punta), v = fin.clone().sub(mano), l = v.length();
    this.soga.visible = this.punta.visible = l > 0.3;
    v.normalize();
    this.punta.position.copy(fin);
    this.punta.quaternion.setFromUnitVectors(ARRIBA, v);
    this.soga.position.copy(mano);
    this.soga.quaternion.copy(this.punta.quaternion);
    this.soga.scale.set(1, Math.max(0.01, l - 0.15), 1);
  }
}
