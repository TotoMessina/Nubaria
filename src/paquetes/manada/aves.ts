import * as THREE from 'three';
import { en, esfera, lomo, miembro, par, piel, type Corte } from '../../render/animales';
import { entreTonos, Manto, type Ojo } from '../../render/manto';
import { como } from '../../render/materias';
import { unir } from '../../render/piezas';
import { acercar } from '../fauna/figura';
import { abanico, alaDentro, alaFuera, alaPlegada, type Ala } from '../fauna/plumaje';
import { Bestia, cerrados, type G, ojos, suave } from './cuadrupedo';
import type { Buho, Grulla } from './logicas';
import type { Vivo } from './vivo';

/** Las dos alas: abiertas para volar y plegadas al costado. */
abstract class Pajaro<L extends Vivo> extends Bestia<L> {
  private alas: { hombro: THREE.Group; muneca: THREE.Group; k: number }[] = [];
  protected plegadas!: THREE.Mesh;
  protected emplumar(a: Ala, [x, y, z]: [number, number, number], cerradas: () => G): void {
    this.plegadas = this.pieza('plegadas', cerradas);
    this.alas = [1, -1].map((k) => {
      const hombro = new THREE.Group(), muneca = new THREE.Group(), lado = (f: () => G) => () => (k > 0 ? f() : par(f())[1]!);
      hombro.position.set(k * x, y, z); muneca.position.set(k * a.dentro, 0, a.frente(1)); hombro.add(muneca); this.torso.add(hombro);
      this.pieza(`dentro${k}`, lado(() => alaDentro(a)), [0, 0, 0], hombro); this.pieza(`fuera${k}`, lado(() => alaFuera(a)), [0, 0, 0], muneca);
      return { hombro, muneca, k };
    });
  }
  /** `abre`: 0 plegadas, 1 abiertas. */
  protected aletear(abre: boolean, ritmo: number, amplia: number): void {
    this.plegadas.visible = !abre;
    for (const { hombro, muneca, k } of this.alas) { hombro.visible = abre; hombro.rotation.z = k * (0.12 + Math.sin(this.seg * ritmo) * amplia); muneca.rotation.z = k * Math.sin(this.seg * ritmo - 0.9) * amplia * 0.7; }
  }
}

