import * as THREE from 'three';
import { hash2 } from '../motor/azar';
import type { Mundo } from '../motor/mundo';
import type { Registro } from '../motor/registro';
import { materialModelo } from './materiales';

/** Dibuja los bloques de forma propia. Todos los iguales van en una sola llamada. */
export class Sueltos {
  readonly objeto = new THREE.Group();
  private mallas = new Map<number, THREE.InstancedMesh>();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private mundo: Mundo | null = null;
  private version = -1;

  constructor(private registro: Registro) {}

  actualizar(m: Mundo): void {
    if (m === this.mundo && m.versionSueltos === this.version) return;
    this.mundo = m;
    this.version = m.versionSueltos;
    const porNum = new Map<number, number[]>();
    for (const [i, num] of m.sueltos) { const l = porNum.get(num); if (l) l.push(i); else porNum.set(num, [i]); }
    for (const [num, malla] of this.mallas) if (!porNum.has(num)) malla.count = 0;
    const matriz = new THREE.Matrix4(), giro = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), tam = new THREE.Vector3();
    for (const [num, celdas] of porNum) {
      const malla = this.malla(num, celdas.length);
      celdas.forEach((i, k) => {
        const [x, y, z] = m.posicion(i), h = hash2(x, z, y);
        // Cada una girada y de un tamaño apenas distinto, para que no parezcan copias.
        matriz.compose(pos.set(x + 0.5, y, z + 0.5), giro.setFromAxisAngle(eje, h * Math.PI * 2), tam.setScalar(0.9 + h * 0.2));
        malla.setMatrixAt(k, matriz);
      });
      malla.count = celdas.length;
      malla.instanceMatrix.needsUpdate = true;
    }
  }

  private malla(num: number, hacen: number): THREE.InstancedMesh {
    const vieja = this.mallas.get(num);
    if (vieja && vieja.instanceMatrix.count >= hacen) return vieja;
    const nueva = new THREE.InstancedMesh(vieja?.geometry ?? this.registro.def(num).modelo!(), this.material, Math.max(32, hacen * 2));
    nueva.frustumCulled = false;
    nueva.castShadow = nueva.receiveShadow = true;
    if (vieja) { this.objeto.remove(vieja); vieja.dispose(); }
    this.objeto.add(nueva);
    this.mallas.set(num, nueva);
    return nueva;
  }
}
