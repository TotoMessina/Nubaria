import * as THREE from 'three';
import type { Bloque, Vec3 } from '../motor/tipos';
import { puntosF, puntosV } from './shaders';

const MAX = 1500, MOTAS = 90;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Vec3;
interface Chispa { p: Vec3; v: Vec3; vida: number; color: Vec3 }

export class Particulas {
  readonly objeto: THREE.Points;
  /** Color de las motas del aire; el cambio es gradual. */
  aire = '#ffedb8';
  private tinte: Vec3 = [1, 0.93, 0.72];
  private chispas: Chispa[] = [];
  private pos = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private col = new THREE.BufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
  private px = { value: 1 };
  private luz = { value: 1 };
  private motas = Array.from({ length: MOTAS }, () => [Math.random() * 50, Math.random() * 30, Math.random() * 50, Math.random() * 6.28] as const);

  constructor() {
    const g = new THREE.BufferGeometry().setAttribute('position', this.pos).setAttribute('aCol', this.col);
    this.objeto = new THREE.Points(g, new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: puntosV, fragmentShader: puntosF, uniforms: { uPx: this.px, uLuz: this.luz }, transparent: true, depthWrite: false,
    }));
    this.objeto.frustumCulled = false;
  }

  estallar([x, y, z]: Vec3, b: Pick<Bloque, 'arriba' | 'lado'>, n = 14): void {
    const r = Math.random;
    for (let i = 0; i < n && this.chispas.length < MAX - MOTAS; i++)
      this.chispas.push({ p: [x + r(), y + r(), z + r()], v: [(r() - 0.5) * 4, r() * 4, (r() - 0.5) * 4], vida: 0.7, color: rgb(i & 1 ? b.lado : b.arriba) });
  }
  vaciar(): void { this.chispas = []; }

  actualizar(dt: number, seg: number, ojo: Vec3, noche: number, alto: number): void {
    let n = 0;
    const punto = (x: number, y: number, z: number, c: Vec3, a: number) => { this.pos.setXYZ(n, x, y, z); this.col.setXYZW(n++, ...c, a); };
    this.chispas = this.chispas.filter((c) => (c.vida -= dt) > 0);
    for (const c of this.chispas) {
      c.v[1] -= 12 * dt;
      for (const i of [0, 1, 2] as const) c.p[i] += c.v[i] * dt;
      punto(...c.p, c.color, Math.min(1, c.vida * 3));
    }
    const meta = rgb(this.aire);
    this.tinte = this.tinte.map((v, i) => v + (meta[i]! - v) * Math.min(1, dt * 2)) as Vec3;
    // Motas de aire: siempre alrededor de quien juega.
    const cerca = (a: number, o: number, s: number) => o + (((a - o) % s) + s * 1.5) % s - s / 2;
    for (const [x, y, z, f] of this.motas)
      punto(cerca(x + seg * 0.4, ojo[0], 50), cerca(y + Math.sin(seg * 0.5 + f) * 1.5, ojo[1], 30), cerca(z + Math.sin(seg * 0.3 + f) * 2, ojo[2], 50),
        this.tinte, (0.1 + 0.6 * noche) * (0.5 + 0.5 * Math.sin(seg * 1.5 + f)));
    this.pos.needsUpdate = this.col.needsUpdate = true;
    this.objeto.geometry.setDrawRange(0, n);
    this.px.value = alto * 0.055;
    this.luz.value = 1 - 0.65 * noche;
  }
}
