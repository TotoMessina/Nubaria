import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, esfera, lomo, miembro, paño, par, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { pieza, tallada, unir, type Tres } from '../../render/piezas';
import type { Albor } from './albor';
import type { Pizpa } from './pizpa';
import type { Topon } from './topon';

type Malla = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
/** Oreja o pluma: nace en el origen y crece hacia +y, curvada hacia atrás. */
export const oreja = (largo: number, ancho: number, hueco = 0.4) => paño(6, 6, (u, v) => {
  const w = ancho * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.82)) ** 0.8 * (u === 1 ? 0.05 : 1), k = v * 2 - 1;
  return [k * w, u * largo, -(k * k) * w * hueco * -1 - u * u * largo * 0.12];
});
/** Pluma larga y plana, hacia −z. */
const pluma = (largo: number, ancho: number) => paño(6, 2, (u, v) => [(v - 0.5) * ancho * (u < 0.12 ? 0.4 + u * 5 : u > 0.85 ? (1 - u) * 5 + 0.25 : 1), -((v - 0.5) ** 2) * ancho * 0.5, -u * largo]);

/** Cuerpo y partes móviles de una criatura. Mira hacia +z y se apoya en y = 0. */
export abstract class Figura {
  readonly objeto = new THREE.Group();
  protected seg = Math.random() * 10;
  /** 0 invisible, 1 entera. */
  protected presencia = 0;
  protected sumar(g: THREE.BufferGeometry, m: THREE.Material, pos: Tres = [0, 0, 0], a: THREE.Object3D = this.objeto): Malla {
    const x = new THREE.Mesh(g, m);
    x.position.set(...pos);
    a.add(x);
    return x;
  }
  protected ubicar([x, y, z]: readonly [number, number, number], rumbo: number, dt: number): void {
    this.seg += dt;
    this.presencia = Math.min(1, this.presencia + dt * 1.6);
    this.objeto.scale.setScalar(Math.max(0.01, this.presencia));
    this.objeto.position.set(x, y, z);
    const r = this.objeto.rotation, falta = ((rumbo - r.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    r.y += falta * Math.min(1, dt * 12);
  }
  liberar(): void { this.objeto.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}

/** Jabalí. */
export class FiguraTopon extends Figura {
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95, emissive: '#6b5240', emissiveIntensity: 0.05 }, 0.75);
  private ojo = new THREE.MeshStandardMaterial({ color: '#1a100a', roughness: 0.15, emissive: '#e8963c', emissiveIntensity: 0.35 });
  private torso = new THREE.Group();
  private cabeza = new THREE.Group();
  private patas: Malla[];
  constructor() {
    super();
    this.objeto.name = 'jabali';
    this.objeto.add(this.torso);
    const pelo = (_x: number, y: number, z: number, n: number) => (n < -0.55 ? '#5d4c3d' : y > 0.8 ? '#241b15' : z > 0.3 ? '#3a2c22' : '#45362a');
    this.sumar(unir(
      piel(lomo([[-0.68, 0.62, 0.03, 0.04], [-0.62, 0.62, 0.17, 0.2], [-0.4, 0.62, 0.25, 0.27], [-0.05, 0.62, 0.27, 0.28], [0.25, 0.68, 0.27, 0.32], [0.48, 0.67, 0.2, 0.26], [0.62, 0.64, 0.12, 0.16]], 18, 24), pelo, 0.3),
      // Crin de cerdas sobre el lomo.
      ...Array.from({ length: 46 }, (_, i) => {
        const z = 0.5 - (i / 45) * 0.95, alto = 0.13 * Math.sin(Math.PI * Math.min(1, 0.25 + (i / 45) * 0.75)) + 0.03, base = z > 0.1 ? 0.92 - Math.abs(z - 0.27) * 0.12 : 0.89;
        return piel(en(new THREE.ConeGeometry(0.018, alto, 4), [((i * 7) % 5 - 2) * 0.014, base + alto * 0.32, z], [1, 1, 1], [-0.65, 0, ((i * 3) % 5 - 2) * 0.12]), '#1d1511', 0.3);
      }),
      piel(miembro([[0, 0.74, -0.64, 0.02], [0, 0.66, -0.74, 0.014], [0.02, 0.5, -0.76, 0.01], [0.01, 0.42, -0.75, 0.022]], 6), '#2a1f18'),
    ), this.material, [0, 0, 0], this.torso);
    this.cabeza.position.set(0, 0.66, 0.5);
    this.torso.add(this.cabeza);
    this.sumar(unir(
      piel(lomo([[-0.1, 0.02, 0.14, 0.18], [0.08, 0, 0.16, 0.18], [0.2, -0.04, 0.115, 0.13], [0.33, -0.08, 0.07, 0.085], [0.44, -0.1, 0.06, 0.066], [0.47, -0.1, 0.066, 0.07]], 16, 20), (_x, y, z, n) => (z > 0.42 ? '#5b4038' : n < -0.4 ? '#57473a' : y > 0.05 ? '#2b2019' : '#3f3026'), 0.25),
      // Hocico, plano y húmedo, con sus dos agujeros.
      piel(en(esfera(0.066, 14), [0, -0.1, 0.475], [1, 1.02, 0.28]), '#6d4a42', 0.05),
      ...par(piel(en(esfera(0.017, 8), [0.026, -0.095, 0.49], [0.8, 1.2, 0.5]), '#1c0f0c', 0)),
      piel(miembro([[0, -0.15, 0.1, 0.075], [0, -0.17, 0.25, 0.05], [0, -0.165, 0.38, 0.03]], 8), '#4b3b30'),
      ...par(piel(miembro([[0.06, -0.15, 0.32, 0.016], [0.095, -0.14, 0.35, 0.015], [0.112, -0.09, 0.355, 0.011], [0.1, -0.04, 0.34, 0.004]], 7), '#e6dcc3', 0.05)),
      ...par(piel(en(oreja(0.17, 0.06), [0.1, 0.13, -0.02], [1, 1, 1], [-0.25, 0.3, -0.45]), '#33261d', 0.2)),
    ), this.material, [0, 0, 0], this.cabeza);
    for (const k of [-1, 1]) this.sumar(esfera(0.018, 10), this.ojo, [k * 0.103, 0.045, 0.17], this.cabeza);
    this.patas = [[-0.15, 0.32], [0.15, 0.32], [-0.15, -0.43], [0.15, -0.43]].map(([x, z], i) => this.sumar(unir(
      piel(miembro(i < 2 ? [[0, 0.2, 0, 0.03], [0, 0.1, 0, 0.085], [0, 0, 0.01, 0.095], [0, -0.18, 0, 0.052], [0, -0.38, 0.01, 0.032], [0, -0.48, 0.02, 0.036]]
        : [[0, 0.22, 0.02, 0.03], [0, 0.11, 0.02, 0.1], [0, 0, 0.03, 0.115], [0, -0.16, -0.05, 0.06], [0, -0.3, -0.06, 0.034], [0, -0.48, 0, 0.036]], 9), (_x, y) => (y < -0.25 ? '#1c1511' : '#3a2c22'), 0.25),
      ...[-1, 1].map((k) => piel(en(esfera(0.03, 8), [k * 0.018, -0.485, 0.03], [0.6, 0.8, 1.3]), '#15100d', 0.05)),
    ), this.material, [x!, 0.51, z!]));
  }
  actualizar(t: Topon, dt: number): void {
    const c = t.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), avisa = t.animo === 'avisa', embiste = t.animo === 'embiste', mareado = t.animo === 'aturdido';
    this.ubicar(c.pos, c.rumbo, dt * (t.helado > 0 ? 0.2 : 1));
    this.torso.rotation.set(avisa ? 0.08 : 0, 0, mareado ? Math.sin(this.seg * 4) * 0.13 : 0);
    this.torso.position.set(0, Math.abs(Math.sin(this.seg * (v > 3 ? 13 : 5))) * Math.min(0.07, v * 0.012) - (mareado ? 0.09 : 0), avisa ? -0.08 : 0);
    // Baja la cabeza para embestir; mareado, la sacude.
    const k = dt * 7, r = this.cabeza.rotation;
    r.x = acercar(r.x, avisa || embiste ? 0.5 : mareado ? 0.65 : 0.12 + Math.sin(this.seg * 0.9) * 0.12, k);
    r.y = mareado ? Math.sin(this.seg * 9) * 0.35 : acercar(r.y, v < 0.3 && !avisa ? Math.sin(this.seg * 0.6) * 0.4 : 0, k);
    this.patas.forEach((p, i) => { p.rotation.x = avisa && i === 0 ? Math.sin(this.seg * 18) * 0.7 - 0.2 : mareado ? (i < 2 ? -0.18 : 0.18) : Math.sin(this.seg * (v > 3 ? 19 : 7) + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.75, v * 0.22); });
    this.material.color.set(t.helado > 0 ? '#a8d4ee' : '#ffffff');
    // De noche los ojos reflejan la luz, y más cuando está por embestir.
    this.ojo.emissiveIntensity = mareado ? 0.05 : avisa || embiste ? 1.6 : 0.35;
  }
}

