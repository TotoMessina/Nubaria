import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { brasa, entreTonos, forma, Manto, ojazo, orejota, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { materialPersona } from '../../render/materiales';
import { como, completar } from '../../render/materias';
import { unir } from '../../render/piezas';

/** Dedos del ala, desde la muñeca: hacia afuera y hacia atrás. */
const DEDOS: [x: number, z: number][] = [[0.6, 0.02], [0.56, -0.2], [0.4, -0.36], [0.16, -0.4]];
const HUESO = como('cuero', '#33231f'), PELO = '#7a4d2c', MELENA = '#d98f45', UNA = como('cuero', '#1f1715');
/** La membrana, más clara y rojiza hacia el medio, como si la luz la atravesara. */
const membrana = (t: number) => como('cuero', entreTonos('#5b382e', '#a4604a', t));
const OJO: Ojo = { pos: [0.044, 0.031, 0.078], dir: [0.72, 0.16, 0.68], r: 0.0215, iris: '#e08a2e', pupila: 0.58, lados: 16 };

/** Membrana del codo a la muñeca, pegada al costado del cuerpo. */
const adentro = () => unir(
  piel(paño(8, 7, (u, v) => [u * 0.4, 0.02 * Math.sin(u * 3) - 0.03 * Math.sin(v * Math.PI), 0.1 + Math.sin(u * 2.4) * 0.06 - v * (0.36 + u * 0.12 - 0.09 * Math.sin(u * Math.PI))]), (_x, _y, z) => membrana((0.1 - z) / 0.25), 0.05),
  completar(piel(miembro([[0, 0, 0.1, 0.045], [0.2, 0.012, 0.155, 0.026], [0.4, 0.005, 0.145, 0.016]], 9, 10), (x) => (x < 0.16 ? PELO : HUESO), 0.05), 'pelaje'),
);
const afuera = () => unir(
  piel(paño(24, 7, (u, v) => {
    const t = u * (DEDOS.length - 1), i = Math.min(DEDOS.length - 2, Math.floor(t)), f = t - i, a = DEDOS[i]!, b = DEDOS[i + 1]!, k = v * (1 - 0.2 * Math.sin(f * Math.PI) * v);
    return [(a[0] + (b[0] - a[0]) * f) * k, -0.035 * Math.sin(f * Math.PI) * v, (a[1] + (b[1] - a[1]) * f) * k];
  }), (x, y) => membrana(0.25 - y * 22 + x * 0.3), 0.05),
  ...DEDOS.map(([x, z]) => piel(miembro([[0, 0, 0, 0.0135], [x * 0.5, 0.008, z * 0.5 + 0.02, 0.009], [x, 0, z, 0.003]], 7, 10), HUESO, 0.05)),
  piel(miembro([[0, 0, 0, 0.012], [-0.01, 0.01, 0.06, 0.009], [0, -0.015, 0.085, 0.002]], 6), UNA, 0),
);

/** Zorro volador: cara de perro, collar de pelo claro y alas de cuero. Mira hacia +z; el centro es el pecho. */
export class FiguraMurcielago {
  readonly objeto = new THREE.Group();
  private material = materialPersona();
  private parpados: THREE.Mesh;
  private ojos = new THREE.MeshBasicMaterial({ color: '#e08a2e', fog: false, side: THREE.DoubleSide });
  private cabeza = new THREE.Group();
  private boca: THREE.Mesh;
  private alas: { hombro: THREE.Group; muneca: THREE.Group; lado: number }[];
  private seg = Math.random() * 10;

  constructor() {
    const poner = (a: THREE.Object3D, g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, this.material); a.add(m); return m; };
    const suave = (g: THREE.BufferGeometry) => completar(g, 'pelaje'), cuerpo: Corte[] = [[-0.27, -0.02, 0.02, 0.02], [-0.22, -0.02, 0.07, 0.07], [-0.08, 0, 0.115, 0.11], [0.06, 0.01, 0.125, 0.12], [0.16, 0.02, 0.09, 0.09], [0.2, 0.03, 0.05, 0.05], [0.22, 0.03, 0.01, 0.01]], tono = (z: number) => entreTonos(PELO, MELENA, (z - 0.0) / 0.1);
    this.material.emissive.set('#6b4a3a');
    this.material.emissiveIntensity = 0.1;
    poner(this.objeto, forma('murcielago-cuerpo', () => {
      const p = new Manto().cubrir(cuerpo, 10, 13, (q, _n, i) => ({ largo: 0.06 + (i % 3) * 0.008, ancho: 0.03, alza: 0.01, contraste: 0.4, tramos: 3, forma: 'mechon', tono: tono(q.z), punta: entreTonos(tono(q.z), '#ffffff', 0.12) }), 0.08, 0.9);
      return unir(
        suave(piel(lomo(cuerpo, 16, 18), (_x, _y, z) => tono(z), 0.06)), p.pieza(),
        ...par(piel(miembro([[0.05, -0.04, -0.2, 0.028], [0.07, -0.05, -0.3, 0.016], [0.07, -0.08, -0.36, 0.011]], 8), HUESO, 0.05)),
        ...par(unir(...[-1, 0, 1].map((k) => piel(miembro([[0.07 + k * 0.01, -0.08, -0.36, 0.008], [0.07 + k * 0.018, -0.09, -0.395, 0.006], [0.07 + k * 0.02, -0.115, -0.4, 0.001]], 6), UNA, 0)))),
      );
    }));
    this.cabeza.position.set(0, 0.05, 0.17);
    this.objeto.add(this.cabeza);
    poner(this.cabeza, forma('murcielago-cabeza', () => {
      const p = new Manto();
      for (let f = 0; f < 2; f++) for (let i = 0; i < 13; i++) { const a = ((i + f / 2) / 13) * Math.PI * 2; p.hoja({ de: [Math.sin(a) * 0.066, 0.01 + Math.cos(a) * 0.066, 0.005 - f * 0.03], hacia: [Math.sin(a) * 0.55, Math.cos(a) * 0.55, -1], mira: [Math.sin(a), Math.cos(a), 0.2], largo: 0.062, ancho: 0.03, alza: 0.01, contraste: 0.4, tramos: 3, forma: 'mechon', tono: MELENA, punta: '#f2b973' }); }
      return unir(
        suave(piel(lomo([[-0.07, 0, 0.03, 0.03], [-0.05, 0, 0.055, 0.055], [0.02, 0.015, 0.077, 0.077], [0.08, 0.008, 0.06, 0.06], [0.13, -0.007, 0.036, 0.035], [0.18, -0.011, 0.027, 0.025], [0.2, -0.012, 0.01, 0.01]], 18, 22), (_x, _y, z, n) => entreTonos(entreTonos(PELO, '#b9804e', (-n - 0.2) * 1.5), '#5a3826', (z - 0.1) / 0.06), 0.05)), p.pieza(),
        piel(en(esfera(1, 11), [0, -0.003, 0.196], [0.019, 0.0145, 0.012]), como('piel', '#2c1b18'), 0),
        ...par(unir(...ojazo(OJO), suave(sobreojo(OJO, '#6a4128', 0.6)))),
        ...par(en(orejota(0.125, 0.04, '#5a3826', '#c98672'), [0.045, 0.062, 0], [1, 1, 1], [-0.1, 0.4, -0.42])),
        // Colmillos.
        ...par(piel(en(new THREE.ConeGeometry(0.0055, 0.026, 7), [0.014, -0.036, 0.165], [1, 1, 1], [Math.PI, 0, 0]), como('loza', '#f6eedd'), 0)),
      );
    }));
    this.boca = poner(this.cabeza, forma('murcielago-boca', () => suave(piel(miembro([[0, 0, 0, 0.028], [0, -0.004, 0.07, 0.021], [0, 0.002, 0.125, 0.013]], 10), (_x, y) => (y > 0.008 ? como('piel', '#c25a58') : '#6a4128'), 0.04))));
    this.boca.position.set(0, -0.034, 0.055);
    this.cabeza.add(new THREE.Mesh(forma('murcielago-ojos', () => unir(...par(brasa(OJO)))), this.ojos));
    this.parpados = poner(this.cabeza, forma('murcielago-parpados', () => { const [tapa, raya] = parpado(OJO, '#6a4128', como('piel', '#1c100c')); return unir(...par(unir(suave(tapa!), raya!))); }));
    this.parpados.visible = false;
    this.alas = [1, -1].map((lado) => {
      const hombro = new THREE.Group(), muneca = new THREE.Group(), g = (id: string, f: () => THREE.BufferGeometry) => forma(`murcielago-${id}${lado}`, () => (lado > 0 ? f() : par(f())[1]!));
      hombro.position.set(lado * 0.09, 0.03, 0);
      muneca.position.set(lado * 0.4, 0.005, 0.145);
      poner(hombro, g('adentro', adentro));
      poner(muneca, g('afuera', afuera));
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
    this.parpados.visible = que === 'vuela' && pestanea(this.seg / 8.5);
    this.ojos.color.set(avisa || embiste ? '#ffc24a' : '#e08a2e');
  }
}
