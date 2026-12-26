import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { pieza, unir } from '../../render/piezas';
import type { Pieza } from './obra';

const SI = '#8fe0a8', NO = '#ff7a6a';
/** Cómo quedaría un edificio: una silueta que se ve a través, verde si entra y roja si no. */
export class Silueta {
  readonly objeto = new THREE.Group();
  private cajas: THREE.InstancedMesh | null = null;
  private geo = new THREE.BoxGeometry(0.94, 0.94, 0.94);
  private mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false });
  private puerta = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.9), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
  constructor() { this.puerta.position.set(0.5, 2, 0.5); this.objeto.add(this.puerta); this.objeto.visible = false; }
  armar(piezas: readonly Pieza[]): void {
    if (this.cajas) { this.cajas.removeFromParent(); this.cajas.dispose(); }
    const llenas = piezas.filter(([dx, dy, dz, n]) => n && (dx || dz || dy > 2)), hay = new Set(llenas.map((p) => p.slice(0, 3).join())), m = new THREE.Matrix4();
    // Lo que queda tapado por los seis lados no se dibuja.
    const vistas = llenas.filter(([x, y, z]) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => !hay.has([x + a!, y + b!, z + c!].join())));
    this.cajas = new THREE.InstancedMesh(this.geo, this.mat, vistas.length);
    this.cajas.frustumCulled = false;
    vistas.forEach(([x, y, z], i) => this.cajas!.setMatrixAt(i, m.makeTranslation(x + 0.5, y + 0.5, z + 0.5)));
    this.objeto.add(this.cajas);
  }
  mostrar(pos: Vec3, bien: boolean): void { this.objeto.position.set(...pos); this.mat.color.set(bien ? SI : NO); this.objeto.visible = true; }
  ocultar(): void { this.objeto.visible = false; }
  borrar(): void { this.objeto.removeFromParent(); this.cajas?.dispose(); this.geo.dispose(); this.mat.dispose(); this.puerta.geometry.dispose(); this.puerta.material.dispose(); }
}

/** Un plano enrollado, con una casita dibujada. */
export const rollo = (): THREE.BufferGeometry => unir(
  pieza(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 14), '#dfe9f2', [0, 0.3, 0]), ...[-0.02, 0.62].map((y) => pieza(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12), '#8a5a33', [0, y, 0])),
  pieza(new THREE.TorusGeometry(0.052, 0.009, 6, 18), '#a8382e', [0, 0.3, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
  pieza(new THREE.BoxGeometry(0.004, 0.34, 0.24), '#5f8fae', [0.05, 0.3, 0.12]), pieza(new THREE.BoxGeometry(0.006, 0.1, 0.12), '#eef5fa', [0.051, 0.27, 0.14]), pieza(new THREE.ConeGeometry(0.09, 0.08, 4), '#eef5fa', [0.05, 0.36, 0.14], [0.05, 1, 1], [0, 0, 0]),
);
