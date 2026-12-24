import * as THREE from 'three';
import { en, esfera, espejo, lomo, miembro, paño, par, piel, type Corte, type Tono } from '../../render/animales';
import { unir, vuelta } from '../../render/piezas';
import { Figura } from '../fauna/dibujo';
import type { DeTierra } from '../fauna/suelo';
import { CRECE, cada, esCria, type Especie, type Res } from './reses';

type G = THREE.BufferGeometry;
type Tinte = { base: string; mancha?: string; hocico: string };
/** En el mismo orden que `COLORES`. */
const TINTES: Record<Especie, readonly Tinte[]> = {
  vacas: [{ base: '#ece8df', mancha: '#25221f', hocico: '#d9a59a' }, { base: '#7a4d2c', hocico: '#c79a86' }, { base: '#9c4a26', mancha: '#efe7da', hocico: '#dcaea0' }, { base: '#2a2725', hocico: '#6b5c58' }, { base: '#d9a441', mancha: '#f3dfa6', hocico: '#e6b8a0' }],
  ovejas: [{ base: '#ebe6da', hocico: '#4a423c' }, { base: '#9a9894', hocico: '#3c3835' }, { base: '#7d5b40', hocico: '#3b2c22' }, { base: '#34302f', hocico: '#1f1c1b' }, { base: '#eaa9b8', hocico: '#8a5a62' }],
  cabras: [{ base: '#e8e2d5', hocico: '#c9a79a' }, { base: '#b07a48', mancha: '#efe5d4', hocico: '#5b3d28' }, { base: '#85827e', hocico: '#4a4643' }, { base: '#2f2b29', mancha: '#8a6a4c', hocico: '#1f1c1a' }, { base: '#dcab4e', hocico: '#a87a4a' }],
};
interface Medida { cuerpo: Corte[]; /** Largo y grueso de las patas, a qué distancia del medio y dónde nacen. */ pata: number; grueso: number; ancho: number; adelante: number; atras: number; cuello: [number, number, number]; cabeza: number; paso: number }
const MEDIDAS: Record<Especie, Medida> = {
  vacas: { cuerpo: [[-0.66, 0.92, 0.04, 0.05], [-0.6, 0.9, 0.2, 0.2], [-0.3, 0.84, 0.26, 0.27], [0.1, 0.82, 0.27, 0.29], [0.42, 0.88, 0.21, 0.25], [0.58, 0.96, 0.12, 0.17]], pata: 0.66, grueso: 0.07, ancho: 0.16, adelante: 0.36, atras: -0.46, cuello: [0, 1, 0.52], cabeza: 1, paso: 7 },
  ovejas: { cuerpo: [[-0.4, 0.6, 0.03, 0.04], [-0.35, 0.58, 0.12, 0.13], [-0.1, 0.56, 0.15, 0.16], [0.2, 0.57, 0.14, 0.15], [0.36, 0.63, 0.08, 0.1]], pata: 0.46, grueso: 0.035, ancho: 0.095, adelante: 0.23, atras: -0.27, cuello: [0, 0.68, 0.33], cabeza: 0.62, paso: 9 },
  cabras: { cuerpo: [[-0.4, 0.66, 0.03, 0.04], [-0.35, 0.64, 0.11, 0.12], [-0.1, 0.6, 0.14, 0.16], [0.2, 0.62, 0.125, 0.15], [0.36, 0.7, 0.07, 0.1]], pata: 0.5, grueso: 0.034, ancho: 0.09, adelante: 0.23, atras: -0.27, cuello: [0, 0.76, 0.33], cabeza: 0.62, paso: 10 },
};
const ojo = (x: number, y: number, z: number) => par(unir(piel(en(esfera(0.024, 8), [x, y, z]), '#15110f', 0), piel(en(esfera(0.007, 5), [x + 0.016, y + 0.009, z + 0.012]), '#ffffff', 0)));

