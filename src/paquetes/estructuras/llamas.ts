import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';

/** Segundos que se ve la llamarada una vez que salió. */
export const ARDE = 0.45;
const ALTO = 2.8, CERCO = 1.6, disco = new Map<number, THREE.BufferGeometry>();
const columna = new THREE.CylinderGeometry(0.55, 1, ALTO, 18, 1, true).translate(0, ALTO / 2, 0), centro = new THREE.CylinderGeometry(0.25, 0.6, ALTO * 0.8, 14, 1, true).translate(0, ALTO * 0.4, 0);
const brillo = (color: string) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });

/** Fuego que va a salir del piso: un círculo al rojo marca dónde quema, y después, la llamarada. */
export class Llama {
  readonly objeto = new THREE.Group();
  private readonly piso = brillo('#ff5a1f');
  private readonly borde = brillo('#ffd27a');
  private readonly fuego = brillo('#ff7a2a');
  private readonly nucleo = brillo('#ffe9a8');
  /** Sube alrededor: es lo que ve quien está parado adentro y mira al frente. */
  private readonly cerco = brillo('#ff8a3a');
  private readonly pared: THREE.Mesh;
  private readonly llamas = new THREE.Group();
  /** Salió: ya quemó y sólo falta que se apague. */
  salio = false;
  private readonly total: number;

  constructor(readonly pos: Vec3, public falta: number, radio: number) {
    this.total = falta;
    if (!disco.has(radio)) { disco.set(radio, new THREE.CircleGeometry(radio, 32).rotateX(-Math.PI / 2)); disco.set(-radio, new THREE.RingGeometry(radio * 0.92, radio, 32).rotateX(-Math.PI / 2)); disco.set(radio + 100, new THREE.CylinderGeometry(radio, radio, CERCO, 32, 1, true).translate(0, CERCO / 2, 0)); }
    const borde = new THREE.Mesh(disco.get(-radio), this.borde);
    borde.position.y = 0.01;
    this.pared = new THREE.Mesh(disco.get(radio + 100), this.cerco);
    this.llamas.add(new THREE.Mesh(columna, this.fuego), new THREE.Mesh(centro, this.nucleo));
    this.llamas.visible = false;
    this.objeto.add(new THREE.Mesh(disco.get(radio), this.piso), borde, this.pared, this.llamas);
    this.objeto.position.set(pos[0], pos[1] + 0.03, pos[2]);
  }
  /** Devuelve 'sale' en el momento en que quema y 'fin' cuando ya no queda nada. */
  actualizar(dt: number): 'sale' | 'fin' | null {
    this.falta -= dt;
    if (this.falta > 0) {
      const k = 1 - this.falta / this.total;
      this.piso.opacity = 0.15 + 0.6 * k * k;
      this.borde.opacity = 0.65 + 0.35 * Math.sin(k * k * 30);
      this.pared.scale.y = 0.25 + 0.75 * Math.sqrt(k);
      this.cerco.opacity = 0.12 + 0.3 * k;
      return null;
    }
    const k = Math.min(1, -this.falta / ARDE), queda = 1 - k;
    this.llamas.visible = true;
    this.llamas.scale.set(1 + k * 0.25, Math.min(1, 0.35 + k * 3), 1 + k * 0.25);
    this.fuego.opacity = 0.75 * queda; this.nucleo.opacity = 0.9 * queda; this.piso.opacity = 0.8 * queda; this.borde.opacity = this.cerco.opacity = 0;
    if (!this.salio) { this.salio = true; return 'sale'; }
    return k >= 1 ? 'fin' : null;
  }
  liberar(): void { this.objeto.removeFromParent(); for (const m of [this.piso, this.borde, this.cerco, this.fuego, this.nucleo]) m.dispose(); }
}
