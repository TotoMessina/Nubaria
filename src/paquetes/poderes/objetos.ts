import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { pieza, unir, vuelta } from '../../render/piezas';

const VERDE = '#2f6b4f', MARFIL = '#efe4c8', SOL = '#e9b949', MADERA = '#8a6240', CORREA = '#4f3323', HIERRO = '#59616e', COBRE = '#c98a5a';
/** Un escudo de ocho lados con un sol en el medio. Mira hacia +z. */
export const escudo = (): THREE.BufferGeometry => unir(
  pieza(new THREE.CylinderGeometry(0.4, 0.44, 0.05, 8), VERDE, [0, 0, 0], [1, 1, 1], [Math.PI / 2, Math.PI / 8, 0]),
  pieza(new THREE.TorusGeometry(0.405, 0.03, 6, 8), MARFIL, [0, 0, 0.012], [1, 1, 1], [0, 0, Math.PI / 8]),
  // Del lado de adentro, las dos correas y su refuerzo.
  pieza(new THREE.CylinderGeometry(0.37, 0.37, 0.02, 8), MADERA, [0, 0, -0.022], [1, 1, 1], [Math.PI / 2, Math.PI / 8, 0]),
  ...[-0.12, 0.12].map((x) => pieza(new THREE.TorusGeometry(0.09, 0.016, 6, 14, Math.PI), CORREA, [x, -0.09, -0.03], [1, 1, 1], [0, Math.PI / 2, -Math.PI / 2])),
  pieza(new THREE.SphereGeometry(0.12, 18, 10), SOL, [0, 0, 0.022], [1, 1, 0.45]),
  ...vuelta(8, (c, s, a) => pieza(new THREE.ConeGeometry(0.036, 0.13, 4), SOL, [c * 0.215, s * 0.215, 0.034], [1, 1, 0.4], [0, 0, a - Math.PI / 2])),
);
const esquirla = (): THREE.BufferGeometry => unir(pieza(new THREE.OctahedronGeometry(0.1), HIERRO, [0, 0, 0], [0.6, 1.7, 0.45]), pieza(new THREE.OctahedronGeometry(0.05), COBRE, [0, 0.03, 0.02], [0.6, 1.5, 0.6]));
const cohete = (): THREE.BufferGeometry => unir(pieza(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 8), '#c07a45', [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.SphereGeometry(0.04, 8, 6), '#8ff0ea', [0, 0, 0.12]), pieza(new THREE.ConeGeometry(0.04, 0.14, 7), '#ffd27a', [0, 0, -0.16], [1, 1, 1], [-Math.PI / 2, 0, 0]));
const FRENTE = new THREE.Vector3(0, 0, 1);

/** Lo que se tira y vuelve, o da vueltas alrededor. Cada cuadro se dice dónde está; lo que no se nombra, no se ve. */
export class Objetos {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private disco = new THREE.Mesh(escudo(), this.material);
  private esquirlas: THREE.Mesh[] = [];
  private cohetes: THREE.Mesh[] = [];
  private formas = { esquirla: esquirla(), cohete: cohete() };
  private vio = { disco: false, esquirlas: 0, cohetes: 0 };
  constructor() { this.disco.frustumCulled = false; this.objeto.add(this.disco); this.vaciar(); }
  private poner(l: THREE.Mesh[], forma: THREE.BufferGeometry, n: number): THREE.Mesh {
    let m = l[n];
    if (!m) { m = l[n] = new THREE.Mesh(forma, this.material); m.frustumCulled = false; this.objeto.add(m); }
    m.visible = true;
    return m;
  }
  /** El escudo, mirando hacia `hacia` y girado sobre sí mismo. */
  escudo(p: Vec3, hacia: Vec3, giro: number): void {
    this.vio.disco = this.disco.visible = true;
    this.disco.position.set(...p);
    this.disco.quaternion.setFromUnitVectors(FRENTE, new THREE.Vector3(...hacia).normalize());
    this.disco.rotateZ(giro);
  }
  esquirla(p: Vec3, giro: number): void { const m = this.poner(this.esquirlas, this.formas.esquirla, this.vio.esquirlas++); m.position.set(...p); m.rotation.set(giro * 0.7, giro, 0.3); }
  cohete(p: Vec3, hacia: Vec3): void { const m = this.poner(this.cohetes, this.formas.cohete, this.vio.cohetes++); m.position.set(...p); m.quaternion.setFromUnitVectors(FRENTE, new THREE.Vector3(...hacia).normalize()); }
  /** Al final del cuadro: esconde lo que nadie nombró. */
  cerrar(): void {
    this.disco.visible = this.vio.disco;
    this.esquirlas.forEach((m, i) => { m.visible = i < this.vio.esquirlas; });
    this.cohetes.forEach((m, i) => { m.visible = i < this.vio.cohetes; });
    this.vio = { disco: false, esquirlas: 0, cohetes: 0 };
  }
  vaciar(): void { this.vio = { disco: false, esquirlas: 0, cohetes: 0 }; this.cerrar(); }
}
