import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { unir } from '../../render/piezas';

/** Dedos del ala, desde la muñeca: hacia afuera y hacia atrás. */
const DEDOS: [x: number, z: number][] = [[0.6, 0.02], [0.56, -0.2], [0.4, -0.36], [0.16, -0.4]];
const CUERO = '#2a1f1d', PELO = '#5a3a25';

/** Membrana del codo a la muñeca, pegada al costado del cuerpo. */
const adentro = () => unir(
  piel(paño(6, 5, (u, v) => [u * 0.4, 0.02 * Math.sin(u * 3) - 0.03 * Math.sin(v * Math.PI), 0.1 + Math.sin(u * 2.4) * 0.06 - v * (0.36 + u * 0.12 - 0.09 * Math.sin(u * Math.PI))]), (_x, _y, z) => (z > 0.05 ? CUERO : '#4a332c'), 0.12),
  piel(miembro([[0, 0, 0.1, 0.035], [0.2, 0.012, 0.155, 0.02], [0.4, 0.005, 0.145, 0.013]], 7), CUERO, 0.1),
);
const afuera = () => unir(
  piel(paño(18, 6, (u, v) => {
    const t = u * (DEDOS.length - 1), i = Math.min(DEDOS.length - 2, Math.floor(t)), f = t - i, a = DEDOS[i]!, b = DEDOS[i + 1]!, k = v * (1 - 0.2 * Math.sin(f * Math.PI) * v);
    return [(a[0] + (b[0] - a[0]) * f) * k, -0.035 * Math.sin(f * Math.PI) * v, (a[1] + (b[1] - a[1]) * f) * k];
  }), '#4a332c', 0.12),
  ...DEDOS.map(([x, z]) => piel(miembro([[0, 0, 0, 0.011], [x * 0.5, 0.008, z * 0.5 + 0.02, 0.007], [x, 0, z, 0.003]], 5), CUERO, 0.1)),
  piel(miembro([[0, 0, 0, 0.01], [-0.01, 0.01, 0.06, 0.007], [0, -0.015, 0.085, 0.002]], 5), '#15100f'),
);

