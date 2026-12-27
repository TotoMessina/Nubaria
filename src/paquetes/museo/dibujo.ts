import * as THREE from 'three';
import type { Bloque, Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, torno, unir } from '../../render/piezas';
import { vidriar } from '../../render/vidrio';

const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const MADERA: Color = '#5b3b23', CLARA: Color = '#8a6240', PANO: Color = '#8f2f3f', BRONCE: Color = '#c9973f';
/** Pedestal de madera con un almohadón y marco de bronce. */
export const vitrina = () => unir(
  pieza(caja(0.94, 0.08, 0.94), MADERA, [0, 0.04, 0]), pieza(caja(0.8, 0.3, 0.8), CLARA, [0, 0.23, 0]), pieza(caja(0.94, 0.07, 0.94), MADERA, [0, 0.415, 0]),
  ...[-1, 1].flatMap((k) => [pieza(caja(0.5, 0.12, 0.02), BRONCE, [0, 0.23, k * 0.405]), pieza(caja(0.02, 0.12, 0.5), BRONCE, [k * 0.405, 0.23, 0])]),
  pieza(caja(0.62, 0.05, 0.62), PANO, [0, 0.47, 0]),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pieza(caja(0.04, 0.5, 0.04), BRONCE, [x * 0.43, 0.7, z * 0.43]))),
  ...[-1, 1].flatMap((k) => [pieza(caja(0.9, 0.04, 0.04), BRONCE, [0, 0.96, k * 0.43]), pieza(caja(0.04, 0.04, 0.9), BRONCE, [k * 0.43, 0.96, 0])]),
);
export const vidrio = () => {
  const cara = (giro: number) => new THREE.PlaneGeometry(0.84, 0.5, 8, 8).translate(0, 0.7, 0.43).rotateY(giro);
  return unir(...[0, 1, 2, 3].map((k) => vidriar(cara((k * Math.PI) / 2), '#d5e6ee', (x, y) => ((x + y + 3) % 0.5 < 0.08 ? 0.2 : 0.08))));
};
export const vitrinaChica = () => vitrina().translate(0, -0.5, 0).scale(0.34, 0.34, 0.34);
export const copa = (color: Color, grande = false) => unir(
  pieza(caja(0.4, 0.1, 0.4), MADERA, [0, 0.05, 0]), pieza(caja(0.3, 0.06, 0.3), color, [0, 0.13, 0]),
  pieza(torno([[0, 0.16], [0.09, 0.16], [0.03, 0.22], [0.03, 0.3], [0.1, 0.36], [0.17, 0.48], [0.18, 0.6], [0.15, 0.6], [0.13, 0.48], [0, 0.4]], 16), grande ? '#ffd24a' : BRONCE, [0, 0, 0]),
  ...[-1, 1].map((k) => pieza(new THREE.TorusGeometry(0.075, 0.016, 6, 12), grande ? '#ffd24a' : BRONCE, [k * 0.19, 0.5, 0])),
  pieza(grande ? new THREE.OctahedronGeometry(0.1) : bola(0.07, 9), color, [0, grande ? 0.7 : 0.62, 0]),
);
export const copaChica = (color: Color, grande = false) => copa(color, grande).translate(0, -0.35, 0).scale(0.5, 0.5, 0.5);

/** Segundos que se ve cada pieza. */
const TURNO = 5;
/** Lo que gira adentro de una vitrina: de a una, todo lo que hay en el museo. */
export class Muestra {
  readonly objeto = new THREE.Group();
  private malla = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BufferGeometry(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }));
  private seg: number;
  private cual = '';
  constructor([x, y, z]: Vec3) {
    this.seg = ((x * 7 + z * 13) % 9) * TURNO;
    this.objeto.position.set(x + 0.5, y + 0.72, z + 0.5);
    this.objeto.add(this.malla);
  }
  actualizar(ids: readonly string[], def: (id: string) => Bloque, dt: number): void {
    this.seg += dt;
    const id = ids[Math.floor(this.seg / TURNO) % (ids.length || 1)] ?? '';
    this.malla.visible = !!id;
    this.malla.rotation.y = this.seg * 0.8;
    this.malla.position.y = Math.sin(this.seg * 1.6) * 0.015;
    if (id === this.cual) return;
    this.cual = id;
    this.malla.geometry.dispose();
    if (!id) return;
    const b = def(id), g = b.miniatura?.() ?? unir(pieza(caja(0.3, 0.24, 0.3), b.lado, [0, -0.03, 0]), pieza(caja(0.3, 0.06, 0.3), b.arriba, [0, 0.12, 0]));
    g.center().computeBoundingSphere();
    this.malla.scale.setScalar(Math.min(1.1, 0.2 / g.boundingSphere!.radius));
    this.malla.geometry = g;
  }
  liberar(): void { this.malla.geometry.dispose(); this.malla.material.dispose(); }
}
