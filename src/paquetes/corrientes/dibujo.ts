import * as THREE from 'three';
import { hash2 } from '../../motor/azar';
import type { Vec3 } from '../../motor/tipos';
import type { Corriente } from './trazado';

const HILOS = 26, MAX = 60, LEJOS = 75;

/** Columna apenas visible, que se desvanece en los bordes, con hilos de aire que suben en espiral. */
export class DibujoCorrientes {
  readonly objeto = new THREE.Group();
  private hilos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1, 0.06), new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: 0.55, depthWrite: false }), HILOS * MAX);
  private columnas = new Map<Corriente, ReturnType<typeof columna>>();
  private matriz = new THREE.Matrix4();

  /** `tinte`: para el aire que no es el de siempre. */
  constructor(private tinte?: string) { this.hilos.frustumCulled = false; this.objeto.add(this.hilos); }

  /** `dia` va de 0, noche cerrada, a 1: el aire no brilla solo, así que de noche se apaga. */
  actualizar(corrientes: Corriente[], seg: number, [ox, , oz]: Vec3, dia: number): void {
    this.hilos.material.color.set(this.tinte ?? '#f4fbff').multiplyScalar(0.15 + 0.85 * dia);
    for (const [c, m] of this.columnas) if (!corrientes.includes(c)) {
      this.objeto.remove(m); m.geometry.dispose(); m.material.dispose(); this.columnas.delete(c);
    }
    let n = 0;
    for (const c of corrientes) {
      let m = this.columnas.get(c);
      if (!m) { this.columnas.set(c, (m = columna(c))); this.objeto.add(m); }
      const lejos = Math.hypot(c.x - ox, c.z - oz);
      m.rotation.y = Math.atan2(ox - c.x, oz - c.z);
      m.material.color.set(this.tinte ?? '#ffffff').multiplyScalar(0.05 + 0.95 * dia);
      m.material.opacity = Math.max(0, Math.min(1, (lejos - c.radio * 0.6) / c.radio));
      if (lejos > LEJOS || n >= HILOS * MAX) continue;
      const alto = c.tope - c.base, s = Math.floor(c.x * 7 + c.z);
      for (let i = 0; i < HILOS; i++) {
        const a = hash2(i, s, 1), t = (a + (seg * (5 + hash2(i, s, 2) * 4)) / alto) % 1, r = c.radio * (0.35 + 0.6 * hash2(i, s, 3)), ang = a * 40 + t * 5;
        // Se afinan y se acortan al nacer y al terminar.
        const vida = Math.sin(t * Math.PI) ** 0.5;
        this.matriz.makeScale(vida, (0.8 + hash2(i, s, 4) * 1.6) * vida, vida).setPosition(c.x + Math.cos(ang) * r, c.base + t * alto, c.z + Math.sin(ang) * r);
        this.hilos.setMatrixAt(n++, this.matriz);
      }
    }
    this.hilos.count = n;
    this.hilos.instanceMatrix.needsUpdate = true;
  }
}

/** Un velo que siempre mira a quien juega, más denso en el centro: no se le ven los bordes. */
function columna(c: Corriente): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const alto = c.tope - c.base, ancho = c.radio * 2.3, g = new THREE.PlaneGeometry(ancho, alto, 12, 10), p = g.getAttribute('position'), color = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const x = Math.cos((p.getX(i) / ancho) * Math.PI) ** 1.5, y = Math.sin((p.getY(i) / alto + 0.5) * Math.PI);
    color.set([0.9, 0.97, 1, 0.3 * (x || 0) * y], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(c.x, c.base + alto / 2, c.z);
  return m;
}
