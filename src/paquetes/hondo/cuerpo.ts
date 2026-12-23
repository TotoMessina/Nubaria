import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { pieza, rombo, unir } from '../../render/piezas';
import { NUDOS } from './combate';
import { materialModelo } from '../../render/materiales';

const ANCHO = 7, LARGO = 6, CINTAS = 16;
/** Los nudos van repartidos por el borde de adelante. */
const angulo = (k: number) => (k - (NUDOS - 1) / 2) * 0.42;
const enBorde = (k: number) => new THREE.Vector3(Math.sin(angulo(k)) * (ANCHO + 0.3), -1.2, Math.cos(angulo(k)) * (LARGO + 0.4));

/** El Hondo: una campana enorme con cintas, dos párpados y cinco nudos. Mira hacia +z. */
export class Cuerpo {
  readonly objeto = new THREE.Group();
  private cintas: THREE.Mesh[] = [];
  private nudos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  private llamas: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private cerrados = new THREE.Group();
  private abiertos = new THREE.Group();
  private seg = 0;

  constructor() {
    const piel = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, emissive: '#1b2740', emissiveIntensity: 0.25 });
    const campana = new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const lunares = Array.from({ length: 34 }, (_, i) => {
      const a = i * 2.4, h = 0.25 + (i / 34) * 1.05;
      return pieza(new THREE.IcosahedronGeometry(0.1 + (i % 4) * 0.05, 0), i % 3 ? '#a5fff0' : '#ffc4ef', [Math.sin(h) * Math.cos(a) * ANCHO * 1.01, Math.cos(h) * 5.05, Math.sin(h) * Math.sin(a) * LARGO * 1.01]);
    });
    this.objeto.add(new THREE.Mesh(unir(pieza(campana, '#46557c', [0, 0, 0], [ANCHO, 5, LARGO]), ...lunares), piel));

    for (let i = 0; i < CINTAS; i++) {
      const a = (i / CINTAS) * Math.PI * 2, c = new THREE.Mesh(unir(pieza(new THREE.ConeGeometry(0.55, 7 + (i % 3) * 1.6, 5).rotateX(Math.PI).translate(0, -3.6, 0), i % 2 ? '#5c6a92' : '#8ba3b8', [0, 0, 0], [1, 1, 0.35])), piel);
      c.position.set(Math.cos(a) * ANCHO * 0.8, -1.2, Math.sin(a) * LARGO * 0.75);
      this.cintas.push(c);
      this.objeto.add(c);
    }

    const parpado = new THREE.MeshBasicMaterial({ color: '#1d1a38' }), iris = new THREE.MeshBasicMaterial({ color: '#ffd36b' }), pupila = new THREE.MeshBasicMaterial({ color: '#3b2a5c' });
    for (const k of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.13, 6, 16, Math.PI), parpado);
      p.position.set(k * 2.5, 1.75, 5.25);
      p.rotation.set(-0.35, k * 0.42, Math.PI);
      this.cerrados.add(p);
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 10), iris), n = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), pupila);
      o.position.set(k * 2.5, 1.5, 4.95);
      o.scale.z = 0.5;
      n.position.set(k * 2.55, 1.5, 5.3);
      n.scale.z = 0.4;
      this.abiertos.add(o, n);
    }
    this.objeto.add(this.cerrados, this.abiertos);

    for (let k = 0; k < NUDOS; k++) {
      const puas = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, y = 1 - (i / 8) * 2, r = Math.sqrt(1 - y * y); return pieza(rombo(), '#ff7d61', [Math.cos(a) * r * 0.55, y * 0.55, Math.sin(a) * r * 0.55], [0.22, 0.95, 0.22], [Math.sin(a) * 1.4 * r, 0, -Math.cos(a) * 1.4 * r]); });
      const n = new THREE.Mesh(unir(pieza(new THREE.IcosahedronGeometry(0.6, 0), '#3a2040', [0, 0, 0]), ...puas), materialModelo({ vertexColors: true, flatShading: true, emissive: '#ff5a3c', emissiveIntensity: 0.15 }));
      n.position.copy(enBorde(k));
      this.nudos.push(n);
      // Una llama por nudo, en corona: se enciende cuando el nudo se deshace.
      const a = (k / NUDOS) * Math.PI * 2, l = new THREE.Mesh(rombo(), new THREE.MeshBasicMaterial({ color: '#3b3170' }));
      l.position.set(Math.sin(a) * 2.6, 6.1, Math.cos(a) * 2.6);
      l.scale.set(0.5, 1.2, 0.5);
      this.llamas.push(l);
      this.objeto.add(n, l);
    }
  }

  animar(dt: number, rotos: number, activo: boolean, despierto: boolean): void {
    this.seg += dt;
    const r = Math.sin(this.seg * 0.9);
    this.objeto.scale.set(1 + r * 0.025, 1 - r * 0.03, 1 + r * 0.025);
    this.cintas.forEach((c, i) => { c.rotation.x = Math.sin(this.seg * 0.8 + i * 0.9) * 0.16; c.rotation.z = Math.cos(this.seg * 0.6 + i * 1.3) * 0.16; });
    this.nudos.forEach((n, k) => {
      const suyo = activo && k === rotos;
      n.visible = k >= rotos;
      n.rotation.y += dt * (suyo ? 2 : 0.3);
      n.scale.setScalar(suyo ? 1.15 + Math.sin(this.seg * 9) * 0.1 : 0.8);
      n.material.emissiveIntensity = suyo ? 0.9 + Math.sin(this.seg * 9) * 0.3 : 0.15;
    });
    this.llamas.forEach((l, k) => { l.material.color.set(k < rotos ? '#ffd36b' : '#3b3170'); l.rotation.y += dt; });
    this.cerrados.visible = !despierto;
    this.abiertos.visible = despierto;
  }

  /** Dónde tiene que estar el cuerpo para que un nudo quede en `punto`, llegando desde el rumbo `a`. */
  posar(punto: Vec3, a: number, nudo: number): { pos: THREE.Vector3; giro: number } {
    const k = Math.min(nudo, NUDOS - 1), giro = Math.atan2(-Math.cos(a), -Math.sin(a)) - angulo(k);
    return { pos: new THREE.Vector3(...punto).sub(enBorde(k).applyAxisAngle(new THREE.Vector3(0, 1, 0), giro)), giro };
  }
  dondeNudo(k: number): Vec3 {
    return enBorde(Math.min(k, NUDOS - 1)).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.objeto.rotation.y).add(this.objeto.position).toArray() as Vec3;
  }
}