/* ---------- Búho ---------- */
const PLUMA = '#6d5c7e', CLARA = '#d9cde6', OSCURA = '#40354f';
const CUERPO_BUHO: Corte[] = [[0.06, 0.01, 0.03, 0.03], [0.1, 0, 0.09, 0.08], [0.2, -0.01, 0.122, 0.11], [0.31, -0.005, 0.112, 0.1], [0.39, 0, 0.08, 0.072], [0.42, 0, 0.03, 0.03]];
const OJO_BUHO: Ojo = { pos: [0.046, 0.012, 0.068], dir: [0.2, 0, 0.98], r: 0.036, iris: '#f2a52c', pupila: 0.6, lados: 20 };
const ALA_BUHO: Ala = { dentro: 0.2, fuera: 0.27, fondo: 0.19, frente: (u) => 0.03 + Math.sin(u * 1.8) * 0.03, hombro: OSCURA, medio: PLUMA, vuelo: '#5b4c6c', borde: CLARA, larga: (t) => [t > 0.5 ? OSCURA : PLUMA, CLARA] };
export class FiguraBuho extends Pajaro<Buho> {
  private patitas: THREE.Mesh;
  constructor() {
    super('buho');
    this.pieza('cuerpo', () => {
      // Pecho claro con barras, espalda oscura. Se empluma acostado: después de pararlo, la panza queda adelante.
      const tono = (_x: number, y: number, z: number) => (y < 0 ? (Math.sin(z * 75) > 0.35 ? PLUMA : CLARA) : entreTonos(PLUMA, OSCURA, y * 9));
      const p = new Manto().cubrir(CUERPO_BUHO, 11, 14, (q) => ({ largo: 0.056, ancho: 0.042, alza: 0.006, cae: 0.006, contraste: 0.45, tramos: 3, tono: tono(q.x, q.y, q.z), punta: q.y < 0 ? '#f0e8f6' : CLARA }), 0.06, 0.95);
      return unir(suave(piel(lomo(CUERPO_BUHO, 18, 16), tono, 0.05)), p.pieza()).rotateX(-Math.PI / 2);
    });
    this.pieza('timon', () => { const p = abanico(new Manto(), 5, [0, 0.13, -0.07], 0.15, 0.055, 0.1, OSCURA, CLARA); return p.pieza().applyMatrix4(new THREE.Matrix4().makeRotationX(-0.55)).translate(0, -0.05, -0.02); });
    this.cabeza.position.set(0, 0.46, 0.01);
    this.pieza('cabeza', () => {
      const p = new Manto(), D = (k: number) => [k * 0.046, 0.01, 0.055] as const;
      // Los discos de la cara: una corona de plumitas alrededor de cada ojo.
      for (const k of [1, -1]) for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, c = D(k); p.hoja({ de: [c[0] + Math.cos(a) * 0.034, c[1] + Math.sin(a) * 0.034, c[2] + 0.016], hacia: [Math.cos(a), Math.sin(a), -0.35], mira: [k * 0.25, 0, 1], largo: 0.036, ancho: 0.02, alza: 0.004, contraste: 0.35, tramos: 3, tono: CLARA, punta: PLUMA }); }
      for (let f = 0; f < 5; f++) for (let i = 0; i < 12; i++) { const a = ((i + (f % 2) / 2) / 12) * Math.PI * 2, u = 0.35 + f * 0.33, d = [Math.sin(u) * Math.cos(a), Math.cos(u), Math.sin(u) * Math.sin(a)] as const; if (d[2] > 0.55) continue; p.hoja({ de: d.map((q) => q * 0.106), hacia: [d[0] * 0.3, -1, d[2] * 0.3 - 0.2], mira: d, largo: 0.05, ancho: 0.036, alza: 0.005, contraste: 0.45, tramos: 3, tono: u > 1.2 ? PLUMA : OSCURA, punta: CLARA }); }
      // Los penachos.
      for (const k of [1, -1]) for (let i = 0; i < 4; i++) p.hoja({ de: [k * (0.052 + i * 0.009), 0.088 - i * 0.008, 0.012], hacia: [k * (0.35 + i * 0.12), 1, -0.15], mira: [0, 0.2, 1], largo: 0.085 - i * 0.012, ancho: 0.026, contraste: 0.5, tramos: 3, forma: 'mechon', tono: OSCURA, punta: PLUMA });
      return unir(suave(piel(en(esfera(0.108, 18), [0, 0, 0], [1.08, 0.96, 0.92]), PLUMA, 0.05)), p.pieza(), ...ojos(OJO_BUHO, OSCURA, 0.95), piel(lomo([[0.088, -0.018, 0.012, 0.016], [0.108, -0.026, 0.01, 0.014], [0.118, -0.044, 0.003, 0.006]], 9, 9), como('cuero', '#3a3038'), 0.02));
    }, [0, 0, 0], this.cabeza);
    this.parpados = this.pieza('parpados', cerrados(OJO_BUHO, PLUMA), [0, 0, 0], this.cabeza);
    this.patitas = this.pieza('patas', () => unir(...par(unir(suave(piel(miembro([[0.045, 0.12, 0, 0.034], [0.047, 0.05, 0.005, 0.02], [0.047, 0.015, 0.008, 0.014]], 9), CLARA, 0.05)), ...[-1, 0, 1].map((a) => piel(miembro([[0.047, 0.014, 0.008, 0.009], [0.047 + a * 0.02, 0.012, 0.04, 0.008], [0.047 + a * 0.026, 0.003, 0.055, 0.002]], 6, 6), como('cuero', '#4a3f48'), 0))))));
    this.emplumar(ALA_BUHO, [0.1, 0.34, 0.01], () => unir(...par(alaPlegada(-0.02, 0.27, 0, 0.012, 0.085, { hombro: OSCURA, medio: PLUMA, vuelo: '#5b4c6c', borde: CLARA }, OSCURA).rotateX(-1.35).translate(0.1, 0.12, -0.02))));
  }
  protected posar(l: Buho, _v: number, k: number): void {
    const s = this.seg, vuela = l.vuela;
    this.aletear(vuela, 9, 0.75);
    this.torso.rotation.x = acercar(this.torso.rotation.x, vuela ? 1.05 : 0, k);
    this.patitas.visible = !vuela;
    // Gira sólo la cabeza, de a golpes; y cuando te tiene cerca, se esponja y la ladea.
    const g = 1 + l.nivel * 0.2;
    this.torso.scale.set(acercar(this.torso.scale.x, g, k), 1 + Math.sin(s * 1.6) * 0.008, acercar(this.torso.scale.z, g, k));
    this.girar(vuela ? -0.9 : 0, l.mira, k * 1.6, l.nivel > 0.5 ? Math.round(Math.sin(s * 0.9) * 1.3) * 0.45 : 0);
  }
}

