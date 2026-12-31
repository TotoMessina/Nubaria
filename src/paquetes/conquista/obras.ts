import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Color, Vec3 } from '../../motor/tipos';
import { paño, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, unir, vuelta } from '../../render/piezas';
import type { Obra } from './propio';

const MADERA: Color = '#7a5638', OSCURA: Color = '#5f4329', CREMA: Color = '#efe4cc', material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), palo = (r: number, h: number) => new THREE.CylinderGeometry(r * 0.85, r, h, 9);
const HECHAS: Record<Obra, (c: Color) => THREE.BufferGeometry> = {
  // Cuatro patas cruzadas, un balcón con baranda y un techito.
  torre: (c) => unir(
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [pieza(palo(0.09, 4.4), MADERA, [x! * 0.62, 2.2, z! * 0.62]), pieza(bola(0.16, 8), '#8f8b86', [x! * 0.62, 0.05, z! * 0.62], [1, 0.6, 1])]),
    ...[0.9, 1.9].flatMap((y) => [-0.62, 0.62].flatMap((d) => [pieza(caja(1.4, 0.09, 0.07), OSCURA, [0, y, d], [1, 1, 1], [0, 0, d > 0 ? 0.35 : -0.35]), pieza(caja(0.07, 0.09, 1.4), OSCURA, [d, y, 0], [1, 1, 1], [d > 0 ? 0.35 : -0.35, 0, 0])])),
    pieza(caja(1.75, 0.13, 1.75), '#94693f', [0, 2.75, 0]), ...[-0.82, 0.82].flatMap((d) => [pieza(caja(1.72, 0.1, 0.08), OSCURA, [0, 3.35, d]), pieza(caja(0.08, 0.1, 1.72), OSCURA, [d, 3.35, 0]), pieza(caja(1.6, 0.42, 0.03), c, [0, 3.06, d]), pieza(caja(0.03, 0.42, 1.6), c, [d, 3.06, 0])]),
    pieza(new THREE.ConeGeometry(1.35, 0.95, 4).rotateY(Math.PI / 4), c, [0, 4.85, 0]), pieza(bola(0.1, 10), '#e0b24a', [0, 5.36, 0]),
  ),
  // Un mostrador con toldo a rayas, canastos y rollos de tela.
  mercado: (c) => unir(
    ...[[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]].map(([x, z]) => pieza(palo(0.055, 2.1), MADERA, [x!, 1.05, z!])),
    pieza(caja(2.1, 0.09, 0.7), '#94693f', [0, 0.86, 0.35]), pieza(caja(2, 0.76, 0.06), OSCURA, [0, 0.44, 0.66]),
    piel(paño(6, 24, (u, v) => [(v - 0.5) * 2.5, 2.32 - u * 0.5 + Math.sin(u * Math.PI) * 0.09, -0.75 + u * 1.75]), (x) => (Math.floor((x + 9) * 3.2) % 2 ? c : CREMA), 0.05),
    ...[-0.7, 0, 0.7].flatMap((x, i) => [pieza(new THREE.CylinderGeometry(0.2, 0.15, 0.17, 14), '#b98d55', [x, 0.99, 0.36]), ...vuelta(5, (a, b) => pieza(bola(0.068, 8), (['#c9463d', '#e0b24a', '#7f9f3f'] as const)[i]!, [x + a * 0.1, 1.1, 0.36 + b * 0.1]))]),
    ...[0, 1, 2].map((i) => pieza(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 12), ([c, CREMA, '#a04ca8'] as const)[i]!, [-0.35 + i * 0.27, 0.12 + (i === 1 ? 0.18 : 0), -0.35], [1, 1, 1], [Math.PI / 2, 0, 0])),
  ),
  // Dos muñecos de trapo y un soporte con garrotes de almohadón.
  cuartel: (c) => unir(
    ...[-0.85, 0.35].flatMap((x, i) => [pieza(palo(0.06, 1.7), MADERA, [x, 0.85, 0]), pieza(caja(0.95, 0.08, 0.08), MADERA, [x, 1.22, 0], [1, 1, 1], [0, 0, i ? 0.08 : -0.06]), pieza(new THREE.CapsuleGeometry(0.2, 0.34, 6, 14), '#cbb98f', [x, 1.08, 0]), pieza(bola(0.17, 14), CREMA, [x, 1.66, 0]), pieza(new THREE.TorusGeometry(0.205, 0.028, 6, 20), c, [x, 1.12, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), ...[-0.05, 0.05].map((d) => pieza(bola(0.022, 6), '#3a2a22', [x + d, 1.69, 0.155]))]),
    ...[1, 1.7].map((x) => pieza(palo(0.05, 1), OSCURA, [x, 0.5, 0.1])), pieza(caja(0.85, 0.07, 0.07), OSCURA, [1.35, 0.92, 0.1]),
    ...[1.12, 1.35, 1.58].flatMap((x, i) => [pieza(palo(0.026, 0.8), MADERA, [x, 0.45, 0.2], [1, 1, 1], [-0.2, 0, 0]), pieza(new THREE.CapsuleGeometry(0.075, 0.2, 5, 10), i % 2 ? c : CREMA, [x, 0.98, 0.1], [1, 1, 1], [-0.2, 0, 0])]),
  ),
};
const hechas = new Map<string, THREE.BufferGeometry>();
/** Lo que se levantó en una comarca, al lado de su pendón. Es de adorno: se pasa por el medio. */
export class DibujoObra {
  readonly malla: THREE.Mesh;
  constructor(private j: Juego, o: Obra, pos: Readonly<Vec3>, rumbo: number, color: Color) {
    const k = `${o}${color}`, g = hechas.get(k) ?? HECHAS[o](color);
    hechas.set(k, g);
    this.malla = new THREE.Mesh(g, material);
    this.malla.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5); this.malla.rotation.y = rumbo;
    j.render.objetos.add(this.malla);
  }
  liberar(): void { this.j.render.objetos.remove(this.malla); }
}
