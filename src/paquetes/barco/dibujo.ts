import * as THREE from 'three';
import { en, esfera, miembro, paño, par, piel, type Tono } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { tubo, unir, type Tres } from '../../render/piezas';
import type { Nave } from './nave';

/* El barco apunta hacia −z y la quilla está en y = 0. */
const LARGO = 4.2, PROA = -2.35;
/** Medio ancho y borde del casco en cada punto del largo: 0 es la proa. */
const ancho = (u: number) => 0.86 * Math.min(1, Math.sin(Math.PI * Math.min(0.5, 0.015 + u * 0.95)) ** 0.75) * (1 - Math.max(0, u - 0.72) * 0.9);
const borde = (u: number) => 0.74 + 0.5 * Math.max(0, 0.42 - u) ** 1.6 * 2 + 0.55 * Math.max(0, u - 0.7) ** 1.5 * 2;
const quilla = (u: number) => 0.7 * Math.max(0, 0.22 - u) ** 1.3 * 4;
const largo = (u: number) => PROA + u * LARGO;

const MADERA = '#8a5f3a', OSCURA = '#5b3b23', CLARA = '#b98a55', BRONCE = '#b88a3e', TELA = '#e9dfc6', ROJA = '#a4433a';
/** Tablones: una línea oscura cada tanto. */
const tablas = (y: number) => (Math.abs(((y * 7.5) % 1) - 0.5) > 0.42 ? OSCURA : (Math.floor(y * 7.5) % 2 ? MADERA : '#7d5533'));

const casco = (adentro: number): THREE.BufferGeometry => paño(24, 90, (u, v) => {
  const a = (v - 0.5) * Math.PI, w = Math.max(0.012, ancho(u) - adentro), q = quilla(u) + adentro, b = borde(u);
  // Panza llena: baja casi derecho y se redondea abajo.
  return [Math.sign(a) * Math.abs(Math.sin(a)) ** 0.7 * w, b - (b - q) * Math.max(0, Math.cos(a)) ** 0.62, largo(u) + (u < 0.1 ? -(b - q) * 0.12 * (1 - Math.cos(a)) : 0)];
});
/** Ala de tela con varillas, hacia +x. */
function ala(): THREE.BufferGeometry {
  const punta = (v: number): Tres => { const a = -0.45 + v * 1.25; return [Math.cos(a) * 1.75, 0.35 + Math.cos(a * 1.3) * 0.12, Math.sin(a) * 1.75 + 0.1]; };
  const varas = 5;
  return unir(
    piel(paño(8, 24, (u, v) => { const [x, y, z] = punta(v), entre = Math.abs(Math.sin(v * varas * Math.PI)); return [x * u * (1 - entre * 0.09 * u), y * u ** 0.8 - entre * 0.05 * Math.sin(u * Math.PI), z * u * (1 - entre * 0.05 * u)]; }),
      (x, _y, z) => { const r = Math.hypot(x, z); return r > 1.45 ? ROJA : TELA; }, 0.07),
    ...Array.from({ length: varas + 1 }, (_, i) => { const [x, y, z] = punta(i / varas); return piel(miembro([[0, 0, 0, 0.026], [x * 0.5, y * 0.58, z * 0.5, 0.02], [x * 1.02, y * 1.01, z * 1.02, 0.01]], 6, 8), OSCURA); }),
    piel(esfera(0.07, 10), BRONCE, 0.05),
  );
}
const helice = () => unir(
  ...[0, 1, 2].map((i) => piel(paño(8, 3, (u, v) => [(v - 0.5) * 0.17 * Math.sin(Math.PI * (0.2 + u * 0.75)), 0.05 + u * 0.36, (v - 0.5) * 0.1 * (1 - u * 0.5)]).rotateZ((i / 3) * Math.PI * 2), CLARA, 0.12)),
  piel(en(esfera(0.06, 10), [0, 0, 0.02], [1, 1, 1.5]), BRONCE, 0.05),
);
const estructura = (): THREE.BufferGeometry[] => {
  const baranda = (lado: number): Tres[] => Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [lado * ancho(u), borde(u), largo(u)]; });
  const madera: Tono = (_x, y) => tablas(y);
  return [
    piel(casco(0), madera, 0.14), piel(casco(0.045), (_x, y) => (tablas(y + 0.03) === OSCURA ? '#4f341f' : '#7a5636'), 0.12),
    // Cubierta, con las tablas a lo largo.
    piel(paño(24, 66, (u, v) => { const k = 0.1 + u * 0.88; return [(v - 0.5) * 2 * Math.max(0.01, ancho(k) * 0.86 - 0.03), 0.35, largo(k)]; }), (x) => (Math.abs(((x * 6 + 60) % 1) - 0.5) > 0.44 ? OSCURA : CLARA), 0.12),
    ...[-1, 1].map((l) => piel(tubo(baranda(l), 0.04, 1, 30, 7), OSCURA, 0.12)),
    // Popa, cerrada.
    piel(paño(6, 12, (u, v) => { const a = (v - 0.5) * Math.PI, w = ancho(1), b = borde(1), y = b - b * Math.max(0, Math.cos(a)) ** 0.62; return [Math.sign(a) * Math.abs(Math.sin(a)) ** 0.7 * w, y + (b - y) * u, largo(1)]; }), madera, 0.12),
    // Mascarón enroscado y farol de proa.
    piel(miembro([[0, 0.55, -2.2, 0.09], [0, 0.95, -2.5, 0.075], [0, 1.3, -2.62, 0.055], [0, 1.45, -2.46, 0.045], [0, 1.33, -2.34, 0.035], [0, 1.24, -2.42, 0.025]], 9, 24), OSCURA, 0.14),
    piel(tubo([[0, 0.98, -2.5], [0, 1.02, -2.72], [0, 0.95, -2.82]], 0.018, 1, 8, 6), BRONCE, 0.05),
    piel(en(new THREE.CylinderGeometry(0.05, 0.1, 0.05, 8), [0, 0.93, -2.82]), BRONCE, 0.05), piel(en(new THREE.CylinderGeometry(0.09, 0.07, 0.03, 8), [0, 0.7, -2.82]), BRONCE, 0.05),
    // Timón: rueda con manijas sobre un pie, delante de quien maneja.
    piel(miembro([[0, 0.35, 0.02, 0.07], [0, 0.7, 0.02, 0.05], [0, 0.98, 0.04, 0.05]], 8), OSCURA),
    // Dos toneles y un rollo de soga.
    ...[[-0.42, -0.95], [0.45, -0.75]].map(([x, z]) => piel(en(new THREE.LatheGeometry([[0, 0], [0.14, 0], [0.18, 0.13], [0.18, 0.2], [0.14, 0.33], [0, 0.33]].map(([a, b]) => new THREE.Vector2(a, b)), 14), [x!, 0.35, z!]), MADERA, 0.12)),
    ...[[-0.42, -0.95], [0.45, -0.75]].flatMap(([x, z]) => [0.42, 0.61].map((y) => piel(en(new THREE.TorusGeometry(0.166, 0.012, 5, 20), [x!, y, z!], [1, 1, 1], [Math.PI / 2, 0, 0]), '#55555a', 0.1))),
    piel(en(new THREE.TorusGeometry(0.13, 0.045, 7, 18), [-0.4, 0.39, -0.35], [1, 1, 1], [Math.PI / 2, 0, 0]), '#c2a878', 0.15),
    // Eje de la hélice y timón de cola.
    piel(en(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 8), [0, 0.42, largo(1) + 0.14], [1, 1, 1], [Math.PI / 2, 0, 0]), BRONCE, 0.05),
  ];
};
const rueda = () => unir(
  piel(new THREE.TorusGeometry(0.19, 0.02, 7, 22), MADERA, 0.1),
  ...Array.from({ length: 8 }, (_, i) => piel(en(new THREE.CylinderGeometry(0.011, 0.014, 0.27, 6), [0, 0.135, 0]).rotateZ((i / 8) * Math.PI * 2), CLARA, 0.1)),
  piel(en(esfera(0.035, 10), [0, 0, 0], [1, 1, 0.7]), BRONCE, 0.05),
);
const ALA: Tres = [0.78, 0.62, -0.15];

