import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { corteEn, en, esfera, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { brasa, entreTonos, forma, Manto, ojazo, orejota, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { materialPersona } from '../../render/materiales';
import { como, completar } from '../../render/materias';
import { pieza, tallada, unir, type Tres } from '../../render/piezas';
import { alaDentro, alaFuera, alaPlegada, type Ala } from '../fauna/plumaje';
import type { Albor } from './albor';
import type { Pizpa } from './pizpa';
import type { Topon } from './topon';

type Malla = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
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

/** Pelo corto repartido sobre un cuerpo: casi sin contraste, para que sea pelo y no escamas. */
const pelaje = (cortes: Corte[], filas: number, porFila: number, largo: number, tono: (x: number, y: number, z: number, n: number) => string, contraste = 0.3) =>
  new Manto().cubrir(cortes, filas, porFila, (p, n, i) => ({ largo: largo * (0.85 + (i % 4) * 0.1), ancho: largo * 0.42, alza: largo * 0.07, cae: largo * 0.05, contraste, tramos: 3, forma: 'mechon', tono: tono(p.x, p.y, p.z, n.y) }), 0.08, 0.92);
const suave = (g: THREE.BufferGeometry) => completar(g, 'pelaje');

/** Jabalí. */
const OJO_JABALI: Ojo = { pos: [0.098, 0.04, 0.165], dir: [0.72, 0.16, 0.68], r: 0.031, iris: '#c9702a', pupila: 0.52, lados: 16 };
const CUERPO_JABALI: Corte[] = [[-0.7, 0.62, 0.03, 0.04], [-0.63, 0.62, 0.17, 0.19], [-0.4, 0.61, 0.255, 0.26], [-0.05, 0.62, 0.28, 0.285], [0.25, 0.68, 0.285, 0.33], [0.48, 0.68, 0.21, 0.27], [0.62, 0.65, 0.12, 0.16], [0.66, 0.65, 0.04, 0.05]];
export class FiguraTopon extends Figura {
  private material = materialPersona();
  private ojo = new THREE.MeshStandardMaterial({ color: '#c9702a', roughness: 0.2, emissive: '#e8963c', emissiveIntensity: 0.35, side: THREE.DoubleSide });
  private torso = new THREE.Group();
  private cabeza = new THREE.Group();
  private parpados: Malla;
  private patas: Malla[];
  constructor() {
    super();
    this.objeto.name = 'jabali';
    this.material.emissive.set('#6b5240');
    this.material.emissiveIntensity = 0.05;
    this.objeto.add(this.torso);
    const BASE = '#59432f', CLARO = '#92735a', NEGRO = '#2b2019', CERDA = '#33261e', PEZUNA = como('cuero', '#241b16');
    const pelo = (_x: number, y: number, z: number, n: number) => entreTonos(entreTonos(BASE, CLARO, (-n - 0.1) * 1.4), NEGRO, (y - 0.78 + Math.max(0, z) * 0.12) / 0.16);
    this.sumar(forma('jabali-cuerpo', () => {
      const p = pelaje(CUERPO_JABALI, 13, 16, 0.12, pelo, 0.2);
      // Crin de cerdas sobre el lomo, y la cola con su borla.
      for (let i = 0; i < 34; i++) { const t = i / 33, z = 0.56 - t * 1.0, [, y, , al] = corteEn(CUERPO_JABALI, z); p.hoja({ de: [((i * 7) % 5 - 2) * 0.013, y + al - 0.015, z], hacia: [((i * 3) % 5 - 2) * 0.1, 1, -0.85], mira: i % 3 ? [i % 3 === 1 ? 1 : -1, 0.2, 0.35] : [0, 0.6, 1], largo: 0.2 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.62)) + 0.03, ancho: 0.06, cae: 0.02, contraste: 0.5, forma: 'mechon', tono: CERDA, punta: '#7a5c44' }); }
      for (let i = 0; i < 6; i++) { const a = i * 1.05; p.hoja({ de: [0.015, 0.45, -0.755], hacia: [Math.sin(a) * 0.25, -1, Math.cos(a) * 0.25], mira: [Math.sin(a), 0, Math.cos(a)], largo: 0.1, ancho: 0.035, contraste: 0.4, tramos: 3, forma: 'mechon', tono: CERDA }); }
      return unir(suave(piel(lomo(CUERPO_JABALI, 20, 24), pelo, 0.06)), p.pieza(), suave(piel(miembro([[0, 0.72, -0.64, 0.024], [0, 0.66, -0.73, 0.017], [0.02, 0.54, -0.76, 0.012], [0.015, 0.44, -0.755, 0.012]], 7), BASE, 0.05)));
    }), this.material, [0, 0, 0], this.torso);
    this.cabeza.position.set(0, 0.66, 0.5);
    this.torso.add(this.cabeza);
    const craneo: Corte[] = [[-0.16, 0.03, 0.06, 0.08], [-0.08, 0.03, 0.155, 0.185], [0.08, 0.005, 0.165, 0.18], [0.2, -0.04, 0.12, 0.13], [0.33, -0.08, 0.08, 0.09], [0.43, -0.1, 0.068, 0.07], [0.46, -0.1, 0.066, 0.068]];
    const cara = (_x: number, y: number, z: number, n: number) => entreTonos(entreTonos(entreTonos(BASE, CLARO, (-n - 0.1) * 1.3), NEGRO, (y - 0.08) / 0.1), '#8a6653', (z - 0.24) / 0.14), HOCICO = como('piel', '#b27a6b');
    this.sumar(forma('jabali-cabeza', () => {
      const p = new Manto();
      // Mejillas peludas y flequillo.
      for (const k of [1, -1]) for (let f = 0; f < 3; f++) for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.36; p.hoja({ de: [k * Math.cos(a) * 0.15, 0.0 + Math.sin(a) * 0.15, 0.1 - f * 0.055], hacia: [k * 0.35, -0.45, -1], mira: [k * Math.cos(a), Math.sin(a), 0.1], largo: 0.13, ancho: 0.05, alza: 0.022, contraste: 0.35, tramos: 3, forma: 'mechon', tono: entreTonos(CLARO, BASE, (i + 1) / 4), punta: CLARO }); }
      for (let k = -2; k <= 2; k++) p.hoja({ de: [k * 0.028, 0.178 - Math.abs(k) * 0.004, 0.02], hacia: [k * 0.2, 0.35, 1], mira: [k * 0.2, 1, 0], largo: 0.11, ancho: 0.05, alza: 0.02, cae: 0.06, contraste: 0.5, tramos: 4, forma: 'mechon', tono: CERDA, punta: '#7a5c44' });
      return unir(
        suave(piel(lomo(craneo, 18, 22), cara, 0.05)), p.pieza(),
        // Hocico, plano y húmedo, con sus dos agujeros.
        piel(en(esfera(1, 18), [0, -0.1, 0.462], [0.078, 0.076, 0.032]), HOCICO, 0.03),
        ...par(piel(en(esfera(0.017, 9), [0.028, -0.095, 0.489], [0.8, 1.25, 0.5]), como('piel', '#4a2620'), 0)),
        suave(piel(miembro([[0, -0.13, 0.06, 0.07], [0, -0.165, 0.2, 0.066], [0, -0.168, 0.33, 0.046], [0, -0.16, 0.4, 0.028]], 10), CLARO, 0.05)),
        ...par(piel(miembro([[0.055, -0.15, 0.31, 0.02], [0.095, -0.15, 0.345, 0.019], [0.118, -0.095, 0.355, 0.014], [0.106, -0.035, 0.34, 0.003]], 9), como('loza', '#efe4c8'), 0.03)),
        ...par(unir(...ojazo(OJO_JABALI), suave(sobreojo(OJO_JABALI, '#4a3626', 0.42)),
          // Ceño.
          suave(piel(miembro([[0.05, 0.07, 0.205, 0.006], [0.085, 0.088, 0.192, 0.016], [0.118, 0.1, 0.16, 0.014], [0.13, 0.1, 0.13, 0.004]], 7, 9), NEGRO, 0.04)))),
        ...par(en(orejota(0.17, 0.058, BASE, '#b98474'), [0.1, 0.13, -0.02], [1, 1, 1], [0, 0.45, -0.5])),
      );
    }), this.material, [0, 0, 0], this.cabeza);
    this.sumar(forma('jabali-ojos', () => unir(...par(brasa(OJO_JABALI)))), this.ojo, [0, 0, 0], this.cabeza);
    this.parpados = this.sumar(forma('jabali-parpados', () => { const [tapa, raya] = parpado(OJO_JABALI, '#4a3626', como('piel', '#1c120d')); return unir(...par(unir(suave(tapa!), raya!))); }), this.material, [0, 0, 0], this.cabeza);
    this.parpados.visible = false;
    this.patas = [[-0.15, 0.32], [0.15, 0.32], [-0.15, -0.43], [0.15, -0.43]].map(([x, z], i) => this.sumar(forma(`jabali-pata${i < 2}`, () => unir(
      suave(piel(miembro(i < 2 ? [[0, 0.24, 0, 0.03], [0, 0.14, 0, 0.1], [0, 0, 0.01, 0.108], [0, -0.18, 0, 0.06], [0, -0.3, 0.012, 0.047], [0, -0.4, 0.005, 0.038], [0, -0.465, 0.02, 0.044]]
        : [[0, 0.26, 0.02, 0.03], [0, 0.15, 0.02, 0.115], [0, 0, 0.035, 0.13], [0, -0.16, -0.04, 0.068], [0, -0.27, -0.055, 0.046], [0, -0.4, -0.02, 0.038], [0, -0.465, 0, 0.044]], 12, 18), (_x, y) => entreTonos(BASE, NEGRO, (-y - 0.1) / 0.22), 0.06)),
      ...par(piel(en(esfera(1, 9), [0.021, -0.48, i < 2 ? 0.032 : 0.012], [0.03, 0.032, 0.054]), PEZUNA, 0.03)),
    )), this.material, [x!, 0.51, z!]));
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
    this.parpados.visible = mareado || pestanea(this.seg);
    this.material.color.set(t.helado > 0 ? '#a8d4ee' : '#ffffff');
    // De noche los ojos reflejan la luz, y más cuando está por embestir.
    this.ojo.emissiveIntensity = mareado ? 0.05 : avisa || embiste ? 1.6 : 0.35;
  }
}

