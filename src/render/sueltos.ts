import * as THREE from 'three';
import { hash2 } from '../motor/azar';
import type { Mundo } from '../motor/mundo';
import type { Registro } from '../motor/registro';
import { materialModelo } from './materiales';
import { materialVidrio } from './vidrio';

/** Dibuja los bloques de forma propia. Todos los iguales van en una sola llamada. */
export class Sueltos {
  readonly objeto = new THREE.Group();
  private mallas = new Map<number, THREE.InstancedMesh>();
  private vidrios = new Map<number, THREE.InstancedMesh>();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private mundo: Mundo | null = null;
  private version = -1;

  constructor(private registro: Registro) {}

  actualizar(m: Mundo): void {
    if (m === this.mundo && m.versionSueltos === this.version) return;
    this.mundo = m;
    this.version = m.versionSueltos;
    const porNum = new Map<number, number[]>();
    // Los que cambian según lo que tienen al lado van aparte por cada forma: el número de bloque, más 256 por la variante.
    for (const [i, b] of m.sueltos) { const num = b + 256 * (this.registro.def(b).variante?.(m, m.posicion(i)) ?? 0), l = porNum.get(num); if (l) l.push(i); else porNum.set(num, [i]); }
    for (const [num, malla] of this.mallas) if (!porNum.has(num)) { malla.count = 0; const v = this.vidrios.get(num); if (v) v.count = 0; }
    const matriz = new THREE.Matrix4(), giro = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), tam = new THREE.Vector3();
    for (const [num, celdas] of porNum) {
      const malla = this.malla(num, celdas.length), def = this.registro.def(num % 256);
      celdas.forEach((i, k) => {
        const [x, y, z] = m.posicion(i), h = hash2(x, z, y), mira = def.giro?.(m, [x, y, z]);
        // Cada una girada y de un tamaño apenas distinto, para que no parezcan copias.
        matriz.compose(pos.set(x + 0.5, y, z + 0.5), giro.setFromAxisAngle(eje, mira ?? h * Math.PI * 2), tam.setScalar(mira === undefined ? 0.9 + h * 0.2 : 1));
        malla.setMatrixAt(k, matriz);
      });
      malla.count = celdas.length;
      malla.instanceMatrix.needsUpdate = true;
      const vidrio = this.vidrios.get(num);
      if (vidrio) vidrio.count = celdas.length;
    }
  }

  private malla(num: number, hacen: number): THREE.InstancedMesh {
    const vieja = this.mallas.get(num);
    if (vieja && vieja.instanceMatrix.count >= hacen) return vieja;
    const nueva = new THREE.InstancedMesh(vieja?.geometry ?? this.registro.def(num % 256).modelo!(Math.floor(num / 256)), this.material, Math.max(32, hacen * 2));
    nueva.frustumCulled = false;
    nueva.castShadow = nueva.receiveShadow = true;
    if (vieja) { this.objeto.remove(vieja); vieja.dispose(); }
    this.objeto.add(nueva);
    this.mallas.set(num, nueva);
    this.ponerVidrio(num, nueva);
    return nueva;
  }
  /** La parte transparente usa los mismos lugares que el resto del modelo. */
  private ponerVidrio(num: number, de: THREE.InstancedMesh): void {
    const def = this.registro.def(num % 256), viejo = this.vidrios.get(num);
    if (!def.vidrio) return;
    const nuevo = new THREE.InstancedMesh(viejo?.geometry ?? def.vidrio(), materialVidrio(!!def.luz), 1);
    nuevo.instanceMatrix = de.instanceMatrix;
    nuevo.frustumCulled = false;
    if (viejo) this.objeto.remove(viejo);
    this.objeto.add(nuevo);
    this.vidrios.set(num, nuevo);
  }
}
