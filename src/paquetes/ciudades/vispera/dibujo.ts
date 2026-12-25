import * as THREE from 'three';
import type { Color, Vec3 } from '../../../motor/tipos';
import { bola, pieza, tallada, torno, unir, vuelta, type Tres } from '../../../render/piezas';
import { materialModelo } from '../../../render/materiales';
import { materialVidrio, vidriar } from '../../../render/vidrio';
import { balsa, luzBalsa } from '../cerezos/modelos';

type G = THREE.BufferGeometry;
const MADERA = '#7a5236', OSCURA = '#53361f', ORO = '#d9b25a';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.006), color, pos, [1, 1, 1], giro);
const cil = (r: number, alto: number, color: Color, pos: Tres, r2 = r, lados = 18) => pieza(new THREE.CylinderGeometry(r2, r, alto, lados), color, pos);

/** Una mesa redonda con seis lugares. En cada uno, algo de una ciudad. */
export const mesa = (): G => {
  const cosas: G[][] = [
    // Prisma, volcán, cerezos, Escarcha, bosque y hongos.
    [pieza(new THREE.OctahedronGeometry(0.045), '#e9a9c0', [0, 0.05, 0])],
    [pieza(new THREE.TorusGeometry(0.035, 0.014, 6, 12), '#b5703f', [0, 0.02, 0], [1, 1, 1], [Math.PI / 2, 0, 0])],
    [cil(0.03, 0.07, '#f3e7d0', [0, 0.04, 0]), cil(0.034, 0.012, '#a8382e', [0, 0.08, 0])],
    [pieza(new THREE.ConeGeometry(0.034, 0.09, 6), '#a9d3e6', [0, 0.05, 0])],
    [pieza(bola(0.045, 8), '#5f8a45', [0, 0.035, 0], [1, 0.45, 0.6])],
    [cil(0.014, 0.05, '#efe3cf', [0, 0.03, 0]), pieza(bola(0.042, 9), '#b8475a', [0, 0.06, 0], [1, 0.6, 1])],
  ];
  return unir(
    cil(0.47, 0.06, MADERA, [0, 0.62, 0]), pieza(new THREE.TorusGeometry(0.465, 0.022, 6, 32), OSCURA, [0, 0.62, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(torno([[0, 0], [0.27, 0], [0.24, 0.06], [0.08, 0.13], [0.065, 0.4], [0.16, 0.59], [0, 0.6]], 14), OSCURA, [0, 0, 0]),
    // En el medio, un faro chiquito.
    cil(0.06, 0.12, '#efe6d6', [0, 0.71, 0], 0.045), cil(0.055, 0.014, '#a8382e', [0, 0.775, 0]), pieza(new THREE.ConeGeometry(0.05, 0.05, 10), '#a8382e', [0, 0.85, 0]),
    ...vuelta(6, (c, s, _a, i) => [cil(0.075, 0.01, '#ead9b8', [c * 0.33, 0.655, s * 0.33]), ...cosas[i]!.map((g) => g.translate(c * 0.33, 0.655, s * 0.33))]).flat(),
  );
};
export const luzMesa = (): G => vidriar(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 10), '#ffd98a', 0.95, 1.5).translate(0, 0.804, 0);

/** Cinco llaves en un aro, colgadas de un poste con un farol. */
const llave = (x: number, largo: number, giro: number): G[] => { const g = [pieza(new THREE.TorusGeometry(0.035, 0.011, 6, 12), ORO, [0, -0.04, 0]), caja([0.018, largo, 0.018], ORO, [0, -0.075 - largo / 2, 0]), caja([0.045, 0.016, 0.014], ORO, [0.024, -0.06 - largo, 0]), caja([0.035, 0.016, 0.014], ORO, [0.02, -0.02 - largo, 0])]; return g.map((k) => k.rotateZ(giro).translate(x, 0.66, 0.06)); };
export const llaves = (): G => unir(
  pieza(torno([[0, 0], [0.2, 0], [0.18, 0.05], [0.06, 0.09], [0, 0.09]], 12), '#8d9089', [0, 0, 0]), caja([0.06, 0.95, 0.06], OSCURA, [0, 0.5, 0]), caja([0.5, 0.05, 0.05], OSCURA, [0, 0.93, 0]), pieza(new THREE.TorusGeometry(0.1, 0.009, 6, 20), '#6d6a66', [0, 0.72, 0.05]),
  ...[-0.12, -0.06, 0, 0.06, 0.12].flatMap((x, i) => llave(x, 0.16 + (i % 3) * 0.03, x * 1.8)),
  ...[0.79, 0.62].map((y) => caja([0.12, 0.02, 0.12], '#a8382e', [0.21, y, 0])), caja([0.012, 0.12, 0.012], OSCURA, [0.21, 0.86, 0]),
);
export const luzLlaves = (): G => vidriar(new THREE.BoxGeometry(0.1, 0.15, 0.1), '#ffd98a', 0.93, 1.4).translate(0.21, 0.705, 0);
export const chico = (f: () => G, k: number, y: number) => (): G => f().translate(0, -y, 0).scale(k, k, k);

const CUANTOS = 72, SUBE = 1.1, ALTO = 34, ANCHO = 26;
/** Faroles de papel que suben de a muchos, para una sola noche. */
export class Suelta {
  readonly objeto = new THREE.Group();
  private mallas: THREE.InstancedMesh[];
  private madera = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
  private seg = 0;
  private m = new THREE.Matrix4();
  constructor([x, y, z]: Vec3) {
    this.mallas = [new THREE.InstancedMesh(balsa(), this.madera, CUANTOS), new THREE.InstancedMesh(luzBalsa(), materialVidrio(true), CUANTOS)];
    for (const k of this.mallas) { k.frustumCulled = false; this.objeto.add(k); }
    this.objeto.position.set(x + 0.5, y, z + 0.5);
    this.actualizar(0);
  }
  actualizar(dt: number): void {
    this.seg += dt;
    for (let i = 0; i < CUANTOS; i++) {
      // Salen de a poco, y cada uno da su propia vuelta.
      const t = this.seg - i * 0.45, a = i * 2.4 + t * 0.05, r = 2 + ((i * 37) % ANCHO) * Math.min(1, 0.2 + Math.max(0, t) * 0.05), h = 1 + (Math.max(0, t) * SUBE * (0.7 + ((i * 13) % 10) * 0.05)) % ALTO, k = t < 0 ? 0 : Math.min(1, t) * Math.min(1, (ALTO - h) / 4);
      this.m.makeRotationY(a * 2).scale(new THREE.Vector3(k, k, k)).setPosition(Math.cos(a) * r, h, Math.sin(a) * r);
      for (const x of this.mallas) x.setMatrixAt(i, this.m);
    }
    for (const x of this.mallas) x.instanceMatrix.needsUpdate = true;
  }
  borrar(): void { for (const x of this.mallas) { x.geometry.dispose(); x.dispose(); } this.madera.dispose(); this.objeto.removeFromParent(); }
}
