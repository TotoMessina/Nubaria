import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { pez, type Especie } from './modelos';

/** Cuántos peces entran. */
export const ENTRAN = 4;
/** Los que nadan adentro de una pecera puesta. */
export class Adentro {
  readonly objeto = new THREE.Group();
  private mallas: THREE.Mesh[] = [];
  private seg = Math.random() * 9;
  private clave = '';
  constructor([x, y, z]: Vec3) { this.objeto.position.set(x + 0.5, y, z + 0.5); }
  actualizar(peces: readonly Especie[], dt: number): void {
    const clave = peces.map((e) => e.id).join();
    if (clave !== this.clave) {
      this.clave = clave;
      this.liberar();
      this.mallas = peces.map((e) => new THREE.Mesh(pez(e), e.brilla ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) : materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.3)));
      if (this.mallas.length) this.objeto.add(...this.mallas);
    }
    this.seg += dt;
    this.mallas.forEach((m, i) => {
      const s = i % 2 ? -1 : 1, a = this.seg * (0.55 + i * 0.09) * s + i * 1.7, r = 0.2 + (i % 3) * 0.03;
      m.position.set(Math.cos(a) * r, 0.36 + i * 0.12 + Math.sin(this.seg * 0.9 + i) * 0.03, Math.sin(a) * r);
      m.rotation.y = -a + (s > 0 ? 0 : Math.PI) + Math.sin(this.seg * 7 + i) * 0.12;
      m.scale.setScalar(0.8);
    });
  }
  liberar(): void { for (const m of this.mallas) { this.objeto.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.mallas = []; }
}