/** Urraca. */
export class FiguraPizpa extends Figura {
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 }, 0.3);
  private alas: Malla[];
  private carga: Malla;
  constructor(color: Color) {
    super();
    this.objeto.name = 'urraca';
    this.sumar(unir(
      piel(lomo([[-0.24, 0.24, 0.02, 0.02], [-0.18, 0.23, 0.055, 0.05], [-0.06, 0.21, 0.09, 0.085], [0.06, 0.22, 0.095, 0.095], [0.15, 0.27, 0.07, 0.075], [0.2, 0.31, 0.058, 0.06], [0.25, 0.325, 0.057, 0.056], [0.3, 0.325, 0.03, 0.032], [0.315, 0.325, 0.004, 0.004]], 16, 28),
        (x, y, z) => (z < 0.1 && z > -0.17 && (y < 0.215 || (Math.abs(x) > 0.06 && y < 0.25)) ? '#ece9e2' : y > 0.26 && z < 0.08 ? '#15202b' : '#0e0f13'), 0.12),
      piel(miembro([[0, 0.325, 0.29, 0.02], [0, 0.322, 0.34, 0.015], [0, 0.31, 0.385, 0.004]], 8), '#17171a', 0.05),
      ...par(piel(en(esfera(0.0115, 9), [0.046, 0.338, 0.268]), '#050505', 0)),
      ...par(piel(en(esfera(0.003, 5), [0.0565, 0.342, 0.272]), '#ffffff', 0)),
      // Cola larga y escalonada, con brillo verde azulado.
      ...[0, 1, 2, 3].flatMap((i) => (i ? par : (g: THREE.BufferGeometry) => [g])(piel(en(pluma(0.4 - i * 0.055, 0.042), [i * 0.013, 0.243 - i * 0.004, -0.17], [1, 1, 1], [0.06, i * 0.07, 0]), (_x, _y, z) => (z < -0.48 + i * 0.05 ? '#3a2b52' : '#12404a'), 0.1))),
      // Patas recogidas.
      ...par(piel(miembro([[0.035, 0.15, -0.02, 0.012], [0.038, 0.1, -0.05, 0.007], [0.04, 0.09, -0.1, 0.006]], 6), '#17171a')),
    ), this.material);
    const ala = () => unir(
      ...Array.from({ length: 9 }, (_, i) => piel(en(pluma(0.19 + Math.min(i, 6) * 0.018 - Math.max(0, i - 6) * 0.03, 0.055), [0.07 + i * 0.036, -i * 0.0015, 0.045 - Math.max(0, i - 5) * 0.012], [1, 1, 1], [0, -0.08 - i * 0.1 - Math.max(0, i - 5) * 0.12, 0]),
        (x, _y, z) => (i > 4 && z > -0.13 && x < 0.44 ? '#e4e2dc' : i < 5 ? '#17335c' : '#0f1118'), 0.1)),
      piel(en(lomo([[-0.02, 0, 0.008, 0.004], [0.06, 0, 0.055, 0.016], [0.2, 0.002, 0.045, 0.013], [0.36, 0, 0.012, 0.006]], 8), [0, 0.006, 0.02], [1, 1, 1], [0, Math.PI / 2, 0]), (x) => (x < 0.13 ? '#e8e5de' : '#101116'), 0.1),
    );
    this.alas = [-1, 1].map((k) => { const g = ala(); return this.sumar(k > 0 ? g : par(g)[1]!, this.material, [k * 0.06, 0.28, 0.07]); });
    this.carga = this.sumar(pieza(tallada(new THREE.BoxGeometry(0.13, 0.13, 0.13, 2, 2, 2), 0.008), color, [0, 0, 0]), this.material, [0, 0.03, -0.07]);
  }
  actualizar(p: Pick<Pizpa, 'pos' | 'vel' | 'rumbo' | 'botin'> & { animo: string; apoyada?: boolean }, dt: number): void {
    this.ubicar(p.pos, p.rumbo, dt);
    const golpe = this.seg * (p.animo === 'baja' ? 13 : 20), aleteo = Math.sin(golpe) * 0.75 + 0.12;
    this.alas.forEach((a, i) => { const k = i ? 1 : -1; if (p.apoyada) a.rotation.set(0, k * 1.32, k * -0.12); else a.rotation.set(Math.cos(golpe) * 0.22, 0, k * aleteo); });
    this.objeto.rotation.x = Math.max(-0.5, Math.min(0.5, -p.vel[1] * 0.07));
    this.carga.visible = !!p.botin;
  }
}

