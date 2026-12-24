import * as THREE from 'three';
import { LADOS } from '../../motor/canales';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import { salida, type Puesta } from './bombas';
import { balde } from './modelos';

const PIEDRA: Color = '#8b8e90', PIEDRA2: Color = '#6e7073', MADERA: Color = '#a5764a', OSCURA: Color = '#6d4a2e', HIERRO: Color = '#4a5a55', NEGRO: Color = '#3c3e44', CHAPA: Color = '#b4bcc0', AGUA: Color = '#3f86a0', BARRO: Color = '#b06a48';
type G = THREE.BufferGeometry;
const c = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), color, pos, [1, 1, 1], giro);
const cil = (r: number, l: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], arriba = r, lados = 10): G => pieza(new THREE.CylinderGeometry(arriba, r, l, lados), color, pos, [1, 1, 1], giro);

/** Brocal de piedra. `lleno`: se ve el agua. `techo`: con el torno y el tejadito, si no tiene nada encima. */
export const pozo = (lleno: boolean, techo: boolean): G => unir(
  pieza(torno([[0.3, 0], [0.49, 0], [0.47, 0.72], [0.3, 0.72], [0.3, 0]], 12), PIEDRA2, [0, 0, 0]),
  ...vuelta(10, (co, s, a, i) => c([0.13, 0.1 + (i % 2) * 0.012, 0.25], PIEDRA, [co * 0.405, 0.76, s * 0.405], [0, -a, 0])),
  ...vuelta(8, (co, s, a) => c([0.03, 0.2, 0.27], PIEDRA, [co * 0.475, 0.32, s * 0.475], [0, -a, 0])),
  pieza(new THREE.CircleGeometry(0.31, 14), lleno ? AGUA : '#2b2622', [0, lleno ? 0.5 : 0.04, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]),
  ...(techo ? [
    ...[-0.42, 0.42].map((x) => c([0.09, 1.15, 0.09], OSCURA, [x, 1.3, 0])), cil(0.055, 0.86, MADERA, [0, 1.42, 0], [0, 0, Math.PI / 2]), cil(0.09, 0.3, '#cdb98c', [0, 1.42, 0], [0, 0, Math.PI / 2]),
    c([0.03, 0.2, 0.03], NEGRO, [0.5, 1.34, 0]), c([0.1, 0.03, 0.03], NEGRO, [0.54, 1.25, 0]), c([0.018, 0.34, 0.018], '#cdb98c', [0, 1.24, 0.07]),
    ...[-1, 1].map((k) => c([1.1, 0.05, 0.56], MADERA, [0, 1.95, k * 0.23], [k * 0.6, 0, 0])), c([1.12, 0.06, 0.08], OSCURA, [0, 2.11, 0]), balde().scale(0.8, 0.8, 0.8).translate(0, 0.92, 0.07),
  ] : []),
);
export const cano = (): G => unir(cil(0.13, 1, BARRO, [0, 0.5, 0]), ...[0.06, 0.94].map((y) => cil(0.18, 0.12, '#8f5140', [0, y, 0])));
/** Pico por el que cae el agua, hacia +z. */
const pico = (y: number, color: Color): G => pieza(tubo([[0, y, 0.05], [0, y + 0.03, 0.25], [0, y - 0.01, 0.4], [0, y - 0.08, 0.45]], 0.055), color, [0, 0, 0]);
export const bomba = (): G => unir(
  c([0.86, 0.12, 0.86], PIEDRA, [0, 0.06, 0]), cil(0.17, 0.06, NEGRO, [0, 0.15, 0]), cil(0.12, 1.05, HIERRO, [0, 0.68, 0], [0, 0, 0], 0.105), ...[0.45, 1.18].map((y) => cil(0.15, 0.06, NEGRO, [0, y, 0])),
  cil(0.13, 0.16, HIERRO, [0, 1.28, 0], [0, 0, 0], 0.03), pico(1.02, HIERRO), c([0.05, 0.2, 0.12], NEGRO, [0, 1.3, -0.12]),
);
/** Alto del eje de las aspas. */
const EJE = 3.35;
/** Molino de campo: una torre de cuatro patas sobre la bomba. */
export const torre = (): G => {
  const lado = (y: number) => 0.44 - y * 0.115, patas = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
  return unir(
    c([0.9, 0.1, 0.9], PIEDRA, [0, 0.05, 0]), cil(0.13, 0.95, HIERRO, [0, 0.55, 0]), cil(0.16, 0.06, NEGRO, [0, 1.02, 0]), pico(1.02, HIERRO), cil(0.025, 2.2, NEGRO, [0, 2.1, 0], [0, 0, 0], 0.025, 6),
    ...patas.map(([a, b]) => pieza(tubo([[a * lado(0), 0.05, b * lado(0)], [a * lado(1.6), 1.6, b * lado(1.6)], [a * lado(3.15), 3.15, b * lado(3.15)]], 0.035, 1, 2, 5), OSCURA, [0, 0, 0])),
    ...[1.25, 2.1, 2.85].flatMap((y) => [0, 1, 2, 3].map((k) => { const a = (k * Math.PI) / 2, l = lado(y); return c([l * 2, 0.04, 0.03], MADERA, [Math.sin(a) * l, y, Math.cos(a) * l], [0, a, 0]); })),
    c([0.34, 0.05, 0.34], OSCURA, [0, 3.15, 0]),
  );
};
/** Lo que gira con el viento: la caja y la cola, que apunta hacia -z. */
const cabeza = (): G => unir(c([0.14, 0.16, 0.3], NEGRO, [0, 0, 0]), c([0.03, 0.03, 0.8], OSCURA, [0, 0, -0.5]), c([0.02, 0.36, 0.42], CHAPA, [0, 0.03, -0.95]), c([0.026, 0.07, 0.42], '#b0503e', [0, 0.03, -0.95]));
const aspas = (): G => unir(cil(0.07, 0.1, NEGRO, [0, 0, 0], [Math.PI / 2, 0, 0]), ...vuelta(12, (co, s, a) => c([0.5, 0.15, 0.015], CHAPA, [co * 0.56, s * 0.56, 0], [0.5, 0, a])), ...vuelta(12, (co, s, a) => c([0.03, 0.27, 0.025], NEGRO, [co * 0.5, s * 0.5, 0], [0, 0, a])), ...vuelta(4, (co, s, a) => c([0.5, 0.03, 0.03], NEGRO, [co * 0.28, s * 0.28, 0], [0, 0, a])));
/** Gira sobre su punta, hacia -z. */
const palanca = (): G => pieza(tubo([[0, 0, 0.1], [0, 0.03, -0.2], [0, -0.1, -0.55]], 0.028), NEGRO, [0, 0, 0]);
const chorro = (): G => cil(0.05, 0.36, '#6fb3c8', [0, -0.18, 0], [0, 0, 0], 0.038, 7);

