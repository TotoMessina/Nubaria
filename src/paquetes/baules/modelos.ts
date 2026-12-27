import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { pieza, unir, type Tres } from '../../render/piezas';

const caja = (tam: Tres) => new THREE.BoxGeometry(...tam);
const MADERA = '#a87443', OSCURA = '#5b3b23', HIERRO = '#85898f';
/** Donde gira la tapa: atrás y arriba de la base. El frente mira a +z. */
const BISAGRA: Vec3 = [0, 0.56, -0.42];
/** Cuánto se abre, en radianes. */
const ABRE = 1.5;

const base = () => unir(
  pieza(caja([0.84, 0.5, 0.8]), MADERA, [0, 0.29, 0]), pieza(caja([0.9, 0.08, 0.86]), OSCURA, [0, 0.04, 0]),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pieza(caja([0.1, 0.54, 0.1]), OSCURA, [x * 0.4, 0.28, z * 0.38]))),
  ...[-1, 1].map((z) => pieza(caja([0.8, 0.02, 0.01]), OSCURA, [0, 0.3, z * 0.402])),
  pieza(caja([0.74, 0.012, 0.7]), '#20160f', [0, 0.546, 0]),
);
/** Con el origen en la bisagra. */
const tapa = () => unir(
  pieza(caja([0.84, 0.24, 0.8]), MADERA, [0, 0.13, 0.42]), pieza(caja([0.92, 0.06, 0.88]), OSCURA, [0, 0.27, 0.42]), pieza(caja([0.74, 0.02, 0.7]), MADERA, [0, 0.305, 0.42]),
  ...[-0.4, 0.4].map((x) => pieza(caja([0.1, 0.26, 0.86]), OSCURA, [x, 0.13, 0.42])),
  pieza(caja([0.15, 0.2, 0.05]), HIERRO, [0, 0.03, 0.85]), pieza(caja([0.05, 0.07, 0.02]), '#2b2d31', [0, 0.02, 0.88]),
);
export const abierto = base;
export const cerrado = () => unir(base(), tapa().translate(...BISAGRA));
export const chico = () => cerrado().translate(0, -0.43, 0).scale(0.38, 0.38, 0.38).rotateY(-0.5);

/** La tapa de un cofre mientras se mueve. */
export class Tapa {
  readonly objeto = new THREE.Group();
  /** De 0, cerrada, a 1. */
  parte = 0;
  private malla = new THREE.Mesh(tapa(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }));
  constructor([x, y, z]: Vec3, giro: number) {
    this.objeto.position.set(x + 0.5, y, z + 0.5);
    this.objeto.rotation.y = giro;
    this.malla.position.set(...BISAGRA);
    this.malla.castShadow = this.malla.receiveShadow = true;
    this.objeto.add(this.malla);
  }
  mover(meta: number, dt: number): void {
    this.parte = meta > this.parte ? Math.min(meta, this.parte + dt * 3.5) : Math.max(meta, this.parte - dt * 3.5);
    this.malla.rotation.x = -ABRE * this.parte * (2 - this.parte);
  }
  liberar(): void { this.malla.geometry.dispose(); this.malla.material.dispose(); }
}