/** Vaca, oveja o cabra: el mismo armazón con otras medidas, y lo propio de cada una en la cabeza. */
export class FiguraRes extends Figura {
  protected cabeza = new THREE.Group();
  private patas: THREE.Mesh[];
  private cola: THREE.Mesh;
  private lana: THREE.Mesh | null = null;
  private m: Medida;
  constructor(readonly especie: Especie, color: number) {
    super();
    const m = (this.m = MEDIDAS[especie]), t = TINTES[especie][color] ?? TINTES[especie][0]!, id = `${especie}-${color}`, oveja = especie === 'ovejas', cabra = especie === 'cabras';
    // El mismo nombre que su página del cuaderno.
    this.objeto.name = especie.slice(0, -1);
    const pelo: Tono = (x, y, z, n) => (t.mancha && Math.sin(x * 7 + z * 5.3 + 1) * Math.sin(y * 8 + z * 6.1) + Math.sin(z * 9 + x * 3) * 0.35 > 0.22 ? t.mancha : n < -0.75 && !oveja ? t.hocico : t.base);
    this.parte(`${id}-cuerpo`, () => unir(
      piel(lomo(m.cuerpo, 18, 24), oveja ? '#d8c4b0' : pelo, 0.1),
      ...(oveja ? [] : [piel(en(esfera(especie === 'vacas' ? 0.13 : 0.07, 12), [0, m.cuerpo[2]![1] - m.cuerpo[2]![3] * 0.95, m.atras + 0.12], [1, 0.75, 1.1]), '#e0aba0', 0.06)]),
    ));
    if (oveja) this.lana = this.parte(`${id}-lana`, () => unir(...[-0.32, -0.16, 0, 0.16, 0.3].flatMap((z, i) => vuelta(8, (c, s) => piel(en(esfera(0.105, 8), [c * 0.135, s * 0.13, z + (i % 2 ? 0.02 : -0.02)], [1, 1, 1.05]), t.base, 0.14)))), [0, 0.59, 0]);
    this.cola = this.parte(`${id}-cola`, () => (especie === 'vacas'
      ? unir(piel(miembro([[0, 0, 0, 0.022], [0, -0.2, -0.07, 0.015], [0, -0.46, -0.07, 0.012]], 6), t.base, 0.1), piel(en(esfera(0.04, 8), [0, -0.5, -0.07], [0.8, 1.6, 0.8]), t.mancha ?? '#2a211b', 0.15))
      : piel(miembro([[0, 0, 0, 0.03], [0, cabra ? 0.05 : -0.08, -0.05, 0.028], [0, cabra ? 0.09 : -0.16, -0.06, 0.012]], 7), t.base, 0.12)), [0, m.cuerpo[0]![1] + 0.06, m.cuerpo[0]![0] + 0.03]);
    this.patas = [[1, m.adelante], [-1, m.adelante], [1, m.atras], [-1, m.atras]].map(([k, z]) => this.parte(`${id}-pata`, () => unir(
      piel(miembro([[0, 0.08, 0, m.grueso * 1.5], [0, -m.pata * 0.3, 0, m.grueso], [0, -m.pata * 0.6, 0.01, m.grueso * 0.75], [0, -m.pata * 0.9, 0, m.grueso * 0.8]], 8), oveja ? t.hocico : t.base, 0.1),
      piel(en(new THREE.CylinderGeometry(m.grueso * 0.95, m.grueso * 1.15, m.pata * 0.1, 8), [0, -m.pata * 0.95, 0.005]), '#2d2622', 0.08),
    ), [k! * m.ancho, m.pata, z!]));
    this.cabeza.position.set(...m.cuello);
    this.cabeza.scale.setScalar(m.cabeza);
    this.objeto.add(this.cabeza);
    this.parte(`${id}-cabeza`, () => {
      const cara = oveja ? t.hocico : t.base, cuerno = (g: G) => [g, espejo(g)];
      return unir(
        piel(miembro([[0, -0.12, -0.12, 0.17], [0, 0.02, 0.04, 0.13], [0, 0.1, 0.16, 0.11]], 12), oveja ? t.base : pelo, 0.12),
        piel(lomo([[0.06, 0.13, 0.06, 0.07], [0.14, 0.14, 0.115, 0.12], [0.26, 0.1, 0.1, 0.105], [0.4, 0.03, 0.075, 0.075], [0.47, 0.01, 0.05, 0.05]], 14, 20), (x, _y, z) => (z > 0.38 ? t.hocico : t.mancha && Math.abs(x) < 0.035 ? t.mancha : cara), 0.08),
        ...par(piel(en(esfera(0.011, 6), [0.026, 0.025, 0.468]), '#2a1d1a', 0)), ...ojo(0.095, 0.15, 0.24),
        ...par(piel(paño(5, 4, (u, v) => { const q = v * 2 - 1, w = 0.05 * Math.sin(Math.PI * (0.18 + u * 0.8)); return [0.09 + u * 0.17, 0.19 - u * u * (cabra ? 0.16 : 0.07) + q * w, 0.11 + q * q * 0.02]; }), cara, 0.1)),
        ...(especie === 'vacas' ? cuerno(piel(miembro([[0.06, 0.23, 0.12, 0.024], [0.14, 0.27, 0.13, 0.018], [0.17, 0.35, 0.14, 0.005]], 7), '#e6dcc4', 0.06)) : []),
        ...(cabra ? [...cuerno(piel(miembro([[0.04, 0.24, 0.14, 0.03], [0.06, 0.38, 0.06, 0.024], [0.08, 0.44, -0.08, 0.016], [0.09, 0.4, -0.2, 0.005]], 7), '#8d7f6a', 0.12)), piel(en(new THREE.ConeGeometry(0.035, 0.16, 7), [0, -0.12, 0.38], [1, 1, 0.7], [Math.PI, 0, 0]), t.base, 0.15)] : []),
        ...(oveja ? vuelta(7, (co, s) => piel(en(esfera(0.07, 8), [co * 0.07, 0.24, 0.12 + s * 0.06]), t.base, 0.14)) : []),
      );
    }, [0, 0, 0], this.cabeza);
  }
  mover(l: DeTierra, a: Res, dt: number): void {
    const c = l.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), s = this.seg, duerme = l.animo === 'duerme' && v < 0.2, cria = esCria(a), k = cria ? 0.45 + 0.5 * (a.edad / CRECE) : 1;
    this.tam = a.tam * k;
    this.ubicar([c.pos[0], c.pos[1] - (duerme ? this.m.pata * 0.7 * this.tam : 0), c.pos[2]], c.rumbo, dt);
    // Echada, las patas quedan dobladas debajo del cuerpo.
    this.patas.forEach((p, i) => { p.rotation.x = duerme ? (i < 2 ? -1.45 : 1.45) : Math.sin(s * this.m.paso * (v > 2 ? 1.8 : 1) + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.6, v * 0.5); });
    const come = l.animo === 'come' && v < 0.2 && Math.sin(s * 0.5) > -0.4, r = this.cabeza.rotation, q = Math.min(1, dt * 4);
    r.x += ((duerme ? 0.35 : come ? 1.05 + Math.sin(s * 6) * 0.05 : 0) - r.x) * q;
    r.y += ((come || duerme || v > 0.3 ? 0 : Math.round(Math.sin(s * 0.8) * 1.4) * 0.4) - r.y) * q;
    this.cabeza.position.y += (this.m.cuello[1] - (come ? this.m.pata * 0.4 : 0) - this.cabeza.position.y) * q;
    this.cola.rotation.z = Math.sin(s * 2.3) * 0.25 * (Math.sin(s * 0.4) > 0 ? 1 : 0.2);
    // La lana vuelve a crecer de a poco.
    if (this.lana) { const g = cria ? 0.85 : 0.72 + 0.28 * (1 - a.falta / cada(a)); this.lana.scale.set(g, g, 1); }
  }
}
