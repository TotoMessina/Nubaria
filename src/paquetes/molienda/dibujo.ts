import * as THREE from 'three';
import { LADOS } from '../../motor/canales';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, torno, unir, vuelta, type Tres } from '../../render/piezas';
import { corriente, type Corre, type Obra, type Oficio } from './obra';

const PIEDRA: Color = '#8b8e90', PIEDRA2: Color = '#6e7073', MADERA: Color = '#a5764a', OSCURA: Color = '#6d4a2e', NEGRO: Color = '#3c3e44', LONA: Color = '#e6dcc2', AGUA: Color = '#3f86a0';
type G = THREE.BufferGeometry;
const c = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), color, pos, [1, 1, 1], giro);
const cil = (r: number, l: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], arriba = r, lados = 14): G => pieza(new THREE.CylinderGeometry(arriba, r, l, lados), color, pos, [1, 1, 1], giro);
const ACOSTADO: Tres = [Math.PI / 2, 0, 0], DE_LADO: Tres = [0, 0, Math.PI / 2];

/** Base de piedra y, arriba, la solera donde gira la piedra. Por el pico del frente sale la harina a una bolsa. */
const molino = (): G => unir(
  cil(0.49, 0.42, PIEDRA2, [0, 0.21, 0]), ...vuelta(9, (co, s, a, i) => c([0.05, 0.15, 0.28], PIEDRA, [co * 0.47, 0.12 + (i % 2) * 0.17, s * 0.47], [0, -a, 0])),
  cil(0.46, 0.06, MADERA, [0, 0.45, 0]), cil(0.37, 0.16, PIEDRA, [0, 0.55, 0]), ...[-0.4, 0.4].map((x) => c([0.07, 0.85, 0.07], OSCURA, [x, 0.88, 0])), c([0.9, 0.08, 0.1], OSCURA, [0, 1.32, 0]),
  pieza(new THREE.CylinderGeometry(0.25, 0.07, 0.3, 4, 1, true), MADERA, [0, 1.12, 0], [1, 1, 1], [0, Math.PI / 4, 0]), c([0.18, 0.05, 0.2], MADERA, [0, 0.47, -0.45], [0.4, 0, 0]),
  pieza(bola(0.13, 9), LONA, [0.3, 0.6, -0.33], [0.9, 1.1, 0.9]), c([0.06, 0.05, 0.06], '#b98b52', [0.3, 0.75, -0.33]),
);
/** Una batea con agua y dos caballetes que sostienen el tambor. */
const lavadora = (): G => unir(
  ...[-0.42, 0.42].flatMap((x) => [-0.36, 0.36].map((z) => c([0.1, 0.2, 0.1], OSCURA, [x, 0.1, z]))), c([0.96, 0.06, 0.86], OSCURA, [0, 0.2, 0]),
  ...[-0.4, 0.4].map((z) => c([0.96, 0.32, 0.06], MADERA, [0, 0.38, z])), ...[-0.45, 0.45].map((x) => c([0.06, 0.32, 0.8], MADERA, [x, 0.38, 0])), c([0.84, 0.02, 0.74], AGUA, [0, 0.44, 0]),
  ...[-0.45, 0.45].map((x) => c([0.07, 0.5, 0.1], OSCURA, [x, 0.74, 0])), c([0.24, 0.1, 0.22], '#b0826a', [0.2, 0.42, -0.24], [0, 0.5, 0.2]),
);
export const quietas: Record<Oficio, () => G> = { lavadora, molino };

/** Gira alrededor de z. */
const rueda = (): G => unir(
  ...[-0.1, 0.1].map((z) => pieza(new THREE.TorusGeometry(0.42, 0.028, 5, 20), OSCURA, [0, 0, z])), ...vuelta(4, (co, s, a) => c([0.42, 0.05, 0.05], OSCURA, [co * 0.21, s * 0.21, 0], [0, 0, a])),
  ...vuelta(10, (co, s, a) => c([0.17, 0.025, 0.24], MADERA, [co * 0.43, s * 0.43, 0], [0, 0, a])), cil(0.07, 0.3, NEGRO, [0, 0, 0], ACOSTADO), cil(0.035, 0.7, NEGRO, [0, 0, -0.4], ACOSTADO),
);
/** Gira alrededor de y. */
const muela = (): G => unir(cil(0.36, 0.15, PIEDRA, [0, 0, 0]), cil(0.1, 0.03, NEGRO, [0, 0.08, 0]), ...vuelta(6, (co, s, a) => c([0.24, 0.015, 0.03], PIEDRA2, [co * 0.23, 0.078, s * 0.23], [0, -a, 0])), cil(0.025, 0.5, NEGRO, [0, 0.3, 0], [0, 0, 0], 0.025, 6));
/** Gira alrededor de x. */
const tambor = (): G => unir(
  pieza(torno([[0.24, -0.38], [0.27, -0.38], [0.27, -0.33], [0.24, -0.33], [0.24, -0.38]], 14), NEGRO, [0, 0, 0], [1, 1, 1], DE_LADO), pieza(torno([[0.24, 0.33], [0.27, 0.33], [0.27, 0.38], [0.24, 0.38], [0.24, 0.33]], 14), NEGRO, [0, 0, 0], [1, 1, 1], DE_LADO),
  ...vuelta(12, (co, s, a) => c([0.74, 0.035, 0.07], MADERA, [0, co * 0.245, s * 0.245], [Math.PI / 2 + a, 0, 0])), cil(0.03, 0.96, NEGRO, [0, 0, 0], DE_LADO, 0.03, 6), ...[-0.36, 0.36].flatMap((x) => [0, Math.PI / 2].map((a) => c([0.03, 0.5, 0.04], OSCURA, [x, 0, 0], [a, 0, 0]))),
);
const formas = { rueda, muela, tambor };
type Movil = keyof typeof formas;
export const movil = (k: Movil): G => formas[k]();
const ALTO_MUELA = 0.71, ALTO_TAMBOR = 0.86;
/** Centro de la rueda, por fuera del bloque: a la altura del agua, o más abajo si el canal va a ras del suelo. */
const RUEDA = { z: 0.77, alto: 0.98, hondo: 0.04 };

