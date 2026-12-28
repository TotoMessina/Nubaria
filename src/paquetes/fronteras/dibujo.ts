import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Color, Vec3 } from '../../motor/tipos';
import { paño, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, tubo, unir, vuelta, type Tres } from '../../render/piezas';

const CREMA: Color = '#efe4cc', MADERA: Color = '#7a5638', HILO: Color = '#c9463d', NADIE: Color = '#b9b2a6';
const ALTO = 4.3, material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
const hechas = new Map<string, THREE.BufferGeometry>();
const de = (k: string, f: () => THREE.BufferGeometry) => { let g = hechas.get(k); if (!g) hechas.set(k, (g = f())); return g; };
/** El palo, con su base de piedras y un nudo de hilo. */
const palo = () => unir(
  pieza(new THREE.CylinderGeometry(0.05, 0.075, ALTO, 10), MADERA, [0, ALTO / 2, 0]), pieza(bola(0.11, 12), '#e0b24a', [0, ALTO + 0.06, 0]),
  ...vuelta(7, (c, s, a, i) => pieza(new THREE.DodecahedronGeometry(0.17 + (i % 3) * 0.03, 0), i % 2 ? '#8f8b86' : '#a39d95', [c * 0.27, 0.09, s * 0.27], [1, 0.75, 1], [a, a * 2, 0])),
  ...[0, 1, 2].map((k) => pieza(new THREE.TorusGeometry(0.075, 0.02, 6, 14), HILO, [0, 1.15 + k * 0.045, 0], [1, 1, 1], [Math.PI / 2 + (k - 1) * 0.12, 0, 0])),
);
/** La tela, colgada del palo hacia +x, con dos puntas. */
const tela = () => paño(14, 22, (u, v) => [0.06 + v * (1.75 - 0.42 * (1 - Math.abs(u - 0.5) * 2) * v), ALTO - 0.15 - u * 1.15, 0]);
const aro = new THREE.RingGeometry(3.15, 3.4, 56).rotateX(-Math.PI / 2);

/** Un pendón para tomar: la tela y el aro del piso toman el color de quien lo tiene. */
export class Pendon {
  readonly objeto = new THREE.Group();
  private readonly tela: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly aro: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly quieta: Float32Array;
  private readonly va = new THREE.Color();
  private t = Math.random() * 9;
  constructor(private j: Juego, readonly pos: Readonly<Vec3>, private colores: readonly [Color, Color], conAro = true) {
    this.tela = new THREE.Mesh(tela(), new THREE.MeshLambertMaterial({ color: NADIE, side: THREE.DoubleSide }));
    this.quieta = Float32Array.from(this.tela.geometry.getAttribute('position').array);
    this.aro = new THREE.Mesh(aro, new THREE.MeshBasicMaterial({ color: NADIE, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    this.aro.position.y = 0.06; this.aro.visible = conAro;
    this.objeto.add(new THREE.Mesh(de('palo', palo), material), this.tela, this.aro);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    j.render.objetos.add(this.objeto);
  }
  /** `k` va de −1 a 1. Cuanto más tomado está, más arriba va la tela. */
  actualizar(k: number, dt: number): void {
    this.t += dt;
    const p = this.tela.geometry.getAttribute('position') as THREE.BufferAttribute, q = this.quieta;
    for (let i = 0; i < p.count; i++) { const x = q[i * 3]!; p.setZ(i, Math.sin(x * 3.4 - this.t * 4.2 + q[i * 3 + 1]! * 0.8) * 0.13 * Math.min(1, x)); }
    p.needsUpdate = true;
    this.tela.geometry.computeVertexNormals();
    this.va.set(NADIE).lerp(new THREE.Color(this.colores[k < 0 ? 0 : 1]), Math.min(1, Math.abs(k) * 1.15));
    const s = 1 - Math.exp(-dt * 6);
    this.tela.material.color.lerp(this.va, s); this.aro.material.color.lerp(this.va, s);
    this.tela.position.y += ((Math.abs(k) - 1) * 1.7 - this.tela.position.y) * s;
  }
  liberar(): void { this.j.render.objetos.remove(this.objeto); this.tela.geometry.dispose(); this.tela.material.dispose(); this.aro.material.dispose(); }
}

/** Una carpa redonda a rayas, con la entrada hacia +z y un banderín. */
const carpa = (color: Color) => {
  const raya = (x: number, z: number) => (Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 16) % 2 ? color : CREMA), R = 1.45;
  return unir(
    // La pared deja un hueco para entrar.
    piel(paño(6, 60, (u, v) => { const a = Math.PI / 2 + 0.36 + v * (Math.PI * 2 - 0.72), r = R + u * 0.12 + Math.sin(a * 16) * 0.018; return [Math.cos(a) * r, 1.5 - u * 1.5, Math.sin(a) * r]; }), (x, _y, z) => raya(x, z), 0.05),
    piel(paño(14, 64, (u, v) => { const a = v * Math.PI * 2, r = 0.05 + (R + 0.18) * u ** 1.25; return [Math.cos(a) * r, 2.75 - u * 1.25 - (u > 0.98 ? 0.02 : 0), Math.sin(a) * r]; }), (x, _y, z) => raya(x, z), 0.05),
    ...vuelta(16, (c, s, _a, i) => pieza(bola(0.075, 8), i % 2 ? color : CREMA, [c * (R + 0.2), 1.43, s * (R + 0.2)], [1, 1.35, 1])),
    pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 8), MADERA, [0, 3.05, 0]), piel(paño(4, 8, (u, v) => [v * 0.6, 3.4 - u * 0.34 * (1 - v * 0.75) - v * 0.05, Math.sin(v * 5) * 0.05]), () => color, 0.05),
    ...[0.5, 2.1, 3.6, 5.2].map((a) => pieza(tubo([[Math.cos(a) * 1.62, 1.45, Math.sin(a) * 1.62], [Math.cos(a) * 2.25, 0.02, Math.sin(a) * 2.25]] as Tres[], 0.014), '#d8c9a8', [0, 0, 0])),
  );
};
export class Carpa {
  private readonly malla: THREE.Mesh;
  /** `mira` es para dónde queda la entrada. */
  constructor(private j: Juego, pos: Readonly<Vec3>, mira: Readonly<Vec3>, color: Color) {
    this.malla = new THREE.Mesh(de(`carpa${color}`, () => carpa(color)), material);
    this.malla.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    this.malla.rotation.y = Math.atan2(mira[0] - pos[0], mira[2] - pos[2]);
    j.render.objetos.add(this.malla);
  }
  liberar(): void { this.j.render.objetos.remove(this.malla); }
}
const vara = (color: Color) => unir(pieza(new THREE.CylinderGeometry(0.026, 0.03, 0.72, 8), MADERA, [0, 0.3, 0]), pieza(new THREE.CapsuleGeometry(0.085, 0.2, 5, 12), CREMA, [0, 0.76, 0]), ...[0.68, 0.84].map((y) => pieza(new THREE.TorusGeometry(0.088, 0.017, 6, 16), color, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])));
/** Un garrote de almohadón, con los colores de cada lado. */
export const almohadon = (color: Color): THREE.Mesh => new THREE.Mesh(de(`vara${color}`, () => vara(color)), material);
