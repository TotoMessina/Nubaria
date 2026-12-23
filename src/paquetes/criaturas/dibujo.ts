import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, lamina, pieza, rombo, tallada, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import type { Albor } from './albor';
import type { Pizpa } from './pizpa';
import type { Topon } from './topon';

const piedra = (r: number, detalle = 2) => tallada(new THREE.IcosahedronGeometry(r, detalle), r * 0.09);
type Malla = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

/** Cuerpo y partes móviles de una criatura. Mira hacia +z y se apoya en y = 0. */
abstract class Figura {
  readonly objeto = new THREE.Group();
  protected seg = Math.random() * 10;
  /** 0 invisible, 1 entera. */
  protected presencia = 0;
  protected sumar(g: THREE.BufferGeometry, m: THREE.Material, pos: Tres = [0, 0, 0], a: THREE.Object3D = this.objeto): Malla {
    const x = new THREE.Mesh(g, m);
    x.position.set(...pos);
    a.add(x);
    return x;
  }
  protected ubicar([x, y, z]: readonly [number, number, number], rumbo: number, dt: number): void {
    this.seg += dt;
    this.presencia = Math.min(1, this.presencia + dt * 1.6);
    this.objeto.scale.setScalar(Math.max(0.01, this.presencia));
    this.objeto.position.set(x, y, z);
    const r = this.objeto.rotation, falta = ((rumbo - r.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    r.y += falta * Math.min(1, dt * 12);
  }
  liberar(): void { this.objeto.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}

export class FiguraTopon extends Figura {
  private material = materialModelo({ vertexColors: true, flatShading: true });
  private ojo = new THREE.MeshBasicMaterial({ color: '#ff7d61', fog: false });
  private torso = new THREE.Group();
  private patas: Malla[];
  private estrellas: Malla[];
  constructor() {
    super();
    this.objeto.add(this.torso);
    this.sumar(unir(
      pieza(piedra(0.5), '#5b5a68', [0, 0.6, -0.08], [1, 0.82, 1.2]),
      ...[-0.42, -0.12, 0.18].map((z, i) => pieza(piedra(0.3, 1), '#77748a', [0, 0.92 - i * 0.03, z], [1.35 - Math.abs(i - 1) * 0.3, 0.5, 0.55])),
      pieza(piedra(0.32), '#4b4a57', [0, 0.52, 0.55], [1.15, 0.85, 0.9]),
      // Frente ancha y un cuerno que sube.
      pieza(piedra(0.2, 1), '#8d8c99', [0, 0.62, 0.8], [1.5, 0.8, 0.6]),
      pieza(tubo([[0, 0.6, 0.86], [0, 0.72, 1.06], [0, 0.98, 1.14]], 0.1, 0.12), '#e3d6bd', [0, 0, 0]),
      ...[-1, 1].map((k) => pieza(tubo([[k * 0.2, 0.45, 0.78], [k * 0.33, 0.45, 0.95], [k * 0.3, 0.6, 1.06]], 0.05, 0.15), '#cfc0a4', [0, 0, 0])),
      ...[-0.2, 0.15].map((z) => pieza(bola(0.12), '#66793a', [0.25, 0.94, z], [1.2, 0.35, 1])),
    ), this.material, [0, 0, 0], this.torso);
    for (const k of [-1, 1]) this.sumar(bola(0.05, 8), this.ojo, [k * 0.27, 0.62, 0.72], this.torso);
    this.patas = [[-0.32, 0.35], [0.32, 0.35], [-0.32, -0.4], [0.32, -0.4]].map(([x, z]) => this.sumar(pieza(piedra(0.16, 1), '#4b4a57', [0, -0.18, 0], [1, 1.5, 1.1]), this.material, [x!, 0.36, z!]));
    this.estrellas = [0, 1, 2].map(() => this.sumar(rombo().scale(0.13, 0.2, 0.13), new THREE.MeshBasicMaterial({ color: '#ffe3a6' })));
  }
  actualizar(t: Topon, dt: number): void {
    const c = t.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), avisa = t.animo === 'avisa', mareado = t.animo === 'aturdido';
    this.ubicar(c.pos, c.rumbo, dt * (t.helado > 0 ? 0.2 : 1));
    this.torso.rotation.set(avisa ? 0.22 : t.animo === 'embiste' ? 0.3 : 0, 0, mareado ? Math.sin(this.seg * 5) * 0.16 : 0);
    this.torso.position.set(avisa ? Math.sin(this.seg * 55) * 0.025 : 0, Math.abs(Math.sin(this.seg * (v > 3 ? 16 : 6))) * Math.min(0.09, v * 0.02), avisa ? -0.12 : 0);
    this.patas.forEach((p, i) => { p.rotation.x = avisa && i === 0 ? Math.sin(this.seg * 22) * 0.9 : Math.sin(this.seg * (v > 3 ? 20 : 7) + (i % 3 ? Math.PI : 0)) * Math.min(0.8, v * 0.25); });
    this.estrellas.forEach((e, i) => { const a = this.seg * 4 + i * 2.09; e.visible = mareado; e.position.set(Math.cos(a) * 0.45, 1.35, 0.4 + Math.sin(a) * 0.45); });
    this.ojo.color.set(t.helado > 0 ? '#9fd4f2' : mareado ? '#5b5a68' : avisa || t.animo === 'embiste' ? '#ffd36b' : '#ff7d61');
  }
}

export class FiguraPizpa extends Figura {
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private alas: Malla[];
  private carga: Malla;
  constructor(color: Color) {
    super();
    this.sumar(unir(
      pieza(bola(0.17, 12), '#5d6fa8', [0, 0.2, 0], [0.9, 0.9, 1.35]),
      pieza(bola(0.13, 12), '#f1ead8', [0, 0.15, 0.05], [0.85, 0.85, 1.2]),
      pieza(bola(0.12, 12), '#46568c', [0, 0.34, 0.2]),
      pieza(new THREE.ConeGeometry(0.04, 0.16, 6), '#ffc65c', [0, 0.33, 0.37], [1, 1, 0.8], [Math.PI / 2, 0, 0]),
      ...[-1, 1].flatMap((k) => [pieza(bola(0.032, 8), '#fff3e2', [k * 0.085, 0.37, 0.26]), pieza(bola(0.018, 6), '#1d1a38', [k * 0.1, 0.375, 0.28])]),
      ...[-0.25, 0, 0.25].map((a) => pieza(lamina(0.42, 0.11, 0.05), a ? '#46568c' : '#ff7d61', [0, 0.23, -0.16], [1, 1, 1], [0, Math.PI / 2 + a, 0.15])),
      pieza(lamina(0.16, 0.06, -0.1), '#ff7d61', [0, 0.44, 0.17], [1, 1, 1], [0, Math.PI / 2, 0.6]),
    ), this.material);
    this.alas = [-1, 1].map((k) => this.sumar(unir(
      pieza(lamina(0.48, 0.26, 0.06), '#5d6fa8', [0, 0, 0], [1, 1, 1], [0, k > 0 ? 0.2 : Math.PI - 0.2, 0]),
      pieza(lamina(0.36, 0.2, 0.05), '#f1ead8', [0, -0.012, -0.05], [1, 1, 1], [0, k > 0 ? 0.35 : Math.PI - 0.35, 0]),
    ), this.material, [k * 0.1, 0.26, 0]));
    this.carga = this.sumar(pieza(tallada(new THREE.BoxGeometry(0.2, 0.2, 0.2, 2, 2, 2), 0.01), color, [0, 0, 0]), this.material, [0, -0.06, 0.08]);
  }
  actualizar(p: Pizpa, dt: number): void {
    this.ubicar(p.pos, p.rumbo, dt);
    const aleteo = Math.sin(this.seg * (p.animo === 'baja' ? 17 : 26)) * 0.85 + 0.15;
    this.alas.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * aleteo; });
    this.objeto.rotation.x = Math.max(-0.5, Math.min(0.5, -p.vel[1] * 0.07));
    this.carga.visible = !!p.botin;
  }
}

