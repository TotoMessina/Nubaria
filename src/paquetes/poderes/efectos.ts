import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';

interface Vivo { malla: THREE.Object3D; edad: number; dura: number; paso(k: number): void }
const ARRIBA = new THREE.Vector3(0, 1, 0);

/** Lo que se ve de un golpe contra el piso o de un rayo, y se va solo. */
export class Efectos {
  readonly objeto = new THREE.Group();
  private vivos: Vivo[] = [];
  private aro: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private seVe = 0;
  constructor() {
    this.aro = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), this.brillo('#ff9d4d'));
    this.aro.visible = false;
    this.objeto.add(this.aro);
  }
  private brillo(color: string): THREE.MeshBasicMaterial { return new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); }
  private sumar(malla: THREE.Object3D, dura: number, paso: (k: number) => void): void { this.vivos.push({ malla, edad: 0, dura, paso }); this.objeto.add(malla); paso(0); }
  private quitar(v: Vivo): void {
    this.objeto.remove(v.malla);
    const son = new Set<{ dispose(): void }>();
    v.malla.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { son.add(m.geometry); son.add(m.material as THREE.Material); } });
    for (const x of son) x.dispose();
  }
  /** Dos aros que se abren por el piso. */
  onda([x, y, z]: Vec3, radio: number, [claro, fuerte]: readonly [string, string] = ['#ffd9a8', '#ff9d4d']): void {
    for (const [ancho, color, r] of [[0.7, claro, 1], [0.86, fuerte, 0.72]] as const) {
      const m = this.brillo(color), aro = new THREE.Mesh(new THREE.RingGeometry(ancho, 1, 48).rotateX(-Math.PI / 2), m);
      aro.position.set(x, y, z);
      this.sumar(aro, 0.45, (k) => { const s = Math.max(0.05, radio * r * (1 - (1 - k) ** 3)); aro.scale.set(s, 1, s); m.opacity = 0.8 * (1 - k); });
    }
  }
  /** El aro a los pies mientras se carga un salto. */
  cargar([x, y, z]: Vec3, k: number): void {
    this.seVe = 0.08;
    this.aro.position.set(x, y + 0.05, z);
    const s = 2.6 - k * 1.7;
    this.aro.scale.set(s, 1, s);
    this.aro.material.opacity = 0.25 + k * 0.65;
  }
  /** Una línea quebrada que se apaga enseguida. */
  rayo(a: Vec3, b: Vec3, grueso = 0.035): void {
    const g = new THREE.Group(), centro = this.brillo('#fffbe6'), halo = this.brillo('#ffd84a'), de = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(de), n = Math.max(3, Math.min(14, Math.round(v.length() / 1.6)));
    let p = de.clone();
    for (let i = 1; i <= n; i++) {
      const q = de.clone().addScaledVector(v, i / n), tiembla = i < n ? Math.min(0.7, v.length() * 0.05) : 0;
      q.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(tiembla * 2));
      const d = q.clone().sub(p), l = Math.max(0.01, d.length());
      for (const [r, m] of [[grueso, centro], [grueso * 2.2, halo]] as const) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(r * Math.min(1, (i + 0.4) / 4), r * Math.min(1, (i - 0.8) / 4), l, 5), m);
        c.position.copy(p).addScaledVector(d, 0.5);
        c.quaternion.setFromUnitVectors(ARRIBA, d.clone().normalize());
        c.frustumCulled = false;
        g.add(c);
      }
      p = q;
    }
    this.sumar(g, 0.2, (k) => { centro.opacity = 1 - k; halo.opacity = 0.35 * (1 - k); });
  }
  /** Una línea recta de luz, con su halo. */
  haz(a: Vec3, b: Vec3, color: string): void {
    const g = new THREE.Group(), de = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(de), l = Math.max(0.01, v.length()), centro = this.brillo('#ffffff'), halo = this.brillo(color);
    for (const [r, m] of [[0.03, centro], [0.085, halo]] as const) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.35, l, 8), m);
      c.frustumCulled = false;
      g.add(c);
    }
    g.position.copy(de).addScaledVector(v, 0.5);
    g.quaternion.setFromUnitVectors(ARRIBA, v.normalize());
    this.sumar(g, 0.24, (k) => { centro.opacity = 1 - k; halo.opacity = 0.5 * (1 - k); g.scale.set(1 - k * 0.7, 1, 1 - k * 0.7); });
  }
  vaciar(): void { for (const v of this.vivos) this.quitar(v); this.vivos = []; this.aro.visible = false; }
  actualizar(dt: number): void {
    this.aro.visible = (this.seVe -= dt) > 0;
    this.vivos = this.vivos.filter((v) => {
      v.edad += dt;
      if (v.edad >= v.dura) { this.quitar(v); return false; }
      v.paso(v.edad / v.dura);
      return true;
    });
  }
}
