import * as THREE from 'three';
import { corteEn, en, esfera, espejo, lomo, miembro, par, piel, type Corte, type Tono } from '../../render/animales';
import { entreTonos, Manto, ojazo, orejota, parpado, pestanea, rizos, sobreojo, type Ojo } from '../../render/manto';
import { como, completar } from '../../render/materias';
import { unir } from '../../render/piezas';
import { Figura, vivo } from '../fauna/figura';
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
  vacas: { cuerpo: [[-0.68, 0.96, 0.05, 0.06], [-0.61, 0.92, 0.2, 0.21], [-0.32, 0.83, 0.275, 0.29], [0.05, 0.8, 0.285, 0.3], [0.38, 0.85, 0.235, 0.285], [0.56, 0.93, 0.15, 0.21], [0.62, 0.96, 0.05, 0.08]], pata: 0.66, grueso: 0.072, ancho: 0.155, adelante: 0.36, atras: -0.45, cuello: [0, 1.01, 0.52], cabeza: 1.08, paso: 7 },
  ovejas: { cuerpo: [[-0.4, 0.62, 0.03, 0.04], [-0.35, 0.6, 0.12, 0.13], [-0.1, 0.57, 0.155, 0.165], [0.2, 0.58, 0.145, 0.155], [0.36, 0.63, 0.08, 0.1]], pata: 0.46, grueso: 0.036, ancho: 0.09, adelante: 0.22, atras: -0.26, cuello: [0, 0.69, 0.34], cabeza: 0.72, paso: 9 },
  cabras: { cuerpo: [[-0.41, 0.69, 0.03, 0.04], [-0.35, 0.66, 0.11, 0.12], [-0.1, 0.61, 0.15, 0.165], [0.18, 0.62, 0.14, 0.165], [0.34, 0.69, 0.08, 0.11]], pata: 0.5, grueso: 0.036, ancho: 0.085, adelante: 0.22, atras: -0.26, cuello: [0, 0.77, 0.32], cabeza: 0.7, paso: 10 },
};
/** Manchas grandes y redondeadas. */
const manchado = (x: number, y: number, z: number) => Math.sin(x * 6.5 + z * 5.3 + 1) * Math.sin(y * 7.4 + z * 6.1) + Math.sin(z * 8 + x * 3) * 0.35;