const chica = (g: G, k: number, alto: number): G => g.translate(0, -alto, 0).scale(k, k, k);
export const chicas = {
  pozo: () => chica(pozo(true, true), 0.19, 1.05), cano: () => chica(cano(), 0.3, 0.5), bomba: () => chica(unir(bomba(), palanca().translate(0, 1.36, -0.12)), 0.24, 0.68).rotateY(0.9),
  molino: () => chica(unir(torre(), cabeza().translate(0, EJE, 0), aspas().translate(0, EJE, 0.2)), 0.1, 2),
};

const formas = { cabeza, aspas, palanca, chorro };
type Movil = keyof typeof formas;
export const movil = (k: Movil): G => formas[k]();
/** Los modelos miran a +z. */
export const miraA = (m: Mundo, pos: Readonly<Vec3>): number => { const k = salida(m, pos); return k < 0 ? 0 : Math.atan2(LADOS[k]![0], LADOS[k]![1]); };

/** Metros a los que se las ve moverse. */
const LEJOS = 70;
/** Todas las partes iguales van en una sola llamada. */
export class DibujoBombas {
  readonly objeto = new THREE.Group();
  private mallas = new Map<Movil, THREE.InstancedMesh>();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private fase = 0;
  private rumbo = 0;

  actualizar(j: Juego, dt: number, puestas: Iterable<Puesta>): void {
    const [px, , pz] = j.jugador.pos, [vx, , vz] = j.jugador.viento, sopla = Math.hypot(vx, vz), lugares: Record<Movil, THREE.Matrix4[]> = { cabeza: [], aspas: [], palanca: [], chorro: [] }, hasta = Math.min(LEJOS, j.visibilidad);
    this.fase += dt;
    // Las aspas dan la cara al viento, y la cabeza tarda en acomodarse.
    if (sopla > 0.2) { const d = Math.atan2(-vx, -vz) - this.rumbo; this.rumbo += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 0.6); }
    const mat = (x: number, y: number, z: number, giro = 0) => new THREE.Matrix4().makeRotationY(giro).setPosition(x, y, z), parte = new THREE.Matrix4();
    for (const p of puestas) {
      const x = p.pos[0] + 0.5, y = p.pos[1], z = p.pos[2] + 0.5;
      if (Math.hypot(x - px, z - pz) > hasta) continue;
      const giro = miraA(j.mundo, p.pos);
      if (p.molino) {
        lugares.cabeza.push(mat(x, y + EJE, z, this.rumbo));
        lugares.aspas.push(mat(x, y + EJE, z, this.rumbo).multiply(parte.makeTranslation(0, 0, 0.2)).multiply(new THREE.Matrix4().makeRotationZ(p.anda ? this.fase * 2.2 + p.pos[0] : 0)));
      } else lugares.palanca.push(mat(x, y, z, giro).multiply(parte.makeTranslation(0, 1.36, -0.12)).multiply(new THREE.Matrix4().makeRotationX(p.anda ? Math.sin(this.fase * 4) * 0.4 : 0.25)));
      if (p.anda && salida(j.mundo, p.pos) >= 0) lugares.chorro.push(mat(x, y, z, giro).multiply(parte.makeTranslation(0, 0.95, 0.46)));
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
    nueva.castShadow = nueva.receiveShadow = k !== 'chorro';
    if (vieja) { this.objeto.remove(vieja); vieja.dispose(); }
    this.objeto.add(nueva);
    this.mallas.set(k, nueva);
    return nueva;
  }
}