const chica = (g: G, k: number, alto: number): G => g.translate(0, -alto, 0).scale(k, k, k).rotateY(2.5);
export const chicas: Record<Oficio, () => G> = {
  molino: () => chica(unir(molino(), muela().translate(0, ALTO_MUELA, 0), rueda().translate(0, 0.6, 0.65)), 0.22, 0.68), lavadora: () => chica(unir(lavadora(), tambor().translate(0, ALTO_TAMBOR, 0), rueda().translate(0, 0.6, 0.65)), 0.24, 0.58),
};
const mineral = (color: Color): G => unir(...([[0, 0, 0, 0.12], [0.12, -0.03, 0.05, 0.085], [-0.1, -0.03, 0.07, 0.09], [0.02, -0.04, -0.12, 0.08]] as const).map(([x, y, z, r]) => pieza(new THREE.IcosahedronGeometry(r, 0), color, [x, y, z])));
export const cosas = {
  hierro: () => mineral('#d9b8a6'), cobre: () => mineral('#e39058'),
  harina: () => unir(pieza(torno([[0, -0.15], [0.12, -0.15], [0.145, -0.08], [0.13, 0.06], [0.075, 0.12], [0.06, 0.13]], 14), LONA, [0, 0, 0]), pieza(bola(0.075, 9), '#fbf8ef', [0, 0.125, 0], [1, 0.45, 1]), cil(0.082, 0.02, '#b98b52', [0, 0.1, 0])),
};

/** Mira hacia el agua que la mueve. Los modelos tienen la rueda en +z. */
export const miraA = (m: Mundo, pos: Readonly<Vec3>): number => { const q = corriente(m, pos); return q ? angulo(q) : 0; };
const angulo = ({ lado }: Corre): number => Math.atan2(LADOS[lado]![0], LADOS[lado]![1]);

/** Metros a los que se las ve moverse. */
const LEJOS = 60;
/** Todas las partes iguales van en una sola llamada. */
export class DibujoObras {
  readonly objeto = new THREE.Group();
  private mallas = new Map<Movil, THREE.InstancedMesh>();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private fase = 0;

  actualizar(j: Juego, dt: number, obras: Iterable<{ o: Obra; corre: Corre | null; giro: number }>): void {
    const [px, , pz] = j.jugador.pos, lugares: Record<Movil, THREE.Matrix4[]> = { rueda: [], muela: [], tambor: [] }, hasta = Math.min(LEJOS, j.visibilidad), M = () => new THREE.Matrix4();
    this.fase += dt;
    for (const v of obras) {
      const { o, corre } = v, x = o.pos[0] + 0.5, y = o.pos[1], z = o.pos[2] + 0.5;
      if (Math.hypot(x - px, z - pz) > hasta) continue;
      const mira = corre ? angulo(corre) : 0, base = (a: number, b: number, d: number) => M().makeRotationY(mira).setPosition(x, y, z).multiply(M().makeTranslation(a, b, d));
      if (o.anda) v.giro += dt * 2.4;
      // Las paletas de abajo van con el agua.
      const s = corre && corre.hacia[0] * Math.cos(mira) - corre.hacia[2] * Math.sin(mira) < 0 ? -1 : 1;
      lugares.rueda.push(base(0, corre?.hondo ? RUEDA.hondo : RUEDA.alto, RUEDA.z).multiply(M().makeRotationZ(corre ? this.fase * 1.6 * s : 0)));
      if (o.oficio === 'molino') lugares.muela.push(base(0, ALTO_MUELA, 0).multiply(M().makeRotationY(v.giro)));
      else lugares.tambor.push(base(0, ALTO_TAMBOR, 0).multiply(M().makeRotationX(v.giro)));
    }
    for (const k of Object.keys(formas) as Movil[]) {
      const l = lugares[k];
      if (!l.length) { const v = this.mallas.get(k); if (v) v.count = 0; continue; }
      const malla = this.malla(k, l.length);
      l.forEach((q, i) => malla.setMatrixAt(i, q));
      malla.count = l.length;
      malla.instanceMatrix.needsUpdate = true;
    }
  }
  private malla(k: Movil, hacen: number): THREE.InstancedMesh {
    const vieja = this.mallas.get(k);
    if (vieja && vieja.instanceMatrix.count >= hacen) return vieja;
    const nueva = new THREE.InstancedMesh(vieja?.geometry ?? movil(k), this.material, Math.max(8, hacen * 2));
    nueva.frustumCulled = false;
    nueva.castShadow = nueva.receiveShadow = true;
    if (vieja) { this.objeto.remove(vieja); vieja.dispose(); }
    this.objeto.add(nueva);
    this.mallas.set(k, nueva);
    return nueva;
  }
}
