import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { pieza, unir, type Tres } from '../../render/piezas';
import type { Grua } from './grua';

const MADERA: Color = '#a5764a', OSCURA: Color = '#6d4a2e', PIEDRA: Color = '#85878b', NEGRO: Color = '#3c3e44', SOGA: Color = '#cdb98c';
const c = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(new THREE.BoxGeometry(...tam), color, pos, [1, 1, 1], giro);
const cil = (r: number, l: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(new THREE.CylinderGeometry(r, r, l, 10), color, pos, [1, 1, 1], giro);
/** Alto del brazo. */
const ALTO = 2.25;

/** El pie, con un cajón. La chapa de adelante dice qué hace: verde carga y naranja descarga. */
export const pie = (descarga: boolean): THREE.BufferGeometry => unir(
  c([1, 0.16, 1], PIEDRA, [0, 0.08, 0]), c([0.86, 0.5, 0.86], MADERA, [0, 0.41, 0]),
  ...[-0.42, 0.42].flatMap((x) => [-0.42, 0.42].map((z) => c([0.12, 0.6, 0.12], OSCURA, [x, 0.44, z]))),
  ...[0, 1, 2, 3].map((k) => { const a = (k * Math.PI) / 2; return c([0.34, 0.2, 0.03], descarga ? '#d98a3c' : '#5f9e54', [Math.sin(a) * 0.44, 0.42, Math.cos(a) * 0.44], [0, a, 0]); }),
  c([0.92, 0.06, 0.92], OSCURA, [0, 0.7, 0]), cil(0.1, 1.2, OSCURA, [0, 1.3, 0]), cil(0.14, 0.1, NEGRO, [0, 0.78, 0]),
);
/** Gira sobre el pie y apunta hacia +z. */
const brazo = () => unir(
  cil(0.13, 0.36, NEGRO, [0, ALTO - 0.22, 0]), c([0.13, 0.13, 2.9], MADERA, [0, ALTO, 0.75]), c([0.09, 0.09, 1.25], OSCURA, [0, ALTO - 0.4, 0.45], [-0.62, 0, 0]),
  c([0.3, 0.26, 0.34], PIEDRA, [0, ALTO - 0.06, -0.62]), cil(0.08, 0.2, NEGRO, [0, ALTO, 2.12], [0, 0, Math.PI / 2]),
);
const soga = () => c([0.025, 1, 0.025], SOGA, [0, -0.5, 0]);
const gancho = () => unir(c([0.1, 0.1, 0.1], NEGRO, [0, 0.02, 0]), c([0.05, 0.16, 0.05], NEGRO, [0, -0.08, 0]), c([0.14, 0.04, 0.05], NEGRO, [0.04, -0.16, 0]));
const bulto = () => unir(c([0.42, 0.34, 0.42], MADERA, [0, -0.36, 0]), ...[-0.2, 0.2].map((x) => c([0.05, 0.37, 0.45], OSCURA, [x, -0.36, 0])), c([0.03, 0.2, 0.46], SOGA, [0, -0.2, 0], [0.5, 0, 0]));

export const chica = (): THREE.BufferGeometry => unir(pie(false), brazo(), soga().scale(1, 0.7, 1).translate(0, ALTO, 1.7), gancho().translate(0, ALTO - 0.7, 1.7)).translate(0, -1.2, -0.5).scale(0.14, 0.14, 0.14).rotateY(Math.PI / 2 - 0.3);

const formas = { brazo, soga, gancho, bulto }, hechas = new Map<string, THREE.BufferGeometry>();
export const forma = (k: keyof typeof formas): THREE.BufferGeometry => { let g = hechas.get(k); if (!g) hechas.set(k, (g = formas[k]())); return g; };
let material: THREE.Material | undefined;
const suave = (x: number) => x * x * (3 - 2 * x);

export class DibujoGrua {
  readonly objeto = new THREE.Group();
  private soga: THREE.Mesh;
  private gancho: THREE.Mesh;
  private bulto: THREE.Mesh;
  /** Hacia dónde está el bote y a cuántos metros: queda como estaba cuando se va. */
  private hacia = 0;
  private largo = 1.6;
  private hondo = 1.3;

  constructor() {
    material ??= materialModelo({ vertexColors: true, side: THREE.DoubleSide });
    const sumar = (k: keyof typeof formas) => { const x = new THREE.Mesh(forma(k), material); x.castShadow = x.receiveShadow = true; this.objeto.add(x); return x; };
    sumar('brazo');
    this.soga = sumar('soga'); this.gancho = sumar('gancho'); this.bulto = sumar('bulto');
  }
  actualizar(g: Grua): void {
    if (g.bote) {
      const [x, y, z] = g.bote.punto(0.33, 0.45), dx = x - g.pos[0] - 0.5, dz = z - g.pos[2] - 0.5;
      this.hacia = Math.atan2(dx, dz);
      this.largo = Math.max(0.7, Math.min(2.1, Math.hypot(dx, dz)));
      this.hondo = Math.max(0.3, g.pos[1] + ALTO - y - 0.5);
    }
    // Va, baja sobre el bote, y vuelve a descansar arriba de su cajón.
    const ida = suave(1 - Math.abs(g.ciclo * 2 - 1)), baja = Math.max(0, ida * 2 - 1), r = 0.75 + (this.largo - 0.75) * ida, l = 0.35 + (1 - ida) * 0.35 + (this.hondo - 0.35) * baja;
    this.objeto.position.set(g.pos[0] + 0.5, g.pos[1], g.pos[2] + 0.5);
    this.objeto.rotation.y = this.hacia + 2.2 * (1 - ida);
    this.soga.position.set(0, ALTO, r);
    this.soga.scale.y = l;
    this.gancho.position.set(0, ALTO - l, r);
    this.bulto.position.copy(this.gancho.position);
    this.bulto.visible = !!g.lleva;
  }
}