export class FiguraAlbor extends Figura {
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, emissive: '#ffb765', emissiveIntensity: 0.07 });
  private asta = materialModelo({ vertexColors: true, side: THREE.DoubleSide, emissive: '#ffc65c', emissiveIntensity: 0.9 });
  private cuello = new THREE.Group();
  private patas: Malla[];
  constructor() {
    super();
    this.sumar(unir(
      pieza(bola(0.3, 16), '#e3b77e', [0, 0.92, -0.05], [0.8, 0.85, 1.6]),
      pieza(bola(0.24, 14), '#f3dcb2', [0, 0.95, 0.26], [0.85, 1, 0.95]),
      ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => pieza(bola(0.035, 8), '#fff3d6', [k * (0.2 - i * 0.012), 1.03 - i * 0.05, -0.12 - i * 0.13], [0.5, 1, 1]))),
      pieza(lamina(0.24, 0.14, -0.12), '#fffaf0', [0, 1, -0.5], [1, 1, 1], [0, Math.PI / 2, 0.4]),
    ), this.material);
    this.cuello.position.set(0, 1.02, 0.36);
    this.objeto.add(this.cuello);
    this.sumar(unir(
      pieza(tubo([[0, -0.05, -0.05], [0, 0.18, 0.08], [0, 0.42, 0.13]], 0.12, 0.62, 8, 10), '#e3b77e', [0, 0, 0]),
      pieza(bola(0.12, 14), '#f3dcb2', [0, 0.5, 0.18], [0.9, 0.95, 1.25]),
      pieza(bola(0.07, 12), '#fbeed3', [0, 0.46, 0.33], [0.85, 0.75, 1.1]),
      pieza(bola(0.025, 8), '#5a4538', [0, 0.485, 0.4]),
      ...[-1, 1].flatMap((k) => [
        pieza(bola(0.024, 8), '#2b211c', [k * 0.095, 0.53, 0.24]),
        pieza(lamina(0.2, 0.1, 0.05), '#d9a870', [k * 0.08, 0.56, 0.11], [1, 1, 1], [0, k > 0 ? 0.4 : Math.PI - 0.4, 0.25 * k]),
      ]),
    ), this.material, [0, 0, 0], this.cuello);
    this.sumar(unir(...[-1, 1].flatMap((k) => [
      pieza(tubo([[k * 0.05, 0.58, 0.14], [k * 0.17, 0.76, 0.08], [k * 0.2, 0.98, 0.12], [k * 0.12, 1.14, 0.18]], 0.024, 0.25), '#ffe3a6', [0, 0, 0]),
      pieza(tubo([[k * 0.16, 0.74, 0.08], [k * 0.3, 0.84, 0.12], [k * 0.33, 0.98, 0.18]], 0.018, 0.2), '#ffe3a6', [0, 0, 0]),
      ...([[0.12, 1.15, 0.18], [0.33, 1, 0.18]] as const).map(([x, y, z]) => pieza(rombo(), '#fff3c8', [k * x, y, z], [0.07, 0.1, 0.07])),
    ])), this.asta, [0, 0, 0], this.cuello);
    this.patas = vuelta(4, (_, __, ___, i): Tres => [i % 2 ? 0.14 : -0.14, 0.82, i < 2 ? 0.27 : -0.36]).map((p) => this.sumar(unir(
      pieza(tubo([[0, 0.05, 0], [0, -0.35, 0.03], [0, -0.78, 0]], 0.07, 0.45, 6, 8), '#cf9f68', [0, 0, 0]),
      pieza(bola(0.045, 8), '#c79a4b', [0, -0.78, 0.01], [1, 0.8, 1.2]),
    ), this.material, p));
  }
  actualizar(a: Albor, dt: number): void {
    const c = a.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]);
    this.ubicar(c.pos, c.rumbo, dt);
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.seg * (v > 3 ? 15 : 5) + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.75, v * 0.22); });
    // Pastando baja la cabeza; si oye a alguien, la levanta.
    const meta = a.animo === 'pasta' && v < 0.3 ? 1.25 : v > 3 ? 0.35 : 0;
    this.cuello.rotation.x += (meta - this.cuello.rotation.x) * Math.min(1, dt * 4);
    this.asta.emissiveIntensity = 0.75 + Math.sin(this.seg * 2) * 0.25;
  }
}
