import * as THREE from 'three';
import type { Golpeable } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { unir, pieza } from '../../render/piezas';
import { RADIOS, RED, VUELTAS, type Ataduras } from './red';
import { HILO } from './trajes';

const LINO = '#efe3cb', ARRIBA = new THREE.Vector3(0, 1, 0);
/** Un hilo enroscado, con su nudo adelante. Mide 1 de radio y va de -1 a 1 de alto. */
const ovillo = (): THREE.BufferGeometry => {
  const vuelta = (giros: number, lado: number, grueso: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: giros * 10 + 1 }, (_, i) => { const t = i / (giros * 10), a = t * giros * Math.PI * 2 * lado, r = 0.86 + Math.sin(t * Math.PI) * 0.14 + Math.sin(i * 2.4) * 0.03, y = (t * 2 - 1) * 0.8 + Math.sin(a * lado + giros) * 0.2; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); })), giros * 16, grueso, 5);
  return unir(pieza(vuelta(7, 1, 0.085), HILO, [0, 0, 0]), pieza(vuelta(5, -1, 0.06), LINO, [0, 0, 0]), pieza(new THREE.TorusKnotGeometry(0.17, 0.06, 40, 6), HILO, [0, 0.15, 1.02]));
};

/** Los capullos de quienes están atados y la red del piso. */
export class DibujoRed {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ vertexColors: true });
  private hebra = materialModelo({ color: HILO, emissive: HILO, emissiveIntensity: 0.4, transparent: true });
  private forma: THREE.BufferGeometry | null = null;
  private capullos: THREE.Mesh[] = [];
  private red = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 5), this.hebra, RADIOS * VUELTAS * 2);
  private quieta = false;
  constructor() { this.red.frustumCulled = false; this.red.visible = false; this.objeto.add(this.red); }
  private capullo(n: number, g: Golpeable, queda: number): void {
    let m = this.capullos[n];
    if (!m) { m = this.capullos[n] = new THREE.Mesh(this.forma ??= ovillo(), this.material); m.frustumCulled = false; this.objeto.add(m); }
    m.visible = true;
    m.position.set(...g.centro());
    // Al final forcejea.
    const k = queda < 1 ? Math.sin(queda * 40) * 0.09 : 0;
    m.rotation.set(k, 0, k);
    // Ajustado al cuerpo: los más grandes son también más anchos.
    const ancho = Math.max(0.36, g.radio ** 2 * 0.95);
    m.scale.set(ancho, g.radio * 0.85, ancho);
  }
  private tender(a: Ataduras): void {
    const { red } = a;
    this.red.visible = !!red;
    if (!red) { this.quieta = false; return; }
    this.hebra.opacity = Math.min(1, a.queda / 0.8);
    if (this.quieta && red.t > RED.cae + 0.1) return;
    // Sale abierta desde arriba y baja hasta tomar la forma del terreno.
    const k = Math.min(1, red.t / RED.cae), abre = 0.25 + 0.75 * Math.sqrt(k), sube = 9 * (1 - k * k), [x, y, z] = red.centro;
    const p = (v: number, i: number) => { const g = (i / RADIOS) * Math.PI * 2, r = (v / VUELTAS) * RED.radio * abre; return new THREE.Vector3(x + Math.sin(g) * r, y + (red.alto[v]![i % RADIOS]! - y) * k + 0.12 + sube, z + Math.cos(g) * r); };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    let n = 0;
    const tramo = (de: THREE.Vector3, hasta: THREE.Vector3): void => { const d = hasta.clone().sub(de), l = Math.max(0.01, d.length()); q.setFromUnitVectors(ARRIBA, d.divideScalar(l)); this.red.setMatrixAt(n++, m.compose(de.add(hasta).multiplyScalar(0.5), q, new THREE.Vector3(1, l, 1))); };
    for (let v = 1; v <= VUELTAS; v++) for (let i = 0; i < RADIOS; i++) { tramo(p(v - 1, i), p(v, i)); tramo(p(v, i), p(v, i + 1)); }
    this.red.instanceMatrix.needsUpdate = true;
    this.quieta = k >= 1;
  }
  actualizar(a: Ataduras): void {
    let n = 0;
    for (const [g, t] of a.atados) this.capullo(n++, g, t);
    for (let i = n; i < this.capullos.length; i++) this.capullos[i]!.visible = false;
    this.tender(a);
  }
}