/** Vaca, oveja o cabra: el mismo armazón con otras medidas, y lo propio de cada una en la cabeza. */
export class FiguraRes extends Figura {
  protected cabeza = new THREE.Group();
  private patas: THREE.Mesh[];
  private cola: THREE.Mesh;
  private lana: THREE.Mesh | null = null;
  private parpados: THREE.Mesh;
  private m: Medida;
  constructor(readonly especie: Especie, color: number, cuernos = true) {
    super();
    const m = (this.m = MEDIDAS[especie]), t = TINTES[especie][color] ?? TINTES[especie][0]!, id = `${especie}-${color}`, vaca = especie === 'vacas', oveja = especie === 'ovejas', cabra = especie === 'cabras', mat = vivo(), g0 = m.grueso, P = m.pata;
    // El mismo nombre que su página del cuaderno.
    this.objeto.name = especie.slice(0, -1);
    const suave = (g: G) => completar(g, 'pelaje'), claro = entreTonos(t.base, '#ffffff', 0.3), oscuro = entreTonos(t.base, '#1a1210', 0.35), rosa = como('piel', vaca ? '#e6aca2' : '#d99c92'), pezuna = como('cuero', vaca ? '#3a2d27' : '#2d2420');
    const pelo = (x: number, y: number, z: number, n: number) => { const b = t.mancha ? entreTonos(t.base, t.mancha, (manchado(x, y, z) - 0.1) / 0.24) : t.base; return oveja ? b : entreTonos(b, entreTonos(b, '#f3e2d2', 0.45), (-n - 0.45) * 1.8); };
    const deCara = oveja ? t.hocico : t.base, cara: Tono = (x, _y, z, n) => { const b = t.mancha ? entreTonos(t.mancha, deCara, (Math.abs(x) - 0.03) / 0.03) : deCara; return entreTonos(b, oveja ? entreTonos(t.hocico, '#ffffff', 0.12) : claro, Math.max((-n - 0.3) * 0.9, (z - 0.3) * 3)); };
    this.parte(`${id}-cuerpo`, () => {
      const p = new Manto();
      // En la cabra, pelo largo por todo el borde de la panza.
      const en1 = (x: number, y: number, z: number) => pelo(x, y, z, 0);
      if (cabra) for (const k of [1, -1]) for (let f = 0; f < 2; f++) for (let i = 0; i < 12; i++) { const z = -0.33 + i * 0.058 + f * 0.028, [, y, an, al] = corteEn(m.cuerpo, z), a = -0.62 + f * 0.42, x = Math.cos(a) * an * k, yy = y + Math.sin(a) * al; p.hoja({ de: [x * 0.97, yy, z], hacia: [k * 0.05, -1, -0.28], mira: [k, 0.1, 0], largo: 0.115 + (i % 3) * 0.014, ancho: 0.052, alza: 0.01, cae: 0.012, contraste: 0.45, tramos: 3, forma: 'mechon', tono: en1(x, yy, z), punta: entreTonos(en1(x, yy, z), '#ffffff', 0.18) }); }
      return unir(
        suave(piel(lomo(m.cuerpo, 24, oveja ? 14 : 32), oveja ? entreTonos(t.base, '#d8b8a0', 0.35) : pelo, 0.04)), ...(cabra ? [p.pieza()] : []),
        ...(oveja ? [] : [piel(en(esfera(vaca ? 0.135 : 0.07, 14), [0, m.cuerpo[2]![1] - m.cuerpo[2]![3] * 0.93, m.atras + 0.13], [1, 0.72, 1.1]), rosa, 0.03),
          ...(vaca ? [0.05, -0.05].flatMap((z) => par(piel(miembro([[0.05, 0.5, m.atras + 0.13 + z, 0.02], [0.054, 0.45, m.atras + 0.13 + z, 0.015], [0.055, 0.435, m.atras + 0.13 + z, 0.01]], 7, 5), como('piel', '#d58f88'), 0.03))) : [])]),
      );
    }, undefined, undefined, mat);
    if (oveja) this.lana = this.parte(`${id}-lana`, () => rizos([[-0.41, 0.02, 0.05, 0.05], [-0.34, 0.01, 0.125, 0.12], [-0.1, -0.01, 0.165, 0.165], [0.18, 0, 0.155, 0.16], [0.34, 0.05, 0.095, 0.115], [0.38, 0.07, 0.04, 0.05]], 78, 0.074, t.base, 0.03, 0.97), [0, 0.585, 0], undefined, mat);
    this.cola = this.parte(`${id}-cola`, () => {
      const p = new Manto();
      if (vaca) { for (let i = 0; i < 9; i++) { const a = i * 2.4; p.hoja({ de: [Math.sin(a) * 0.012, -0.42 - (i % 3) * 0.025, -0.07 + Math.cos(a) * 0.012], hacia: [Math.sin(a) * 0.2, -1, Math.cos(a) * 0.2], mira: [Math.sin(a), 0.1, Math.cos(a)], largo: 0.15, ancho: 0.045, cae: 0.012, contraste: 0.6, forma: 'mechon', tono: t.mancha ?? oscuro }); } return unir(suave(piel(miembro([[0, 0, 0, 0.026], [0, -0.2, -0.07, 0.016], [0, -0.46, -0.07, 0.012]], 8), t.base, 0.05)), p.pieza()); }
      if (oveja) return rizos([[-0.05, -0.13, 0.012, 0.03], [-0.03, -0.07, 0.03, 0.05], [0.01, -0.01, 0.02, 0.03]], 9, 0.042, t.base);
      for (let i = 0; i < 8; i++) { const a = i * 2.4; p.hoja({ de: [Math.sin(a) * 0.012, 0.02 + (i % 4) * 0.014, -0.03 - (i % 4) * 0.008], hacia: [Math.sin(a) * 0.4, 1, -0.6], mira: [Math.sin(a), 0.3, Math.cos(a) - 0.4], largo: 0.075, ancho: 0.035, contraste: 0.5, tramos: 3, forma: 'mechon', tono: t.base, punta: claro }); }
      return unir(suave(piel(miembro([[0, 0, 0, 0.03], [0, 0.05, -0.05, 0.026], [0, 0.09, -0.06, 0.01]], 8), t.base, 0.05)), p.pieza());
    }, [0, m.cuerpo[0]![1] + (vaca ? 0.06 : 0.04), m.cuerpo[0]![0] + 0.03], undefined, mat);
    // Las de adelante, con rodilla; las de atrás, con el muslo grande y el garrón hacia atrás.
    this.patas = [[1, m.adelante], [-1, m.adelante], [1, m.atras], [-1, m.atras]].map(([k, z], i) => this.parte(`${id}-pata${i < 2 ? 'a' : 'b'}`, () => {
      const media = oveja ? t.hocico : t.base, p = new Manto();
      if (cabra) for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2; p.hoja({ de: [Math.sin(a) * g0 * 1.3, -P * 0.2, Math.cos(a) * g0 * 1.3], hacia: [-Math.sin(a) * 0.15, -1, -Math.cos(a) * 0.15], mira: [Math.sin(a), 0, Math.cos(a)], largo: 0.12, ancho: 0.045, contraste: 0.4, tramos: 3, forma: 'mechon', tono: t.base, punta: claro }); }
      return unir(
        suave(piel(miembro(i < 2 ? [[0, 0.2, -0.01, g0 * 0.5], [0, 0.12, -0.01, g0 * 1.45], [0, -P * 0.1, 0, g0 * 1.55], [0, -P * 0.38, 0.005, g0 * 0.98], [0, -P * 0.5, 0.012, g0 * 1.02], [0, -P * 0.74, 0, g0 * 0.7], [0, -P * 0.9, 0.006, g0 * 0.86]]
          : [[0, vaca ? 0.24 : 0.18, 0.03, g0 * 0.5], [0, 0.13, 0.03, g0 * 1.75], [0, -P * 0.06, 0.04, g0 * 1.95], [0, -P * 0.32, 0, g0 * 1.15], [0, -P * 0.5, -g0 * 0.75, g0 * 0.92], [0, -P * 0.74, -g0 * 0.35, g0 * 0.7], [0, -P * 0.9, 0, g0 * 0.86]], 11, 16), (_x, y) => entreTonos(media, vaca && t.mancha ? '#f4efe4' : oveja ? media : oscuro, (-y - P * 0.45) / (P * 0.3)), 0.04)), ...(cabra ? [p.pieza()] : []),
        ...par(piel(en(esfera(1, 9), [g0 * 0.4, -P * 0.93, 0.012], [g0 * 0.58, P * 0.068, g0 * 1.12]), pezuna, 0.03)),
      );
    }, [k! * m.ancho, P, z!], undefined, mat));
    this.cabeza.position.set(...m.cuello);
    this.cabeza.scale.setScalar(m.cabeza);
    this.objeto.add(this.cabeza);
    // Hocico ancho en la vaca y fino en las otras dos.
    const h = vaca ? 1 : 0.74, craneo: Corte[] = [[0.02, 0.14, 0.05, 0.055], [0.08, 0.155, 0.108, 0.112], [0.18, 0.14, 0.116, 0.122], [0.29, 0.08, 0.092 * (0.4 + 0.6 * h), 0.096], [0.4, 0.028, 0.092 * h, 0.08 * (0.3 + 0.7 * h)], [0.475, 0.012, 0.088 * h, 0.069 * h], [0.51, 0.01, 0.035 * h, 0.03 * h]];
    const ojo: Ojo = { pos: [0.083, 0.165, 0.215], dir: [0.82, 0.12, 0.56], r: 0.037, iris: cabra ? '#c98a2c' : '#5a3018', pupila: cabra ? 0.55 : 0.66 };
    const parpadoDe = oveja ? entreTonos(t.hocico, '#ffffff', 0.1) : entreTonos(t.base, '#c98a78', 0.35);
    this.parte(`${id}-cabeza${cuernos}`, () => {
      const p = new Manto(), cuerno = (g: G) => [g, espejo(g)], LILA = como('piel', t.hocico), fino = como('piel', entreTonos(t.hocico, '#1a0f0c', 0.6));
      if (vaca) for (let f = 0; f < 2; f++) for (let k = -2; k <= 2; k++) p.hoja({ de: [k * 0.02, 0.268 - f * 0.004, 0.1 + f * 0.035], hacia: [k * 0.22, -0.1, 1], mira: [k * 0.2, 1, 0.3], largo: 0.115, ancho: 0.048, alza: 0.026, cae: 0.055, contraste: 0.6, forma: 'mechon', tono: t.mancha ?? oscuro });
      if (cabra) {
        for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.017 * Math.sqrt(i / 2); p.hoja({ de: [Math.sin(a) * r, -0.035, 0.37 + Math.cos(a) * r], hacia: [Math.sin(a) * 0.12, -1, -0.12], mira: [Math.sin(a), 0, Math.cos(a)], largo: 0.17, ancho: 0.04, cae: 0.02, contraste: 0.5, forma: 'mechon', tono: t.base, punta: claro }); }
      }
      const oreja = orejota(vaca ? 0.19 : 0.17, vaca ? 0.055 : 0.042, oveja ? t.hocico : t.mancha ?? t.base, oveja ? '#a5786c' : '#dba095');
      return unir(
        ...(oveja ? [rizos([[-0.17, -0.06, 0.1, 0.12], [-0.05, 0.0, 0.12, 0.13], [0.05, 0.07, 0.1, 0.1], [0.1, 0.12, 0.05, 0.06]], 22, 0.078, t.base)] : [suave(piel(miembro([[0, -0.2, -0.3, 0.05], [0, -0.13, -0.2, 0.135], [0, -0.05, -0.07, 0.165], [0, 0.05, 0.05, 0.136], [0, 0.12, 0.14, 0.105]], 16, 14), pelo, 0.04))]),
        suave(piel(lomo(craneo, 20, 22), cara, 0.04)), p.pieza(),
        // Hocico húmedo, con sus ollares y la boca, que apenas sonríe.
        piel(en(esfera(1, 16), [0, 0.022, 0.462], [0.094 * h, 0.066 * h, 0.058]), LILA, 0.03),
        ...par(piel(en(esfera(1, 9), [0.043 * h, 0.036, 0.505], [0.0165 * h, 0.012, 0.012], [0, 0.5, 0.5]), fino, 0)),
        ...par(piel(miembro([[0, -0.012 * h, 0.518, 0.0035], [0.045 * h, -0.02 * h, 0.5, 0.0042], [0.082 * h, -0.012 * h, 0.445, 0.004], [0.094 * h, 0.008, 0.4, 0.001]], 5, 10), fino, 0)),
        ...par(unir(...ojazo(ojo), suave(sobreojo(ojo, parpadoDe, 0.62)))),
        ...par(en(oreja, [0.088, vaca ? 0.205 : 0.2, 0.09], [1, 1, 1], [0.1, 0.35, vaca ? -1.5 : cabra ? -1.95 : -1.75])),
        ...(vaca ? cuerno(piel(miembro([[0.05, 0.235, 0.1, 0.028], [0.13, 0.275, 0.11, 0.022], [0.165, 0.335, 0.13, 0.014], [0.16, 0.375, 0.145, 0.004]], 9, 12), (_x, y) => como('cuero', entreTonos('#efe5cd', '#5b4a3c', (y - 0.32) / 0.05)), 0.03)) : []),
        ...(cabra && cuernos ? cuerno(piel(miembro([[0.04, 0.23, 0.12, 0.033], [0.055, 0.37, 0.05, 0.027], [0.075, 0.44, -0.08, 0.018], [0.09, 0.4, -0.2, 0.005]], 9, 24), (_x, y, z) => (Math.sin((y - z) * 95) > 0.35 ? como('cuero', '#75664f') : como('cuero', '#a3927a')), 0.05)) : []),
        ...(oveja ? [rizos([[0.02, 0.24, 0.05, 0.02], [0.09, 0.262, 0.075, 0.03], [0.16, 0.25, 0.05, 0.02]], 13, 0.05, t.base)] : []),
      );
    }, [0, 0, 0], this.cabeza, mat);
    this.parpados = this.parte(`${id}-parpados`, () => { const [tapa, raya] = parpado(ojo, parpadoDe, como('piel', '#2a1a14')); return unir(...par(unir(suave(tapa!), raya!))); }, [0, 0, 0], this.cabeza, mat);
    this.parpados.visible = false;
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
    this.cabeza.scale.setScalar(this.m.cabeza * (1 + (1 - k) * 0.45));
    // Cada tanto espanta una mosca con la cabeza.
    r.z = v < 0.3 && !duerme && Math.sin(s * 0.37) > 0.93 ? Math.sin(s * 22) * 0.09 : 0;
    this.parpados.visible = duerme || pestanea(s);
    // La lana vuelve a crecer de a poco.
    if (this.lana) { const g = cria ? 0.85 : 0.72 + 0.28 * (1 - a.falta / cada(a)); this.lana.scale.set(g, g, 1); }
  }
}
