import * as THREE from 'three';
import type { Color, Vec3 } from '../../motor/tipos';

const llama = new THREE.LatheGeometry([[0, -0.07], [0.045, -0.045], [0.055, 0], [0.035, 0.06], [0.012, 0.12], [0, 0.16]].map(([x, y]) => new THREE.Vector2(x, y)), 10), punta = new THREE.ConeGeometry(0.11, 0.24, 4).rotateX(Math.PI);
/** Algo que flota sobre la cabeza de alguien, para encontrarlo entre la gente: una llama para Celsa, una flecha para quien persigue. */
export class Senal {
  readonly objeto: THREE.Mesh;
  private t = 0;
  constructor(forma: 'llama' | 'flecha', color: Color) { this.objeto = new THREE.Mesh(forma === 'llama' ? llama : punta, new THREE.MeshBasicMaterial({ color })); }
  /** `pos` son los pies. */
  actualizar(pos: Readonly<Vec3>, dt: number): void {
    this.t += dt;
    this.objeto.position.set(pos[0], pos[1] + 2.1 + Math.sin(this.t * 3) * 0.07, pos[2]);
    this.objeto.rotation.y = this.t * 1.5;
  }
  liberar(): void { this.objeto.removeFromParent(); (this.objeto.material as THREE.Material).dispose(); }
}
