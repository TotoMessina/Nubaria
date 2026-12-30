import * as THREE from 'three';
import { forma } from '../../render/manto';
import { materialModelo, materialPersona } from '../../render/materiales';

export { forma };

type G = THREE.BufferGeometry;
/** Los materiales se hacen una vez y los comparten todos los animales iguales. */
let pelo: THREE.Material | undefined, conPelo: THREE.Material | undefined;
export const material = () => (pelo ??= materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.35));
/** Para los que tienen pelo o plumas: cada punto brilla según de qué es. */
export const vivo = () => (conPelo ??= materialPersona());
export const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);

export abstract class Figura {
  readonly objeto = new THREE.Group();
  protected seg = Math.random() * 10;
  private presencia = 0;
  /** Achicándose para irse. */
  seVa = false;
  /** Para las crías: 1 es el tamaño de un adulto. */
  tam = 1;
  /** Se ve entera desde el principio, sin agrandarse de a poco. */
  aparecer(): void { this.presencia = 1; }
  protected parte(id: string, hacer: () => G, pos: [number, number, number] = [0, 0, 0], a: THREE.Object3D = this.objeto, m = material()): THREE.Mesh {
    const x = new THREE.Mesh(forma(id, hacer), m);
    x.position.set(...pos);
    a.add(x);
    return x;
  }
  protected ubicar(pos: readonly number[], rumbo: number, dt: number, tam = 1): void {
    this.seg += dt;
    this.presencia = Math.max(0, Math.min(1, this.presencia + (this.seVa ? -dt : dt) * 1.5));
    this.objeto.scale.setScalar(Math.max(0.01, this.presencia * tam * this.tam));
    this.objeto.position.set(pos[0]!, pos[1]!, pos[2]!);
    const r = this.objeto.rotation, falta = rumbo - r.y;
    r.y += Math.atan2(Math.sin(falta), Math.cos(falta)) * Math.min(1, dt * 9);
  }
  get termino(): boolean { return this.seVa && !this.presencia; }
}