/** Todo junto y chiquito, para la mano y la mochila. */
export const maqueta = (): THREE.BufferGeometry => unir(
  ...estructura(), ...par(ala().translate(...ALA)), helice().translate(0, 0.42, largo(1) + 0.33), piel(en(esfera(0.075, 10), [0, 0.81, -2.82]), '#ffdf92', 0),
).translate(0, -0.6, 0.25).scale(0.075, 0.075, 0.075).rotateY(Math.PI / 2);

export class DibujoBarco {
  readonly objeto = new THREE.Group();
  private cuerpo = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }, 0.55);
  private farol = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a') });
  private alas: THREE.Mesh[];
  private helice: THREE.Mesh;
  private rueda: THREE.Mesh;
  private seg = 0;

  constructor() {
    const sumar = (g: THREE.BufferGeometry, pos: Tres = [0, 0, 0], m: THREE.Material = this.material) => { const x = new THREE.Mesh(g, m); x.position.set(...pos); this.cuerpo.add(x); return x; };
    sumar(unir(...estructura()));
    sumar(esfera(0.075, 12), [0, 0.81, -2.82], this.farol);
    this.alas = par(ala()).map((g, i) => sumar(g, [i ? -ALA[0] : ALA[0], ALA[1], ALA[2]]));
    this.helice = sumar(helice(), [0, 0.42, largo(1) + 0.33]);
    this.rueda = sumar(rueda(), [0, 1, -0.02]);
    this.objeto.add(this.cuerpo);
  }
  actualizar(n: Pick<Nave, 'pos' | 'vel' | 'proa' | 'rumbo' | 'vira' | 'posado' | 'abordo'>, dt: number, noche: boolean): void {
    this.seg += dt;
    const { seg } = this, [x, z] = n.proa, va = n.vel[0] * x + n.vel[2] * z, flota = n.posado ? 0 : 1;
    this.objeto.position.set(...n.pos);
    this.objeto.rotation.y = -n.rumbo;
    // Con alguien arriba casi no se mece: la vista no lo acompaña.
    const k = (n.abordo ? 0.35 : 1) * flota;
    this.cuerpo.position.y = Math.sin(seg * 1.3) * 0.06 * k;
    this.cuerpo.rotation.set(Math.sin(seg * 0.9) * 0.02 * k + n.vel[1] * 0.012, 0, Math.sin(seg * 1.1) * 0.03 * k - n.vira * 0.09);
    const abre = 0.12 + Math.sin(seg * (1.6 + Math.abs(va) * 0.12)) * (0.05 + Math.min(0.12, Math.abs(va) * 0.012)) + Math.max(-0.2, Math.min(0.25, -n.vel[1] * 0.05));
    this.alas.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (n.posado && !n.abordo ? 0.75 : abre); });
    this.helice.rotation.z += dt * (flota * 2 + va * 3);
    this.rueda.rotation.z = -n.vira * 1.8;
    this.farol.color.set('#ffd98a').multiplyScalar(noche ? 2.4 : 1);
  }
  liberar(): void { this.objeto.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); this.material.dispose(); this.farol.dispose(); }
}
