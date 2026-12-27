import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import type { Cual, Rodado } from './rodado';

type G = THREE.BufferGeometry;
/* Todos miran hacia −z, con las ruedas apoyadas en y = 0. */
const GOMA = '#26262b', METAL = '#b9bec6', CUERO = '#5b3b23', BRONCE = '#c0934a', OSCURO = '#3a3c44', TELA = '#efe6d2';
export const COLORES: readonly { nombre: string; color: Color }[] = [{ nombre: 'Rojo', color: '#c8452f' }, { nombre: 'Azul', color: '#2f6fa8' }, { nombre: 'Verde', color: '#3f8a56' }, { nombre: 'Amarillo', color: '#e0aa35' }, { nombre: 'Violeta', color: '#7d55a8' }, { nombre: 'Blanco', color: '#e8e4da' }];

/** Una rueda con su eje en el origen, a lo largo de x. */
const rueda = (r: number, grosor: number, rayos: number): G => unir(
  pieza(new THREE.TorusGeometry(r - grosor, grosor, 8, 26), GOMA, [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]),
  pieza(new THREE.TorusGeometry(r - grosor * 2, grosor * 0.35, 6, 24), METAL, [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]),
  ...vuelta(rayos, (_, __, a) => pieza(new THREE.CylinderGeometry(0.008, 0.008, r - grosor * 2, 5).translate(0, (r - grosor * 2) / 2, 0), METAL, [0, 0, 0], [1, 1, 1], [a, 0, 0])),
  pieza(new THREE.CylinderGeometry(grosor * 0.9, grosor * 0.9, grosor * 2.4, 10), METAL, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]),
);
const cano = (puntos: Tres[], radio: number, color: Color): G => pieza(tubo(puntos, radio, 1, 10, 7), color, [0, 0, 0]);
const manubrio = (y: number, z: number, medio: number): G[] => [
  cano([[-medio, y, z + 0.14], [-medio * 0.6, y + 0.02, z + 0.02], [0, y - 0.03, z], [medio * 0.6, y + 0.02, z + 0.02], [medio, y, z + 0.14]], 0.016, METAL),
  ...[-1, 1].map((l) => pieza(new THREE.CylinderGeometry(0.026, 0.026, 0.13, 8), CUERO, [l * medio, y, z + 0.17], [1, 1, 1], [Math.PI / 2, 0, 0])),
];
interface Partes { cuerpo: G; ruedas: { g: G; pos: Tres; r: number }[]; helice?: { g: G; pos: Tres } }

