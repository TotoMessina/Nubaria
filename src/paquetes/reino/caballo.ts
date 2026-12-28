import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { unir } from '../../render/piezas';
import type { Color, Vec3 } from '../../motor/tipos';
import type { Porte } from '../criaturas/ciervo';
import { Figura, oreja } from '../criaturas/dibujo';
import { blason } from './reglas';

/** Más alto y más rápido que un ciervo. */
export const CABALLO: Porte = { paso: 7, galope: 13, solo: 1.6, jinete: 2.6, asiento: 0.86 };
export const PELAJES = [{ pelo: '#7a4a2c', crin: '#241812' }, { pelo: '#8d8b88', crin: '#e4e0d8' }, { pelo: '#2e2826', crin: '#15110f' }, { pelo: '#c79a5c', crin: '#efe3c8' }] as const;
type Malla = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
/** Cuánto más grande que un ciervo. */
const TALLA = 1.2;

/** Un caballo con montura y gualdrapa de los colores de su dueño. Mira hacia +z. */
export class FiguraCaballo extends Figura {
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.3);
  private ojo = new THREE.MeshStandardMaterial({ color: '#120b07', roughness: 0.08 });
  private cuerpo = new THREE.Group();
  private cuello = new THREE.Group();
  private cabeza = new THREE.Group();
  private patas: Malla[];
  private cola: Malla;
  private tela: Malla;
  constructor(cual: number, colores: number) {
    super();
    this.objeto.name = 'caballo';
    const { pelo, crin } = PELAJES[cual % PELAJES.length]!, m = this.material, c = this.cuerpo;
    c.scale.setScalar(TALLA);
    this.objeto.add(c);
    this.sumar(piel(lomo([[-0.66, 0.98, 0.04, 0.05], [-0.6, 0.98, 0.16, 0.18], [-0.42, 0.97, 0.215, 0.235], [-0.1, 0.93, 0.205, 0.22], [0.2, 0.94, 0.2, 0.235], [0.4, 0.98, 0.17, 0.22], [0.54, 1.02, 0.09, 0.13]], 18, 26), (_x, y, _z, n) => (n < -0.7 ? crin : y > 1.14 ? pelo : pelo), 0.1), m, [0, 0, 0], c);
    this.tela = this.sumar(this.gualdrapa(colores), m, [0, 0, 0], c);
    this.cola = this.sumar(piel(miembro([[0, 0, 0, 0.035], [0, -0.05, -0.1, 0.055], [0, -0.3, -0.16, 0.07], [0, -0.55, -0.14, 0.045], [0, -0.68, -0.12, 0.008]], 9), crin, 0.25), m, [0, 1.08, -0.62], c);
    this.cuello.position.set(0, 1.04, 0.4);
    c.add(this.cuello);
    this.sumar(unir(
      piel(miembro([[0, -0.14, -0.06, 0.05], [0, -0.08, -0.02, 0.15], [0, 0.05, 0.06, 0.165], [0, 0.24, 0.17, 0.13], [0, 0.42, 0.25, 0.1], [0, 0.52, 0.28, 0.085]], 14, 16), pelo, 0.1),
      // La crin cae para un lado.
      ...Array.from({ length: 11 }, (_, i) => { const t = i / 10, y = 0.02 + t * 0.55, z = -0.08 + t * 0.27; return piel(miembro([[0, y + 0.06, z, 0.03], [0.07, y + 0.03, z - 0.02, 0.034], [0.13, y - 0.1, z - 0.01, 0.01]], 6), crin, 0.25); }),
    ), m, [0, 0, 0], this.cuello);
    this.cabeza.position.set(0, 0.52, 0.27);
    this.cuello.add(this.cabeza);
    this.sumar(unir(
      piel(en(lomo([[-0.11, 0.03, 0.05, 0.06], [0, 0.03, 0.085, 0.115], [0.12, 0.01, 0.076, 0.098], [0.26, -0.03, 0.052, 0.066], [0.37, -0.05, 0.055, 0.06], [0.42, -0.055, 0.03, 0.034]], 16, 22), [0, 0, 0], [1, 1, 1], [0.55, 0, 0]), (x, _y, z, n) => (z > 0.3 ? '#4a3a34' : Math.abs(x) < 0.02 && z > 0.04 && n > 0 ? '#efe9de' : pelo), 0.08),
      piel(miembro([[0, 0.12, -0.05, 0.02], [0, 0.12, 0.04, 0.035], [0.01, 0.03, 0.14, 0.008]], 7), crin, 0.25),
      // Riendas y cabezal.
      piel(paño(3, 24, (u, v) => { const a = v * Math.PI * 2; return [Math.sin(a) * 0.075, -0.085 + Math.cos(a) * 0.08 + u * 0.012, 0.205 + Math.cos(a) * 0.045 + u * 0.022]; }), '#4a2f1f', 0.05),
      ...par(piel(miembro([[0.07, -0.05, 0.2, 0.009], [0.1, 0.02, 0.02, 0.009], [0.11, -0.12, -0.3, 0.009], [0.06, -0.2, -0.45, 0.009]], 5), '#4a2f1f', 0.05)),
    ), m, [0, 0, 0], this.cabeza);
    for (const k of [-1, 1]) { this.sumar(esfera(0.019, 12), this.ojo, [k * 0.075, 0.035, 0.05], this.cabeza); this.sumar(piel(oreja(0.13, 0.036), pelo), m, [k * 0.045, 0.12, -0.05], this.cabeza).rotation.set(0.1, k * 0.4, -k * 0.25); }
    this.patas = [[-0.12, 0.33], [0.12, 0.33], [-0.13, -0.46], [0.13, -0.46]].map(([x, z], i) => this.sumar(unir(
      piel(miembro(i < 2 ? [[0, 0.2, 0, 0.03], [0, 0.08, 0, 0.09], [0, -0.05, 0, 0.082], [0, -0.28, 0.01, 0.05], [0, -0.42, 0.015, 0.044], [0, -0.7, 0, 0.028], [0, -0.79, 0.02, 0.04]]
        : [[0, 0.22, 0.03, 0.04], [0, 0.1, 0.03, 0.125], [0, -0.05, 0.04, 0.115], [0, -0.26, -0.02, 0.06], [0, -0.42, -0.07, 0.046], [0, -0.68, -0.03, 0.028], [0, -0.79, 0, 0.04]], 9, 18), (_x, y) => (y < -0.62 ? crin : pelo), 0.1),
      piel(en(esfera(0.05, 9), [0, -0.83, i < 2 ? 0.03 : 0.01], [1, 0.75, 1.15]), '#2a201a', 0),
    ), m, [x!, 0.88, z!], c));
  }
  private gualdrapa(n: number): THREE.BufferGeometry {
    const { a, b } = blason(n);
    return unir(
      piel(paño(16, 24, (u, v) => { const t = (v - 0.5) * 4.1, cae = Math.max(0, Math.abs(t) - 1.4); return [Math.sin(t) * (0.262 + cae * 0.03), 0.95 + Math.cos(t) * 0.285 - cae * 0.1, -0.5 + u * 0.72]; }), (x, y, z) => (y < 0.82 || z < -0.46 || z > 0.18 ? '#d9a441' : x > 0 === z > -0.14 ? a : b), 0.08),
      // La montura, con su respaldo.
      piel(lomo([[-0.3, 1.24, 0.12, 0.05], [-0.22, 1.21, 0.15, 0.045], [0, 1.18, 0.14, 0.03], [0.12, 1.21, 0.09, 0.045], [0.16, 1.26, 0.04, 0.05]], 14, 14), '#5a3423', 0.08),
    );
  }
  vestir(n: number): void { this.tela.geometry.dispose(); this.tela.geometry = this.gualdrapa(n); }
  /** `rapidez` en metros por segundo. */
  mover(pos: Readonly<Vec3>, rumbo: number, rapidez: number, dt: number, pasta = false): void {
    this.ubicar(pos, rumbo, dt);
    const v = rapidez, galopa = v > 5, k = dt * 4;
    this.cuerpo.position.y = galopa ? Math.abs(Math.sin(this.seg * 7)) * 0.07 : 0;
    this.cuerpo.rotation.x = galopa ? Math.sin(this.seg * 14) * 0.035 : 0;
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.seg * (galopa ? 14 : 5.5) + (galopa ? (i < 2 ? i * 0.5 : 2.5 + i * 0.4) : i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.75, v * 0.2); });
    this.cuello.rotation.x = acercar(this.cuello.rotation.x, pasta ? 1.7 : galopa ? 0.38 + Math.sin(this.seg * 14) * 0.06 : 0, k);
    this.cabeza.rotation.x = acercar(this.cabeza.rotation.x, pasta ? -0.45 + Math.sin(this.seg * 6) * 0.05 : galopa ? -0.25 : 0, k);
    this.cola.rotation.x = galopa ? 0.9 + Math.sin(this.seg * 9) * 0.1 : Math.max(0, Math.sin(this.seg * 1.3) - 0.7) * 1.2;
  }
}
export const COLOR_CABALLO: Color = '#c79a5c';