/** Zorro volador: cara de perro, collar de pelo claro y alas de cuero. Mira hacia +z; el centro es el pecho. */
export class FiguraMurcielago {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, emissive: '#6b4a3a', emissiveIntensity: 0.1 }, 0.6);
  private ojos = new THREE.MeshBasicMaterial({ color: '#e08a2e', fog: false });
  private cabeza = new THREE.Group();
  private boca: THREE.Mesh;
  private alas: { hombro: THREE.Group; muneca: THREE.Group; lado: number }[];
  private seg = Math.random() * 10;

  constructor() {
    const poner = (a: THREE.Object3D, g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, this.material); a.add(m); return m; };
    poner(this.objeto, unir(
      piel(lomo([[-0.27, -0.02, 0.02, 0.02], [-0.22, -0.02, 0.07, 0.07], [-0.08, 0, 0.115, 0.11], [0.06, 0.01, 0.125, 0.12], [0.16, 0.02, 0.09, 0.09], [0.2, 0.03, 0.05, 0.05]], 14, 18), (_x, _y, z) => (z > 0.05 ? '#a8682f' : PELO), 0.35),
      ...par(piel(miembro([[0.05, -0.04, -0.2, 0.025], [0.07, -0.05, -0.3, 0.013], [0.07, -0.08, -0.36, 0.009]], 6), CUERO)),
      ...par(unir(...[-1, 0, 1].map((k) => piel(miembro([[0.07 + k * 0.01, -0.08, -0.36, 0.007], [0.07 + k * 0.018, -0.09, -0.395, 0.005], [0.07 + k * 0.02, -0.115, -0.4, 0.001]], 5), '#15100f')))),
    ));
    this.cabeza.position.set(0, 0.05, 0.17);
    this.objeto.add(this.cabeza);
    poner(this.cabeza, unir(
      piel(lomo([[-0.06, 0, 0.05, 0.05], [0.02, 0.015, 0.075, 0.075], [0.08, 0.01, 0.058, 0.058], [0.14, -0.008, 0.032, 0.032], [0.19, -0.012, 0.024, 0.023], [0.205, -0.012, 0.01, 0.01]], 14, 18), (_x, _y, z) => (z > 0.17 ? '#1b1312' : z > 0.07 ? '#4a3022' : '#7a4c28'), 0.2),
      ...par(piel(en(paño(6, 5, (u, v) => { const w = 0.034 * Math.sin(Math.PI * (0.22 + u * 0.78)), k = v * 2 - 1; return [k * w, u * 0.1, k * k * 0.018 - u * u * 0.015]; }), [0.045, 0.06, 0], [1, 1, 1], [-0.2, 0.45, -0.4]), '#2a1b18')),
      // Colmillos.
      ...par(piel(en(new THREE.ConeGeometry(0.005, 0.024, 6), [0.013, -0.036, 0.165], [1, 1, 1], [Math.PI, 0, 0]), '#f1e8d6', 0)),
    ));
    this.boca = poner(this.cabeza, piel(miembro([[0, 0, 0, 0.026], [0, -0.004, 0.07, 0.019], [0, 0.002, 0.125, 0.012]], 8), (_x, y) => (y > 0.008 ? '#8c3a3a' : '#3a261e')));
    this.boca.position.set(0, -0.034, 0.055);
    const ojos = new THREE.Mesh(unir(...par(piel(en(esfera(0.0145, 10), [0.044, 0.028, 0.085]), '#ffffff', 0))), this.ojos);
    this.cabeza.add(ojos);
    this.alas = [1, -1].map((lado) => {
      const hombro = new THREE.Group(), muneca = new THREE.Group(), g = (f: () => THREE.BufferGeometry) => (lado > 0 ? f() : par(f())[1]!);
      hombro.position.set(lado * 0.09, 0.03, 0);
      muneca.position.set(lado * 0.4, 0.005, 0.145);
      poner(hombro, g(adentro));
      poner(muneca, g(afuera));
      hombro.add(muneca);
      this.objeto.add(hombro);
      return { hombro, muneca, lado };
    });
  }
  helar(si: boolean): void { this.material.color.set(si ? '#a8d4ee' : '#ffffff'); this.ojos.color.set(si ? '#9fd4f2' : '#e08a2e'); }
  animar(dt: number, que: 'vuela' | 'avisa' | 'embiste', rapidez: number): void {
    const avisa = que === 'avisa', embiste = que === 'embiste', k = 1 - Math.exp(-dt * 12), r = this.objeto.rotation;
    this.seg += dt * (avisa ? 17 : embiste ? 20 : 8.5);
    const golpe = Math.sin(this.seg), luego = Math.sin(this.seg - 0.9);
    // Antes de embestir se frena, se para en el aire y abre la boca.
    r.x += ((avisa ? -0.95 : embiste ? 0.15 : -0.35 + Math.min(0.3, rapidez * 0.08)) - r.x) * k;
    this.objeto.position.y = -golpe * (avisa ? 0.02 : 0.05);
    this.cabeza.rotation.x += ((avisa ? 0.75 : embiste ? -0.1 : 0.25) - this.cabeza.rotation.x) * k;
    this.boca.rotation.x += ((avisa || embiste ? 0.6 : 0.05) - this.boca.rotation.x) * k;
    for (const a of this.alas) {
      a.hombro.rotation.set(0, a.lado * (embiste ? 0.35 : 0), a.lado * (0.15 + golpe * (avisa ? 0.4 : 0.65)));
      a.muneca.rotation.set(0, a.lado * (embiste ? 0.35 : 0.1 + Math.max(0, golpe) * 0.35), a.lado * luego * (avisa ? 0.35 : 0.6));
    }
    this.ojos.color.set(avisa || embiste ? '#ffc24a' : '#e08a2e');
  }
}