const PARTES: Record<Cual, (c: Color) => Partes> = {
  bicicleta: (c) => ({
    cuerpo: unir(
      cano([[0, 0.34, 0.5], [0, 0.36, 0.08]], 0.02, c), cano([[0, 0.36, 0.08], [0, 0.78, 0.22]], 0.024, c), cano([[0, 0.36, 0.08], [0, 0.8, -0.4]], 0.026, c),
      cano([[0, 0.72, 0.2], [0, 0.84, -0.38]], 0.024, c), cano([[0, 0.72, 0.2], [0, 0.34, 0.5]], 0.016, c),
      ...[-0.05, 0.05].map((x) => cano([[x, 0.34, -0.58], [x, 0.7, -0.45], [0, 1, -0.38]], 0.016, METAL)),
      pieza(bola(0.12, 12), CUERO, [0, 0.82, 0.24], [0.8, 0.35, 1.25]),
      ...manubrio(1.02, -0.36, 0.27),
      pieza(new THREE.TorusGeometry(0.09, 0.012, 6, 18), BRONCE, [0.04, 0.36, 0.08], [1, 1, 1], [0, Math.PI / 2, 0]),
      ...[-1, 1].map((l) => pieza(new THREE.BoxGeometry(0.09, 0.025, 0.07), OSCURO, [l * 0.11, 0.36 + l * 0.12, 0.08])),
      // Portaequipaje, donde va el pasajero.
      pieza(new THREE.BoxGeometry(0.2, 0.025, 0.4), CUERO, [0, 0.74, 0.6]), ...[-0.06, 0.06].map((x) => cano([[x, 0.73, 0.72], [x, 0.34, 0.5]], 0.01, METAL)),
      // Canasto y farol.
      ...[0, 1, 2].map((k) => pieza(new THREE.TorusGeometry(0.13 + k * 0.012, 0.012, 5, 18), '#b98d5c', [0, 0.76 + k * 0.075, -0.58], [1, 0.8, 1], [Math.PI / 2, 0, 0])),
      ...vuelta(12, (x, z) => cano([[x * 0.12, 0.74, -0.58 + z * 0.1], [x * 0.155, 0.92, -0.58 + z * 0.125]], 0.007, '#a37a4c')),
      pieza(bola(0.045), '#ffe3a0', [0, 0.95, -0.46]),
    ),
    ruedas: [{ g: rueda(0.34, 0.028, 12), pos: [0, 0.34, -0.58], r: 0.34 }, { g: rueda(0.34, 0.028, 12), pos: [0, 0.34, 0.5], r: 0.34 }],
  }),
  moto: (c) => ({
    cuerpo: unir(
      pieza(bola(0.2, 16), c, [0, 0.78, -0.12], [0.75, 0.68, 1.5]), pieza(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), METAL, [0, 0.915, -0.16]),
      pieza(bola(0.17, 14), CUERO, [0, 0.76, 0.32], [0.85, 0.38, 1.7]), pieza(bola(0.15, 14), CUERO, [0, 0.79, 0.66], [0.85, 0.36, 1.3]),
      // Motor con aletas y caños de escape.
      pieza(new THREE.BoxGeometry(0.24, 0.2, 0.34), OSCURO, [0, 0.42, 0.02]), ...[0, 1, 2, 3].map((k) => pieza(new THREE.BoxGeometry(0.27, 0.02, 0.24), METAL, [0, 0.53 + k * 0.04, -0.04])),
      ...[-1, 1].map((l) => cano([[l * 0.12, 0.45, -0.12], [l * 0.17, 0.3, 0.05], [l * 0.18, 0.3, 0.45], [l * 0.18, 0.36, 0.86]], 0.034, METAL)),
      cano([[0, 0.92, -0.42], [0, 0.6, -0.2], [0, 0.4, 0.2], [0, 0.36, 0.6]], 0.034, OSCURO),
      ...[-0.1, 0.1].map((x) => cano([[x, 0.33, -0.74], [x, 0.66, -0.56], [x * 0.8, 1, -0.4]], 0.022, METAL)), ...[-0.1, 0.1].map((x) => cano([[x, 0.33, 0.62], [x, 0.7, 0.5]], 0.022, METAL)),
      // Guardabarros.
      ...[[-0.74, 0.5], [0.62, 0.3]].map(([z, a]) => pieza(new THREE.TorusGeometry(0.38, 0.075, 6, 18, 2.1), c, [0, 0.33, z!], [1, 1, 0.9], [a! - 0.5, Math.PI / 2, 0, ])),
      ...manubrio(1.05, -0.42, 0.34),
      pieza(torno([[0, 0], [0.07, 0.01], [0.1, 0.06], [0.1, 0.12], [0, 0.12]], 16), METAL, [0, 0.9, -0.48], [1, 1, 1], [-Math.PI / 2, 0, 0]), pieza(new THREE.CircleGeometry(0.085, 16), '#ffe9b0', [0, 0.9, -0.605], [1, 1, 1], [0, Math.PI, 0]),
      pieza(bola(0.04), '#e2402c', [0, 0.7, 0.95]),
    ),
    ruedas: [{ g: rueda(0.33, 0.07, 9), pos: [0, 0.33, -0.74], r: 0.33 }, { g: rueda(0.33, 0.08, 9), pos: [0, 0.33, 0.62], r: 0.33 }],
  }),
  avioneta: (c) => ({
    cuerpo: unir(
      // Fuselaje que se afina hacia la cola, con la cabina abierta arriba: ahí el torno deja un hueco.
      pieza(torno([[0, -1.55], [0.26, -1.52], [0.36, -1.3], [0.4, -0.8], [0.41, -0.35]], 20), c, [0, 0.85, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
      pieza(new THREE.LatheGeometry([[0.41, -0.35], [0.4, 0.4], [0.37, 0.95]].map(([a, b]) => new THREE.Vector2(a, b)), 18, Math.PI + 0.75, Math.PI * 2 - 1.5), c, [0, 0.85, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
      pieza(torno([[0.37, 0.95], [0.25, 1.7], [0.11, 2.45], [0, 2.5]], 20), c, [0, 0.85, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
      pieza(torno([[0.27, -1.56], [0.3, -1.5], [0.3, -1.44], [0.27, -1.4]], 20), METAL, [0, 0.85, 0], [1.06, 1.06, 1], [Math.PI / 2, 0, 0]),
      pieza(new THREE.BoxGeometry(0.5, 0.06, 1.2), CUERO, [0, 0.6, 0.3]), pieza(new THREE.BoxGeometry(0.42, 0.34, 0.07), CUERO, [0, 0.8, 0.36], [1, 1, 1], [0.15, 0, 0]), pieza(new THREE.BoxGeometry(0.42, 0.34, 0.07), CUERO, [0, 0.8, 0.92], [1, 1, 1], [0.15, 0, 0]),
      // Alas bajas con puntas redondeadas y franja, cola y timón.
      ...[-1, 1].flatMap((l) => [
        pieza(new THREE.BoxGeometry(1.7, 0.07, 0.85), TELA, [l * 1.2, 0.62, -0.25], [1, 1, 1], [0, 0, l * 0.06]), pieza(new THREE.CylinderGeometry(0.425, 0.425, 0.07, 18), c, [l * 2.05, 0.67, -0.25], [0.8, 1, 1], [0, 0, l * 0.06]),
        pieza(new THREE.BoxGeometry(0.16, 0.078, 0.86), c, [l * 1.45, 0.636, -0.25], [1, 1, 1], [0, 0, l * 0.06]),
        pieza(new THREE.BoxGeometry(0.72, 0.045, 0.42), TELA, [l * 0.42, 0.92, 2.25]),
        cano([[l * 0.25, 0.6, -0.55], [l * 0.55, 0.24, -0.6]], 0.03, METAL),
      ]),
      pieza(new THREE.BoxGeometry(0.05, 0.62, 0.42), c, [0, 1.2, 2.28], [1, 1, 1], [-0.18, 0, 0]),
      cano([[0, 0.75, 2.2], [0, 0.3, 2.35]], 0.025, METAL),
      // Parabrisas.
      cano([[-0.3, 1.12, -0.42], [-0.22, 1.36, -0.34], [0, 1.42, -0.33], [0.22, 1.36, -0.34], [0.3, 1.12, -0.42]], 0.016, BRONCE),
      ...[-1, 1].map((l) => pieza(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8), METAL, [l * 0.38, 0.95, -1.15], [1, 1, 1], [Math.PI / 2, 0, 0])),
    ),
    ruedas: [{ g: rueda(0.24, 0.06, 6), pos: [-0.6, 0.24, -0.6], r: 0.24 }, { g: rueda(0.24, 0.06, 6), pos: [0.6, 0.24, -0.6], r: 0.24 }, { g: rueda(0.12, 0.035, 5), pos: [0, 0.2, 2.35], r: 0.12 }],
    helice: { g: unir(pieza(bola(0.11, 12), BRONCE, [0, 0, 0], [1, 1, 1.4]), ...[0, 1].map((k) => pieza(new THREE.BoxGeometry(0.13, 0.72, 0.03), '#8a5f3a', [0, k ? 0.42 : -0.42, 0], [1, 1, 1], [0, k ? 0.35 : -0.35, 0]))), pos: [0, 0.85, -1.64] },
  }),
};
/** Todo junto y chico, para la mano y la mochila. */
export const maqueta = (cual: Cual) => (): G => {
  const { cuerpo, ruedas, helice } = PARTES[cual](COLORES[0]!.color), k = cual === 'avioneta' ? 0.1 : 0.27;
  return unir(cuerpo, ...ruedas.map((r) => r.g.translate(...r.pos)), ...(helice ? [helice.g.translate(...helice.pos)] : [])).translate(0, -0.6, 0).scale(k, k, k).rotateY(Math.PI / 2);
};

export class DibujoRodado {
  readonly objeto = new THREE.Group();
  private readonly cuerpo = new THREE.Group();
  private readonly material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 }, 0.35);
  private readonly ruedas: { m: THREE.Mesh; r: number }[];
  private readonly helice: THREE.Mesh | null;
  private gira = 0;

  constructor(cual: Cual, color: Color) {
    const p = PARTES[cual](color), sumar = (g: G, pos: Tres = [0, 0, 0]) => { const m = new THREE.Mesh(g, this.material); m.position.set(...pos); this.cuerpo.add(m); return m; };
    sumar(p.cuerpo);
    this.ruedas = p.ruedas.map(({ g, pos, r }) => ({ m: sumar(g, pos), r }));
    this.helice = p.helice ? sumar(p.helice.g, p.helice.pos) : null;
    this.objeto.rotation.order = 'YXZ';
    this.objeto.add(this.cuerpo);
  }
  actualizar(v: Rodado, dt: number): void {
    const o = this.objeto, inclina = v.volando ? Math.max(-0.6, Math.min(0.6, Math.atan2(v.vel[1], Math.max(4, Math.abs(v.va))))) : 0;
    o.position.set(...v.visto);
    o.rotation.y = -v.rumbo;
    o.rotation.x += (inclina - o.rotation.x) * Math.min(1, dt * 5);
    // Dobla inclinado; estacionado se apoya de costado, salvo la avioneta.
    const cae = !v.abordo && !v.modelo.vuela ? 0.13 : 0;
    o.rotation.z += (-v.vira * (v.volando ? 0.55 : Math.min(0.35, Math.abs(v.va) * 0.035)) + cae - o.rotation.z) * Math.min(1, dt * 6);
    for (const { m, r } of this.ruedas) m.rotation.x -= (v.volando ? 0 : v.va / r) * dt;
    this.gira += dt * (v.abordo ? 8 + Math.abs(v.va) * 1.6 : 0);
    if (this.helice) this.helice.rotation.z = this.gira;
  }
  liberar(): void { this.objeto.removeFromParent(); this.objeto.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }); this.material.dispose(); }
}
