import * as THREE from 'three';
import { hash2 } from '../motor/azar';
import type { Mundo } from '../motor/mundo';
import { BLOQUES, type Registro } from '../motor/registro';
import { materialModelo } from './materiales';
import { materialVidrio } from './vidrio';

/** Metros o radianes que se puede mover la vista antes de volver a elegir qué se dibuja, y cuánto de más se elige para que alcance. */
const PASO = 2, VUELTA = 0.12, MARGEN = 4;
/** Hasta dónde se dibujan también los que quedan atrás de la cámara: son bajos y su sombra no llega más lejos. */
const ATRAS = 18;
const hacia = new THREE.Vector3();

/** Dibuja los bloques de forma propia. Todos los iguales van en una sola llamada, sólo con los que se ven o echan sombra cerca. */
export class Sueltos {
  readonly objeto = new THREE.Group();
  private mallas = new Map<number, THREE.InstancedMesh>();
  private vidrios = new Map<number, THREE.InstancedMesh>();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private mundo: Mundo | null = null;
  private version = -1;
  /** Lugar de cada uno, por número: 16 valores por matriz. */
  private lugares = new Map<number, Float32Array>();
  /** Desde dónde y con qué alcance se eligieron los que están puestos. */
  private desde = new THREE.Vector3(Infinity, 0, 0);
  private rumbo = new THREE.Vector3();
  private lejos = 0;
  private sombra = 0;
  private abertura = 0;

  constructor(private registro: Registro) {}

  /** `lejos`: hasta dónde se dibujan. `sombra`: hasta dónde echan sombra. */
  actualizar(m: Mundo, camara: THREE.PerspectiveCamera, lejos: number, sombra: number): void {
    const nuevo = m !== this.mundo || m.versionSueltos !== this.version;
    if (nuevo) this.ubicar(m);
    // Medio ángulo de la esquina de la pantalla.
    const t = Math.tan((camara.fov * Math.PI) / 360), abertura = Math.atan(t * Math.hypot(1, camara.aspect));
    camara.getWorldDirection(hacia);
    if (!nuevo && this.desde.distanceTo(camara.position) < PASO && this.rumbo.angleTo(hacia) < VUELTA && Math.abs(lejos - this.lejos) < PASO && sombra === this.sombra && Math.abs(abertura - this.abertura) < 0.02) return;
    this.desde.copy(camara.position);
    this.rumbo.copy(hacia);
    this.lejos = lejos;
    this.sombra = sombra;
    this.abertura = abertura;
    this.elegir(lejos + MARGEN, ATRAS + MARGEN, Math.cos(Math.min(Math.PI, abertura + VUELTA + 0.1)));
  }

  /** Pone en cada malla sólo los que hacen falta. */
  private elegir(lejos: number, cerca: number, coseno: number): void {
    const { x, y, z } = this.desde, { x: rx, y: ry, z: rz } = this.rumbo;
    for (const [num, malla] of this.mallas) {
      const todos = this.lugares.get(num), van = malla.instanceMatrix.array as Float32Array;
      let n = 0, conSombra = 0;
      if (todos) for (let i = 0; i < todos.length; i += 16) {
        const dx = todos[i + 12]! - x, dy = todos[i + 13]! + 0.5 - y, dz = todos[i + 14]! - z, d = Math.hypot(dx, dy, dz);
        if (d > cerca && (d > lejos || dx * rx + dy * ry + dz * rz < d * coseno)) continue;
        // Los que echan sombra van primero, así al hacerla se dibujan sólo ésos.
        const en = d < this.sombra + MARGEN ? conSombra++ : n;
        if (en < n) van.copyWithin(n * 16, en * 16, en * 16 + 16);
        for (let k = 0; k < 16; k++) van[en * 16 + k] = todos[i + k]!;
        n++;
      }
      malla.count = n;
      malla.castShadow = conSombra > 0;
      malla.onBeforeShadow = () => { malla.count = conSombra; };
      malla.onAfterShadow = () => { malla.count = n; };
      malla.visible = n > 0;
      malla.instanceMatrix.clearUpdateRanges();
      malla.instanceMatrix.addUpdateRange(0, n * 16);
      malla.instanceMatrix.needsUpdate = n > 0;
      const vidrio = this.vidrios.get(num);
      if (vidrio) { vidrio.count = n; vidrio.visible = n > 0; }
    }
  }

  private ubicar(m: Mundo): void {
    this.mundo = m;
    this.version = m.versionSueltos;
    const porNum = new Map<number, number[]>();
    // Los que cambian según lo que tienen al lado van aparte por cada forma: el número de bloque, más BLOQUES por la variante.
    for (const [i, b] of m.sueltos) { const num = b + BLOQUES * (this.registro.def(b).variante?.(m, m.posicion(i)) ?? 0), l = porNum.get(num); if (l) l.push(i); else porNum.set(num, [i]); }
    this.lugares.clear();
    const matriz = new THREE.Matrix4(), giro = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), tam = new THREE.Vector3();
    for (const [num, celdas] of porNum) {
      const lugares = new Float32Array(celdas.length * 16), def = this.registro.def(num % BLOQUES);
      this.malla(num, celdas.length);
      this.lugares.set(num, lugares);
      celdas.forEach((i, k) => {
        const [x, y, z] = m.posicion(i), h = hash2(x, z, y), mira = def.giro?.(m, [x, y, z]);
        // Cada una girada y de un tamaño apenas distinto, para que no parezcan copias.
        matriz.compose(pos.set(x + 0.5, y, z + 0.5), giro.setFromAxisAngle(eje, mira ?? h * Math.PI * 2), tam.setScalar(mira === undefined ? 0.9 + h * 0.2 : 1));
        matriz.toArray(lugares, k * 16);
      });
    }
  }

  private malla(num: number, hacen: number): THREE.InstancedMesh {
    const vieja = this.mallas.get(num);
    if (vieja && vieja.instanceMatrix.count >= hacen) return vieja;
    const nueva = new THREE.InstancedMesh(vieja?.geometry ?? this.registro.def(num % BLOQUES).modelo!(Math.floor(num / BLOQUES)), this.material, Math.max(32, hacen * 2));
    nueva.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    nueva.frustumCulled = false;
    nueva.castShadow = nueva.receiveShadow = true;
    if (vieja) { this.objeto.remove(vieja); vieja.dispose(); }
    this.objeto.add(nueva);
    this.mallas.set(num, nueva);
    this.ponerVidrio(num, nueva);
    return nueva;
  }
  /** La parte transparente usa los mismos lugares que el resto del modelo. Con mucho brillo se ve de noche aunque no alumbre. */
  private ponerVidrio(num: number, de: THREE.InstancedMesh): void {
    const def = this.registro.def(num % BLOQUES), viejo = this.vidrios.get(num);
    if (!def.vidrio) return;
    const nuevo = new THREE.InstancedMesh(viejo?.geometry ?? def.vidrio(), materialVidrio(!!def.luz || (def.brillo ?? 0) >= 0.5), 1);
    nuevo.instanceMatrix = de.instanceMatrix;
    nuevo.frustumCulled = false;
    if (viejo) this.objeto.remove(viejo);
    this.objeto.add(nuevo);
    this.vidrios.set(num, nuevo);
  }
}