/** Ciervo. */
export class FiguraAlbor extends Figura {
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }, 0.35);
  private ojo = new THREE.MeshStandardMaterial({ color: '#120b07', roughness: 0.08 });
  private cuello = new THREE.Group();
  private cabeza = new THREE.Group();
  private orejas: Malla[];
  private patas: Malla[];
  private cola: Malla;
  /** `manta`: es de alguien y lleva una sobre el lomo. */
  constructor(manta = false) {
    super();
    this.objeto.name = 'ciervo';
    const pelo = '#8a5a35', panza = '#c9ab86', oscuro = '#6b4327';
    this.sumar(unir(
      piel(lomo([[-0.58, 1, 0.03, 0.04], [-0.54, 0.99, 0.13, 0.15], [-0.36, 0.97, 0.17, 0.2], [-0.08, 0.94, 0.17, 0.19], [0.2, 0.95, 0.17, 0.22], [0.38, 0.99, 0.13, 0.19], [0.5, 1.05, 0.07, 0.1]], 18, 26),
        (_x, y, z, n) => (z < -0.5 ? '#e6d9c2' : n < -0.65 ? panza : y > 1.11 ? oscuro : pelo), 0.14),
    ), this.material);
    if (manta) this.sumar(piel(paño(14, 20, (u, v) => { const t = (v - 0.5) * 3.5; return [Math.sin(t) * 0.205, 0.945 + Math.cos(t) * 0.235, -0.3 + u * 0.48]; }), (_x, y, z) => (z < -0.26 || z > 0.14 || y < 0.94 ? '#e0b354' : Math.abs(z + 0.06) < 0.04 ? '#e9dcc0' : '#93372f'), 0.12), this.material);
    this.cola = this.sumar(piel(miembro([[0, 0, 0, 0.03], [0, -0.05, -0.05, 0.036], [0, -0.14, -0.06, 0.012]], 8), (_x, _y, z) => (z < -0.06 ? oscuro : '#efe6d6')), this.material, [0, 1.06, -0.55]);
    this.cuello.position.set(0, 1.04, 0.36);
    this.objeto.add(this.cuello);
    this.sumar(piel(miembro([[0, -0.12, -0.05, 0.03], [0, -0.07, -0.02, 0.1], [0, 0.03, 0.03, 0.13], [0, 0.2, 0.12, 0.1], [0, 0.37, 0.165, 0.078], [0, 0.47, 0.18, 0.07]], 14, 16), (_x, y, z) => (z > 0.1 + y * 0.32 ? '#a57c55' : pelo), 0.14), this.material, [0, 0, 0], this.cuello);
    this.cabeza.position.set(0, 0.46, 0.18);
    this.cuello.add(this.cabeza);
    this.sumar(unir(
      piel(en(lomo([[-0.09, 0.03, 0.045, 0.05], [0, 0.03, 0.074, 0.085], [0.09, 0.015, 0.064, 0.072], [0.19, -0.02, 0.039, 0.046], [0.27, -0.042, 0.033, 0.035], [0.295, -0.045, 0.02, 0.022]], 16, 22), [0, 0, 0], [1, 1, 1], [0.22, 0, 0]),
        (x, _y, z, n) => (z > 0.25 ? '#3a2a20' : n < -0.45 ? '#d9c4a4' : Math.abs(x) < 0.03 && z > 0.06 ? oscuro : pelo), 0.1),
      piel(en(esfera(0.021, 10), [0, -0.085, 0.29], [1.05, 0.8, 0.7]), '#17100d', 0),
      // Astas de tres puntas.
      ...par(unir(
        piel(miembro([[0.035, 0.09, -0.02, 0.02], [0.1, 0.22, -0.07, 0.017], [0.2, 0.36, -0.08, 0.014], [0.23, 0.5, -0.02, 0.011], [0.19, 0.62, 0.04, 0.003]], 8, 18), (_x, y) => (y > 0.52 ? '#d9c9a8' : '#7a5c40'), 0.15),
        piel(miembro([[0.05, 0.12, -0.03, 0.013], [0.075, 0.17, 0.05, 0.011], [0.08, 0.26, 0.11, 0.003]], 7), (_x, y) => (y > 0.22 ? '#d9c9a8' : '#7a5c40'), 0.15),
        piel(miembro([[0.19, 0.35, -0.08, 0.012], [0.22, 0.4, 0.02, 0.009], [0.21, 0.48, 0.08, 0.003]], 7), (_x, y) => (y > 0.44 ? '#d9c9a8' : '#7a5c40'), 0.15),
      )),
    ), this.material, [0, 0, 0], this.cabeza);
    for (const k of [-1, 1]) this.sumar(esfera(0.0165, 12), this.ojo, [k * 0.064, 0.036, 0.068], this.cabeza);
    this.orejas = [-1, 1].map((k) => this.sumar(piel(oreja(0.16, 0.042), (x) => (Math.abs(x) < 0.02 ? '#d8bfa2' : '#7a4f30')), this.material, [k * 0.055, 0.08, -0.04], this.cabeza));
    this.patas = [[-0.09, 0.28], [0.09, 0.28], [-0.1, -0.42], [0.1, -0.42]].map(([x, z], i) => this.sumar(unir(
      piel(miembro(i < 2 ? [[0, 0.2, 0, 0.02], [0, 0.1, 0, 0.07], [0, 0, 0, 0.072], [0, -0.22, 0.01, 0.04], [0, -0.42, 0.015, 0.03], [0, -0.68, 0, 0.018], [0, -0.825, 0.02, 0.023]]
        : [[0, 0.22, 0.03, 0.03], [0, 0.12, 0.03, 0.095], [0, -0.02, 0.05, 0.1], [0, -0.22, -0.01, 0.05], [0, -0.38, -0.08, 0.032], [0, -0.66, -0.04, 0.018], [0, -0.825, 0, 0.023]], 9, 18), (_x, y) => (y < -0.3 ? '#6f4a2e' : pelo), 0.12),
      ...[-1, 1].map((k) => piel(en(esfera(0.022, 8), [k * 0.012, -0.835, i < 2 ? 0.03 : 0.01], [0.6, 1, 1.4]), '#1f1712', 0)),
    ), this.material, [x!, 0.86, z!]));
  }
  actualizar(a: Pick<Albor, 'cuerpo'> & { animo: string }, dt: number): void {
    const c = a.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), pasta = a.animo === 'pasta' && v < 0.3, k = dt * 4;
    this.ubicar(c.pos, c.rumbo, dt);
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.seg * (v > 3 ? 14 : 5) + (v > 3 ? (i < 2 ? 0 : 2.4) : i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.7, v * 0.25); });
    // Pastando baja la cabeza; si oye a alguien, la levanta y apunta las orejas.
    this.cuello.rotation.x = acercar(this.cuello.rotation.x, pasta ? 2 : v > 3 ? 0.35 : 0, k);
    this.cabeza.rotation.x = acercar(this.cabeza.rotation.x, pasta ? -0.5 + Math.sin(this.seg * 7) * 0.05 : v > 3 ? -0.2 : 0, k);
    this.orejas.forEach((o, i) => { const l = i ? 1 : -1; o.rotation.set(a.animo === 'mira' ? 0.15 : -0.35, l * 0.5, -l * (a.animo === 'mira' ? 0.75 : 1.15) + Math.max(0, Math.sin(this.seg * 2.3 + i * 2) - 0.93) * 4); });
    this.cola.rotation.x = v > 3 ? 1.9 : Math.max(0, Math.sin(this.seg * 1.7) - 0.8) * 2;
  }
}