/** Urraca. */
const CUERPO_URRACA: Corte[] = [[-0.25, 0.24, 0.012, 0.012], [-0.18, 0.23, 0.052, 0.048], [-0.06, 0.212, 0.092, 0.088], [0.06, 0.222, 0.096, 0.097], [0.14, 0.265, 0.07, 0.075], [0.19, 0.3, 0.052, 0.055], [0.225, 0.315, 0.012, 0.012]];
const OJO_URRACA: Ojo = { pos: [0.042, 0.334, 0.232], dir: [0.8, 0.12, 0.58], r: 0.0165, iris: '#6b4a2e', pupila: 0.6, lados: 14 };
const NEGRO_AZUL = '#1b2030', BLANCA = '#f3f0e8';
const ALA_URRACA: Ala = { dentro: 0.17, fuera: 0.26, fondo: 0.15, frente: (u) => 0.02 + Math.sin(u * 1.8) * 0.03, hombro: BLANCA, medio: '#20304f', vuelo: '#24508c', borde: '#4f8fd0', larga: (t) => (t > 0.3 ? [BLANCA, NEGRO_AZUL] : ['#24508c', '#4f8fd0']) };
export class FiguraPizpa extends Figura {
  private material = materialPersona();
  private alas: Malla[];
  private plegadas: Malla;
  private parpados: Malla;
  private carga: Malla;
  constructor(color: Color) {
    super();
    this.objeto.name = 'urraca';
    const tono = (x: number, y: number, z: number) => (z < 0.09 && z > -0.17 && (y < 0.215 || (Math.abs(x) > 0.06 && y < 0.25)) ? BLANCA : NEGRO_AZUL), PICO = como('cuero', '#2a2a30');
    this.sumar(forma('urraca-cuerpo', () => {
      const p = new Manto().cubrir(CUERPO_URRACA, 8, 12, (q) => { const t = tono(q.x, q.y, q.z); return { largo: 0.052, ancho: 0.034, alza: 0.006, cae: 0.006, contraste: t === BLANCA ? 0.28 : 0.6, tramos: 3, tono: t, punta: t === BLANCA ? '#ffffff' : '#34405c' }; }, 0.12, 0.9), cola = new Manto();
      // Cola larga y escalonada, con brillo verde azulado.
      for (let i = 3; i >= 0; i--) for (const k of i ? [1, -1] : [0]) cola.hoja({ de: [k * i * 0.012, 0.242 - i * 0.004, -0.17], hacia: [k * i * 0.075, 0.03, -1], mira: [0, 1, 0], largo: 0.42 - i * 0.06, ancho: 0.05, contraste: 0.45, tono: '#1c6470', punta: '#5a4596' });
      // Unas plumitas paradas en la nuca.
      for (let k = -1; k <= 1; k++) p.hoja({ de: [k * 0.012, 0.38, 0.19], hacia: [k * 0.25, 0.4, -1], mira: [0, 1, 0.3], largo: 0.05, ancho: 0.02, contraste: 0.5, tramos: 3, forma: 'mechon', tono: NEGRO_AZUL, punta: '#34405c' });
      return unir(
        suave(piel(lomo(CUERPO_URRACA, 16, 18), (x, y, z) => tono(x, y, z), 0.04)), p.pieza(), cola.pieza('seda'),
        suave(piel(en(esfera(0.0615, 16), [0, 0.326, 0.215], [0.93, 0.95, 1.05]), NEGRO_AZUL, 0.04)),
        piel(lomo([[0.262, 0.327, 0.0185, 0.0165], [0.3, 0.326, 0.0135, 0.0135], [0.345, 0.319, 0.0075, 0.008], [0.372, 0.31, 0.002, 0.002]], 9, 10), PICO, 0.03), piel(lomo([[0.262, 0.314, 0.0145, 0.008], [0.31, 0.312, 0.009, 0.006], [0.355, 0.309, 0.002, 0.002]], 8, 7), PICO, 0.03),
        ...par(unir(...ojazo(OJO_URRACA), suave(sobreojo(OJO_URRACA, '#2c3448', 0.68)))),
        // Patas recogidas.
        ...par(unir(suave(piel(miembro([[0.035, 0.155, -0.02, 0.02], [0.038, 0.12, -0.04, 0.012]], 8, 4), NEGRO_AZUL, 0.04)), piel(miembro([[0.038, 0.13, -0.035, 0.008], [0.04, 0.095, -0.07, 0.007], [0.04, 0.088, -0.11, 0.0055]], 7), PICO, 0.03), ...[-1, 0, 1].map((k) => piel(miembro([[0.04, 0.088, -0.11, 0.005], [0.04 + k * 0.012, 0.08, -0.132, 0.002]], 5, 3), PICO, 0)))),
      );
    }), this.material);
    this.parpados = this.sumar(forma('urraca-parpados', () => { const [tapa, raya] = parpado(OJO_URRACA, '#3a4358', como('piel', '#0a0a10')); return unir(...par(unir(suave(tapa!), raya!))); }), this.material);
    this.parpados.visible = false;
    const ala = () => unir(alaDentro(ALA_URRACA), alaFuera(ALA_URRACA).translate(ALA_URRACA.dentro, 0, ALA_URRACA.frente(1)));
    this.alas = [-1, 1].map((k) => this.sumar(forma(`urraca-ala${k}`, () => (k > 0 ? ala() : par(ala())[1]!)), this.material, [k * 0.06, 0.27, 0.05]));
    this.plegadas = this.sumar(forma('urraca-plegadas', () => unir(...par(alaPlegada(-0.27, 0.12, 0.245, 0.075, 0.056, ALA_URRACA, NEGRO_AZUL)))), this.material);
    this.plegadas.visible = false;
    this.carga = this.sumar(completar(pieza(tallada(new THREE.BoxGeometry(0.13, 0.13, 0.13, 2, 2, 2), 0.008), color, [0, 0, 0]), 'mate'), this.material, [0, 0.015, -0.1]);
  }
  actualizar(p: Pick<Pizpa, 'pos' | 'vel' | 'rumbo' | 'botin'> & { animo: string; apoyada?: boolean }, dt: number): void {
    this.ubicar(p.pos, p.rumbo, dt);
    const golpe = this.seg * (p.animo === 'baja' ? 13 : 20), aleteo = Math.sin(golpe) * 0.75 + 0.12;
    this.plegadas.visible = !!p.apoyada;
    this.parpados.visible = pestanea(this.seg);
    this.alas.forEach((a, i) => { const k = i ? 1 : -1; a.visible = !p.apoyada; a.rotation.set(Math.cos(golpe) * 0.22, 0, k * aleteo); });
    this.objeto.rotation.x = Math.max(-0.5, Math.min(0.5, -p.vel[1] * 0.07));
    this.carga.visible = !!p.botin;
  }
}

