import * as THREE from 'three';
import type { Jugador } from '../../motor/jugador';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { HILO } from './trajes';

const ARRIBA = new THREE.Vector3(0, 1, 0), FRENTE = new THREE.Vector3(0, 0, 1);
/** Segundos que tarda el hilo en llegar y en irse. */
const LLEGA = 0.09, SE_VA = 0.22;

/** El hilo que sale de la mano y la marca de dónde se agarraría. */
export class DibujoHilo {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ color: HILO, emissive: HILO, emissiveIntensity: 0.35, transparent: true });
  private hebra = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.004, 1, 6).translate(0, 0.5, 0), this.material);
  private nudo = new THREE.Mesh(new THREE.TorusKnotGeometry(0.07, 0.022, 40, 6), this.material);
  private marca = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 4), new THREE.MeshBasicMaterial({ color: HILO, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthTest: false, fog: false }));
  private punto = new THREE.Vector3();
  private va = 0;
  private queda = 0;
  private lado = 1;
  private sujeto = false;

  constructor() {
    this.hebra.frustumCulled = this.nudo.frustumCulled = this.marca.frustumCulled = false;
    this.marca.renderOrder = 110;
    this.objeto.add(this.hebra, this.nudo, this.marca);
    this.ocultar();
  }
  ocultar(): void { this.sujeto = false; this.queda = 0; this.hebra.visible = this.nudo.visible = this.marca.visible = false; }
  /** Sale un hilo nuevo, una vez de cada mano. */
  lanzar(p: Vec3): void { this.punto.set(...p); this.va = 0; this.queda = SE_VA; this.sujeto = true; this.lado = -this.lado; }
  soltar(): void { this.sujeto = false; }

  actualizar(j: Jugador, dt: number, marca: Vec3 | null): void {
    this.va = Math.min(1, this.va + dt / LLEGA);
    if (!this.sujeto && this.va >= 1) this.queda = Math.max(0, this.queda - dt);
    const ojos = new THREE.Vector3(...j.ojos);
    this.marca.visible = !!marca;
    if (marca) {
      this.marca.position.set(...marca);
      const v = ojos.clone().sub(this.marca.position), l = v.length();
      this.marca.quaternion.setFromUnitVectors(FRENTE, v.normalize());
      this.marca.scale.setScalar(0.5 + l * 0.05);
    }
    this.hebra.visible = this.nudo.visible = this.queda > 0;
    if (!this.queda) return;
    this.material.opacity = this.queda / SE_VA;
    const d = j.mirada, c = Math.cos(j.yaw) * 0.3 * this.lado, s = Math.sin(j.yaw) * 0.3 * this.lado;
    const mano = new THREE.Vector3(ojos.x + c + d[0] * 0.45, ojos.y - 0.24 + d[1] * 0.45, ojos.z + s + d[2] * 0.45), v = this.punto.clone().sub(mano), l = Math.max(0.01, v.length() * this.va);
    v.normalize();
    this.hebra.position.copy(mano);
    this.hebra.quaternion.setFromUnitVectors(ARRIBA, v);
    this.hebra.scale.set(1, l, 1);
    this.nudo.position.copy(mano).addScaledVector(v, l);
  }
}