/* ---------- Grulla ---------- */
const CUERPO_GRULLA: Corte[] = [[-0.24, 0.63, 0.012, 0.014], [-0.17, 0.635, 0.06, 0.058], [-0.02, 0.63, 0.092, 0.095], [0.1, 0.65, 0.082, 0.088], [0.17, 0.685, 0.05, 0.055], [0.2, 0.7, 0.02, 0.025]];
const OJO_GRULLA: Ojo = { pos: [0.021, 0.008, 0.012], dir: [0.88, 0.08, 0.46], r: 0.0095, iris: '#6b3a1c', pupila: 0.6, lados: 12 };
const BLANCA = '#f8f6f1', TINTA = '#24232a';
const ALA_GRULLA: Ala = { dentro: 0.34, fuera: 0.44, fondo: 0.24, frente: (u) => 0.05 + Math.sin(u * 1.9) * 0.05, hombro: BLANCA, medio: BLANCA, vuelo: '#ece9e4', borde: '#ffffff', larga: (t) => (t > 0.35 ? [BLANCA, BLANCA] : [TINTA, TINTA]), dedos: true };
/** El cuello en tramos: parado, estirado y volando. Se arma una vez y se inclina entero. */
export class FiguraGrulla extends Pajaro<Grulla> {
  private cuello = new THREE.Group();
  constructor() {
    super('grulla');
    this.pieza('cuerpo', () => {
      const p = new Manto().cubrir(CUERPO_GRULLA, 9, 13, () => ({ largo: 0.07, ancho: 0.044, alza: 0.005, cae: 0.006, contraste: 0.25, tramos: 3, tono: BLANCA, punta: '#ffffff' }), 0.1, 0.92);
      // El penacho negro que le tapa la cola.
      for (let i = 0; i < 11; i++) { const k = (i - 5) / 5; p.hoja({ de: [k * 0.05, 0.665 - Math.abs(k) * 0.02, -0.15], hacia: [k * 0.35, -0.55 - (i % 2) * 0.12, -1], mira: [k * 0.4, 1, -0.2], largo: 0.2, ancho: 0.05, cae: 0.05, contraste: 0.4, tono: TINTA }); }
      return unir(suave(piel(lomo(CUERPO_GRULLA, 16, 18), BLANCA, 0.03)), p.pieza());
    });
    this.cuello.position.set(0, 0.7, 0.17); this.torso.add(this.cuello);
    this.pieza('cuello', () => suave(piel(miembro([[0, -0.05, -0.05, 0.03], [0, 0, 0, 0.046], [0, 0.09, 0.06, 0.031], [0, 0.21, 0.04, 0.024], [0, 0.33, 0.015, 0.0215], [0, 0.4, 0.035, 0.0235]], 12, 22), (_x, y, z) => entreTonos(BLANCA, TINTA, y > 0.1 && z < 0.055 ? 1 : (y - 0.06) * 12), 0.04)), [0, 0, 0], this.cuello);
    this.cuello.add(this.cabeza); this.cabeza.position.set(0, 0.41, 0.045);
    this.pieza('cabeza', () => unir(
      suave(piel(lomo([[-0.035, 0, 0.01, 0.012], [-0.02, 0.002, 0.026, 0.026], [0.012, 0.004, 0.027, 0.027], [0.04, -0.002, 0.015, 0.016]], 14, 14), (_x, y, z) => (y > 0.017 ? '#c8322e' : z < 0 ? BLANCA : TINTA), 0.04)),
      piel(lomo([[0.032, -0.002, 0.011, 0.012], [0.08, -0.008, 0.0075, 0.008], [0.145, -0.018, 0.0025, 0.003]], 9, 10), como('cuero', '#8d8a58'), 0.03), ...ojos(OJO_GRULLA, '#e8e2d6', 0.7),
    ), [0, 0, 0], this.cabeza);
    this.parpados = this.pieza('parpados', cerrados(OJO_GRULLA, '#e8e2d6'), [0, 0, 0], this.cabeza);
    this.patas = [1, -1].map((k) => this.pieza('pata', () => { const c = como('cuero', '#3a383c'); return unir(suave(piel(miembro([[0, 0.03, 0, 0.02], [0, -0.03, 0, 0.038], [0, -0.13, 0, 0.018]], 9), BLANCA, 0.04)), piel(miembro([[0, -0.1, 0, 0.011], [0, -0.3, -0.012, 0.012], [0, -0.32, -0.012, 0.013], [0, -0.56, 0, 0.0095]], 7, 12), c, 0.04), ...[-1, 0, 1].map((a) => piel(miembro([[0, -0.565, 0, 0.009], [a * 0.03, -0.575, 0.05, 0.0065], [a * 0.042, -0.578, 0.075, 0.002]], 5, 5), c, 0))); }, [k * 0.04, 0.58, 0]));
    this.emplumar(ALA_GRULLA, [0.055, 0.69, 0.04], () => unir(...par(alaPlegada(-0.27, 0.13, 0.655, 0.078, 0.085, { hombro: BLANCA, medio: BLANCA, vuelo: '#efece6', borde: '#ffffff' }, BLANCA))));
  }
  protected posar(l: Grulla, v: number, k: number): void {
    const s = this.seg, vuela = l.vuela, baila = l.animo === 'baila', t = s * 4 + l.i * Math.PI;
    this.aletear(vuela || baila, vuela ? 5.5 : 4, vuela ? 0.6 : 0.4);
    this.torso.position.y = baila ? Math.max(0, Math.sin(t)) * 0.28 : 0;
    this.torso.rotation.x = acercar(this.torso.rotation.x, vuela ? 0 : l.duerme ? 0.1 : baila ? -0.15 : 0, k);
    // Volando, el cuello va derecho para adelante y las patas para atrás.
    const come = l.animo === 'pasta' && v < 0.1 && Math.sin(s * 0.6) > 0.25;
    this.cuello.rotation.x = acercar(this.cuello.rotation.x, vuela ? 1.35 : come ? 1.95 + Math.sin(s * 6) * 0.12 : l.duerme ? -0.5 : l.nivel > 0.3 ? -0.05 : 0.2 + (baila ? Math.sin(t) * 0.5 : 0), k * 0.8);
    this.girar(vuela ? -1.25 : come ? -0.5 : l.duerme ? 0.5 : -0.15, come || vuela ? 0 : Math.max(-1, Math.min(1, l.mira)), k);
    // Dormida, y a veces quieta, se para en una pata.
    const una = !vuela && v < 0.1 && (l.duerme || Math.sin(s * 0.3 + l.i * 2) > 0.3);
    this.patas.forEach((p, i) => { p.rotation.x = acercar(p.rotation.x, vuela ? 1.5 : una && i ? 1.1 : Math.sin(s * 6 + i * Math.PI) * Math.min(0.5, v * 0.9), k); });
  }
}