/** Ciervo. */
const OJO_CIERVO: Ojo = { pos: [0.059, 0.036, 0.062], dir: [0.84, 0.1, 0.52], r: 0.0275, iris: '#4a2a17', pupila: 0.68, lados: 16 };
const CUERPO_CIERVO: Corte[] = [[-0.59, 1, 0.03, 0.04], [-0.54, 0.99, 0.125, 0.145], [-0.36, 0.97, 0.175, 0.205], [-0.08, 0.935, 0.165, 0.185], [0.2, 0.955, 0.17, 0.225], [0.38, 1, 0.13, 0.19], [0.48, 1.05, 0.07, 0.1], [0.51, 1.06, 0.02, 0.03]];
export class FiguraAlbor extends Figura {
  private material = materialPersona();
  private cuello = new THREE.Group();
  private cabeza = new THREE.Group();
  private parpados: Malla;
  private orejas: Malla[];
  private patas: Malla[];
  private cola: Malla;
  /** `manta`: es de alguien y lleva una sobre el lomo. */
  constructor(manta = false) {
    super();
    this.objeto.name = 'ciervo';
    const PELO = '#a86a3c', PANZA = '#ecd6b4', OSCURO = '#74452a', CREMA = '#f4e6cc', HASTA = (y: number) => como('cuero', entreTonos('#86644a', '#ead9b6', (y - 0.4) / 0.2));
    const pelo = (_x: number, y: number, z: number, n: number) => (z < -0.55 ? CREMA : entreTonos(entreTonos(PELO, PANZA, (-n - 0.25) * 1.9), OSCURO, (y - 1.07) / 0.14));
    this.sumar(forma('ciervo-cuerpo', () => {
      const p = pelaje(CUERPO_CIERVO, 11, 12, 0.07, pelo, 0.16);
      // Las motas claras del lomo.
      for (const k of [1, -1]) for (let i = 0; i < 13; i++) { const z = -0.42 + i * 0.055, [, y, an, al] = corteEn(CUERPO_CIERVO, z), a = 0.62 + (i % 3) * 0.24, n = [Math.cos(a) * k, Math.sin(a), 0]; p.hoja({ de: [Math.cos(a) * an * k * 1.02, y + Math.sin(a) * al * 1.02, z], hacia: [0, 0, -1], mira: n, largo: 0.036, ancho: 0.028, alza: 0.003, contraste: 0.1, tramos: 3, tono: CREMA }); }
      return unir(suave(piel(lomo(CUERPO_CIERVO, 20, 26), pelo, 0.05)), p.pieza());
    }), this.material);
    if (manta) this.sumar(forma('ciervo-manta', () => completar(estampa(paño(18, 28, (u, v) => { const t = (v - 0.5) * 3.5; return [Math.sin(t) * 0.212, 0.945 + Math.cos(t) * 0.243, -0.3 + u * 0.48]; }), (_x, y, z) => como('lana', z < -0.26 || z > 0.14 || y < 0.94 ? '#e0b354' : Math.abs(z + 0.06) < 0.04 ? '#e9dcc0' : '#a33d34'), 0.05), 'lana')), this.material);
    this.cola = this.sumar(forma('ciervo-cola', () => { const p = new Manto(); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.02; p.hoja({ de: [Math.sin(a) * r, -0.02 - (i % 4) * 0.022, -0.04 + Math.cos(a) * r], hacia: [Math.sin(a) * 0.35, -1, -0.35 + Math.cos(a) * 0.25], mira: [Math.sin(a), 0.1, Math.cos(a)], largo: 0.085, ancho: 0.04, contraste: 0.25, tramos: 3, forma: 'mechon', tono: Math.cos(a) < -0.2 ? PELO : CREMA }); } return unir(suave(piel(miembro([[0, 0.02, 0.02, 0.03], [0, -0.05, -0.04, 0.036], [0, -0.12, -0.05, 0.012]], 9), CREMA, 0.04)), p.pieza()); }), this.material, [0, 1.06, -0.55]);
    this.cuello.position.set(0, 1.04, 0.36);
    this.objeto.add(this.cuello);
    this.sumar(forma('ciervo-cuello', () => {
      const p = new Manto();
      // Pechera de pelo largo y claro.
      for (let f = 0; f < 5; f++) for (let k = -2; k <= 2; k++) p.hoja({ de: [k * 0.034, 0.24 - f * 0.065, 0.205 - f * 0.018 - Math.abs(k) * 0.016], hacia: [k * 0.12, -1, -0.12], mira: [k * 0.45, -0.1, 1], largo: 0.11, ancho: 0.046, alza: 0.014, cae: 0.008, contraste: 0.25, tramos: 3, forma: 'mechon', tono: entreTonos(CREMA, PELO, Math.abs(k) / 4) });
      return unir(suave(piel(miembro([[0, -0.11, -0.07, 0.05], [0, -0.08, -0.04, 0.095], [0, 0.03, 0.03, 0.135], [0, 0.2, 0.12, 0.098], [0, 0.37, 0.165, 0.074], [0, 0.48, 0.18, 0.062]], 16, 18), (_x, y, z) => entreTonos(PELO, CREMA, (z - 0.1 - y * 0.3) / 0.07), 0.05)), p.pieza());
    }), this.material, [0, 0, 0], this.cuello);
    this.cabeza.position.set(0, 0.46, 0.18);
    this.cuello.add(this.cabeza);
    this.sumar(forma('ciervo-cabeza', () => unir(
      suave(piel(en(lomo([[-0.1, 0.03, 0.03, 0.035], [-0.07, 0.03, 0.062, 0.07], [0.01, 0.028, 0.081, 0.089], [0.09, 0.01, 0.066, 0.072], [0.18, -0.02, 0.043, 0.048], [0.255, -0.038, 0.037, 0.039], [0.285, -0.042, 0.018, 0.02]], 18, 24), [0, 0, 0], [1, 1, 1], [0.22, 0, 0]),
        (x, _y, z, n) => entreTonos(entreTonos(PELO, CREMA, Math.max((-n - 0.25) * 1.8, (z - 0.2) / 0.05)), OSCURO, Math.abs(x) < 0.03 && z > 0.05 && z < 0.2 && n > 0.2 ? 0.6 : 0), 0.04)),
      piel(en(esfera(1, 12), [0, -0.077, 0.283], [0.025, 0.019, 0.016]), como('piel', '#2c1c18'), 0),
      ...par(piel(miembro([[0, -0.108, 0.281, 0.0022], [0.018, -0.114, 0.268, 0.0026], [0.033, -0.108, 0.235, 0.0022], [0.036, -0.1, 0.215, 0.0006]], 5, 7), como('piel', '#5a3626'), 0)),
      ...par(unir(...ojazo(OJO_CIERVO), suave(sobreojo(OJO_CIERVO, '#c99468', 0.84)))),
      // Astas de tres puntas.
      ...par(unir(
        piel(miembro([[0.032, 0.085, -0.02, 0.023], [0.1, 0.22, -0.07, 0.02], [0.2, 0.36, -0.08, 0.017], [0.23, 0.5, -0.02, 0.013], [0.19, 0.62, 0.04, 0.004]], 9, 20), (_x, y) => HASTA(y), 0.05),
        piel(miembro([[0.05, 0.12, -0.03, 0.015], [0.075, 0.17, 0.05, 0.013], [0.08, 0.26, 0.11, 0.004]], 8), (_x, y) => HASTA(y + 0.33), 0.05),
        piel(miembro([[0.19, 0.35, -0.08, 0.014], [0.22, 0.4, 0.02, 0.011], [0.21, 0.48, 0.08, 0.004]], 8), (_x, y) => HASTA(y + 0.1), 0.05),
      )),
    )), this.material, [0, 0, 0], this.cabeza);
    this.parpados = this.sumar(forma('ciervo-parpados', () => { const [tapa, raya] = parpado(OJO_CIERVO, '#c99468', como('piel', '#2a1710')); return unir(...par(unir(suave(tapa!), raya!))); }), this.material, [0, 0, 0], this.cabeza);
    this.parpados.visible = false;
    this.orejas = [-1, 1].map((k) => this.sumar(forma('ciervo-oreja', () => orejota(0.18, 0.046, PELO, '#ecc4ae')), this.material, [k * 0.055, 0.08, -0.04], this.cabeza));
    this.patas = [[-0.09, 0.28], [0.09, 0.28], [-0.1, -0.42], [0.1, -0.42]].map(([x, z], i) => this.sumar(forma(`ciervo-pata${i < 2}`, () => unir(
      suave(piel(miembro(i < 2 ? [[0, 0.22, 0, 0.02], [0, 0.12, 0, 0.072], [0, 0, 0, 0.076], [0, -0.22, 0.01, 0.043], [0, -0.42, 0.017, 0.035], [0, -0.66, 0, 0.022], [0, -0.79, 0.014, 0.028]]
        : [[0, 0.24, 0.03, 0.03], [0, 0.13, 0.03, 0.098], [0, -0.02, 0.05, 0.106], [0, -0.22, -0.01, 0.054], [0, -0.38, -0.08, 0.036], [0, -0.64, -0.035, 0.022], [0, -0.79, 0, 0.028]], 11, 20), (_x, y) => entreTonos(PELO, CREMA, (-y - 0.42) / 0.3), 0.05)),
      ...par(piel(en(esfera(1, 8), [0.013, -0.827, i < 2 ? 0.024 : 0.008], [0.019, 0.033, 0.035]), como('cuero', '#2f231d'), 0)),
    )), this.material, [x!, 0.86, z!]));
  }
  actualizar(a: Pick<Albor, 'cuerpo'> & { animo: string }, dt: number): void {
    const c = a.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), pasta = a.animo === 'pasta' && v < 0.3, k = dt * 4;
    this.ubicar(c.pos, c.rumbo, dt);
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.seg * (v > 3 ? 14 : 5) + (v > 3 ? (i < 2 ? 0 : 2.4) : i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.7, v * 0.25); });
    // Pastando baja la cabeza; si oye a alguien, la levanta y apunta las orejas.
    this.cuello.rotation.x = acercar(this.cuello.rotation.x, pasta ? 2 : v > 3 ? 0.35 : 0, k);
    this.cabeza.rotation.x = acercar(this.cabeza.rotation.x, pasta ? -0.5 + Math.sin(this.seg * 7) * 0.05 : v > 3 ? -0.2 : 0, k);
    this.orejas.forEach((o, i) => { const l = i ? 1 : -1; o.rotation.set(a.animo === 'mira' ? 0.15 : -0.35, l * 0.5, -l * (a.animo === 'mira' ? 0.75 : 1.15) + Math.max(0, Math.sin(this.seg * 2.3 + i * 2) - 0.93) * 4); });
    this.parpados.visible = pestanea(this.seg);
    this.cola.rotation.x = v > 3 ? 1.9 : Math.max(0, Math.sin(this.seg * 1.7) - 0.8) * 2;
  }
}
