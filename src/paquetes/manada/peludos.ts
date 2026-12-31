import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { entreTonos, Manto, type Ojo } from '../../render/manto';
import { como } from '../../render/materias';
import { unir } from '../../render/piezas';
import { acercar } from '../fauna/figura';
import { Bestia, cerrados, Cuadrupedo, mechones, ojos, suave } from './cuadrupedo';
import type { Ciervito, Gato, Mono, Pastor, Zorro } from './logicas';

const boca = (y: number, z: number, an: number, color = '#2a1712') => par(piel(miembro([[0, y, z, 0.0018], [an * 0.5, y - 0.008, z - 0.006, 0.0022], [an, y - 0.002, z - 0.022, 0.0009]], 5, 7), como('piel', color), 0));

/* ---------- Perro pastor ---------- */
const NEGRO = '#2b2726', BLANCO = '#f3eee4', FUEGO = '#a8663a', CUERPO_PERRO: Corte[] = [[-0.33, 0.46, 0.02, 0.03], [-0.28, 0.45, 0.09, 0.1], [-0.12, 0.44, 0.112, 0.115], [0.06, 0.44, 0.118, 0.135], [0.2, 0.47, 0.1, 0.125], [0.28, 0.51, 0.04, 0.06]];
const perro = (_x: number, y: number, z: number, n: number) => (z > 0.2 || n < -0.55 ? BLANCO : entreTonos(NEGRO, FUEGO, (-n - 0.35) * 4 - (y > 0.5 ? 2 : 0)));
export class FiguraPastor extends Cuadrupedo<Pastor> {
  private lengua: THREE.Mesh;
  constructor() {
    super('perro-pastor', {
      cuerpo: CUERPO_PERRO, pelo: perro, largo: 0.085, filas: 11, porFila: 13,
      cuello: [[0, 0.44, 0.16, 0.05], [0, 0.49, 0.22, 0.108], [0, 0.57, 0.29, 0.092], [0, 0.63, 0.32, 0.07]],
      cabeza: [0, 0.655, 0.33], craneo: [[-0.09, 0, 0.03, 0.035], [-0.06, 0.005, 0.074, 0.07], [0, 0.008, 0.083, 0.079], [0.06, -0.01, 0.062, 0.06], [0.105, -0.028, 0.039, 0.038], [0.165, -0.034, 0.032, 0.029], [0.182, -0.034, 0.012, 0.012]],
      cara: (x, y, z, n) => (Math.abs(x) < 0.017 + Math.max(0, z - 0.06) * 0.35 || z > 0.13 ? BLANCO : n < -0.4 ? BLANCO : entreTonos(NEGRO, FUEGO, z > 0.03 && y < -0.015 ? 1 : 0)),
      nariz: { pos: [0, -0.02, 0.18], tam: [0.0165, 0.0125, 0.012], color: '#17100f' },
      ojo: { pos: [0.05, 0.018, 0.052], dir: [0.6, 0.12, 0.79], r: 0.0205, iris: '#6f4522', pupila: 0.62 }, parpado: '#4a3a34',
      oreja: { largo: 0.092, ancho: 0.034, pos: [0.055, 0.06, -0.022], giro: [0.35, 0.25, -0.55], tono: NEGRO, dentro: '#8a5f56' },
      pata: { largo: 0.37, grueso: 0.0235, ancho: 0.066, adelante: 0.17, atras: -0.21, tono: (_x, y) => entreTonos(NEGRO, BLANCO, (-y - 0.1) / 0.07), pie: BLANCO },
      cola: { pos: [0, 0.5, -0.3], puntos: [[0, 0, 0, 0.026], [0, -0.03, -0.1, 0.04], [0, 0, -0.2, 0.038], [0, 0.05, -0.27, 0.012]], tono: (_x, _y, z) => (z < -0.18 ? BLANCO : NEGRO), pelo: 0.1 },
      // La pechera, bien peluda, y un pañuelo.
      encima: () => { const p = new Manto(); for (let f = 0; f < 5; f++) for (let k = -3; k <= 3; k++) p.hoja({ de: [k * 0.026, 0.585 - f * 0.034, 0.36 - f * 0.012 - Math.abs(k) * 0.014], hacia: [k * 0.12, -1, 0.1], mira: [k * 0.35, 0.1, 1], largo: 0.1, ancho: 0.042, alza: 0.018, cae: 0.012, contraste: 0.3, tramos: 3, forma: 'mechon', tono: BLANCO }); return [p.pieza(), piel(en(new THREE.TorusGeometry(0.083, 0.014, 7, 18), [0, 0.592, 0.302], [1, 1, 1], [1.05, 0, 0]), como('algodon', '#b8392e'), 0.05), piel(paño(4, 6, (u, v) => [(v - 0.5) * 0.14 * (1 - u), 0.575 - u * 0.1, 0.385 + Math.sin(u * 2) * 0.012 - Math.abs(v - 0.5) * 0.05]), como('algodon', '#b8392e'), 0.05)]; },
      enCabeza: () => boca(-0.052, 0.17, 0.032),
    });
    this.lengua = this.pieza('lengua', () => piel(en(esfera(1, 9), [0, -0.012, 0.012], [0.0135, 0.026, 0.005], [-0.35, 0, 0]), como('piel', '#e0707c'), 0.03), [0, -0.052, 0.158], this.cabeza);
  }
  protected posar(l: Pastor, v: number, k: number): void {
    const s = this.seg, feliz = l.animo === 'contento', guarda = l.animo === 'guarda';
    this.trote(v, 11);
    if (l.duerme) this.echar(1); else this.sentar(feliz && v < 0.2 ? 1 : 0, k);
    // De guardia baja la cabeza y clava la mirada.
    this.girar(l.duerme ? 0.4 : guarda ? 0.12 + Math.max(0, Math.sin(s * 5)) * -0.12 : feliz ? (v < 0.2 ? 0.45 : -0.05) : 0.1, Math.max(-1, Math.min(1, l.mira)) * 0.8, k, feliz && Math.sin(s * 0.7) > 0.4 ? 0.3 : 0);
    this.cola!.rotation.set(feliz ? 0.35 : guarda ? 0.1 : -0.4, feliz ? Math.sin(s * 17) * 0.75 : Math.sin(s * 2) * 0.12, 0);
    this.lengua.visible = feliz; this.lengua.scale.y = 1 + Math.sin(s * 12) * 0.2;
  }
}

/* ---------- Gato negro ---------- */
const PELO_GATO = '#26232c', CUERPO_GATO: Corte[] = [[-0.21, 0.265, 0.015, 0.02], [-0.175, 0.255, 0.057, 0.062], [-0.06, 0.24, 0.062, 0.068], [0.06, 0.245, 0.058, 0.068], [0.14, 0.265, 0.046, 0.055], [0.18, 0.28, 0.018, 0.022]];
const gato = (_x: number, _y: number, _z: number, n: number) => entreTonos(PELO_GATO, '#4a4458', (n - 0.3) * 0.8);
export class FiguraGato extends Cuadrupedo<Gato> {
  constructor() {
    super('gato-negro', {
      cuerpo: CUERPO_GATO, pelo: gato, largo: 0.034, filas: 11, porFila: 12,
      cuello: [[0, 0.25, 0.1, 0.03], [0, 0.275, 0.15, 0.05], [0, 0.315, 0.19, 0.044], [0, 0.34, 0.2, 0.036]],
      cabeza: [0, 0.365, 0.215], craneo: [[-0.055, 0, 0.018, 0.02], [-0.035, 0.002, 0.05, 0.045], [0.005, 0.004, 0.061, 0.054], [0.035, -0.004, 0.052, 0.045], [0.058, -0.013, 0.031, 0.026], [0.07, -0.015, 0.012, 0.012]],
      cara: (_x, _y, z, n) => entreTonos(PELO_GATO, '#4a4458', Math.max((n - 0.4) * 0.6, (z - 0.05) * 18)),
      nariz: { pos: [0, -0.004, 0.069], tam: [0.007, 0.0045, 0.005], color: '#b0707a' },
      ojo: { pos: [0.028, 0.012, 0.04], dir: [0.42, 0.1, 0.9], r: 0.0165, iris: '#c8e84a', pupila: 0.42 }, parpado: '#3a3546',
      oreja: { largo: 0.062, ancho: 0.027, pos: [0.034, 0.04, -0.004], giro: [0.05, 0.25, -0.28], tono: PELO_GATO, dentro: '#8a5a6a' },
      pata: { largo: 0.2, grueso: 0.013, ancho: 0.036, adelante: 0.11, atras: -0.14, tono: PELO_GATO, pie: '#322e3a' },
      cola: { pos: [0, 0.285, -0.19], puntos: [[0, 0, 0, 0.015], [0, 0.07, -0.05, 0.0155], [0, 0.17, -0.055, 0.0155], [0, 0.25, -0.02, 0.0145], [0, 0.285, 0.015, 0.006]], tono: PELO_GATO, pelo: 0.03 },
      encima: () => [piel(en(new THREE.TorusGeometry(0.043, 0.0052, 6, 18), [0, 0.318, 0.19], [1, 1, 1], [1.25, 0, 0]), como('seda', '#8a3fc4'), 0), piel(en(esfera(0.0125, 9), [0, 0.292, 0.228]), como('metal', '#f0c04a'), 0)],
      enCabeza: () => [...boca(-0.02, 0.068, 0.017, '#120e14'), ...par(unir(...[-1, 0, 1].map((a) => piel(miembro([[0.02, -0.014 + a * 0.004, 0.058, 0.0007], [0.05, -0.012 + a * 0.01, 0.055, 0.0006], [0.078, -0.018 + a * 0.017, 0.04, 0.0003]], 3, 5), '#d8d2e0', 0))))],
    });
  }
  protected posar(l: Gato, v: number, k: number): void {
    const s = this.seg, quieto = l.animo === 'sentado', acecha = l.animo === 'acecha';
    this.trote(v, 12);
    if (acecha) this.torso.position.y -= 0.035;
    this.sentar(quieto ? l.nivel : 0, k);
    // Sentado se hace el distraído: mira para otro lado, o se lame la mano.
    const lame = quieto && Math.sin(s * 0.45) > 0.35;
    this.girar(lame ? 0.75 + Math.sin(s * 7) * 0.12 : quieto ? 0.35 : acecha ? 0.05 : 0, lame ? 0.35 : quieto ? 0.7 * Math.sign(Math.sin(s * 0.33) || 1) : Math.max(-1, Math.min(1, l.mira)), k * 0.7);
    if (lame) { const p = this.patas[0]!; p.rotation.x = -1.15; p.position.z = this.t.pata.adelante + 0.02; }
    this.cola!.rotation.set(quieto ? -1 : acecha ? -1.05 : Math.sin(s * 1.3) * 0.1, 0, Math.sin(s * (quieto ? 1.6 : 2.6)) * (quieto ? 0.45 : 0.2));
  }
}

/* ---------- Zorro blanco ---------- */
const NIEVE = '#f4f6f8', SOMBRA = '#cdd6e0', CUERPO_ZORRO: Corte[] = [[-0.27, 0.33, 0.02, 0.025], [-0.22, 0.32, 0.083, 0.085], [-0.06, 0.31, 0.093, 0.1], [0.09, 0.315, 0.088, 0.102], [0.19, 0.34, 0.064, 0.08], [0.24, 0.36, 0.02, 0.03]];
const zorro = (_x: number, _y: number, _z: number, n: number) => entreTonos(SOMBRA, NIEVE, (n + 0.7) * 1.1);
export class FiguraZorro extends Cuadrupedo<Zorro> {
  constructor() {
    super('zorro-blanco', {
      cuerpo: CUERPO_ZORRO, pelo: zorro, largo: 0.07, filas: 11, porFila: 13,
      cuello: [[0, 0.32, 0.14, 0.04], [0, 0.36, 0.2, 0.082], [0, 0.42, 0.25, 0.07], [0, 0.455, 0.27, 0.05]],
      cabeza: [0, 0.475, 0.285], craneo: [[-0.07, 0, 0.025, 0.028], [-0.045, 0.003, 0.068, 0.06], [0.005, 0.004, 0.076, 0.065], [0.05, -0.012, 0.047, 0.044], [0.09, -0.026, 0.024, 0.024], [0.13, -0.03, 0.016, 0.0155], [0.14, -0.03, 0.007, 0.007]],
      cara: (_x, _y, _z, n) => entreTonos(SOMBRA, NIEVE, (n + 0.8) * 1.2),
      nariz: { pos: [0, -0.022, 0.139], tam: [0.0115, 0.0095, 0.0095], color: '#1c1a20' },
      ojo: { pos: [0.039, 0.012, 0.047], dir: [0.55, 0.12, 0.82], r: 0.0165, iris: '#5f8fb8', pupila: 0.56 }, parpado: '#dfe6ee',
      oreja: { largo: 0.098, ancho: 0.03, pos: [0.043, 0.042, -0.012], giro: [0.02, 0.25, -0.3], tono: (_x, y) => entreTonos(NIEVE, '#8f9aa8', (y - 0.075) / 0.015), dentro: '#e8c4c4' },
      pata: { largo: 0.25, grueso: 0.018, ancho: 0.05, adelante: 0.13, atras: -0.17, tono: (_x, y) => entreTonos(NIEVE, SOMBRA, (-y - 0.1) * 5), pie: NIEVE },
      cola: { pos: [0, 0.36, -0.24], puntos: [[0, 0, 0, 0.024], [0, -0.02, -0.09, 0.053], [0, -0.03, -0.2, 0.066], [0, 0, -0.3, 0.044], [0, 0.02, -0.35, 0.01]], tono: (_x, _y, z) => entreTonos(NIEVE, '#b9c6d4', (-z - 0.24) / 0.08), pelo: 0.1 },
      enCabeza: () => { const p = new Manto(); for (const k of [1, -1]) for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) p.hoja({ de: [k * (0.066 - f * 0.004), 0.01 - i * 0.017, -0.004 + f * 0.013], hacia: [k * 0.5, -0.55, -0.85], mira: [k, 0, 0.35], largo: 0.055, ancho: 0.026, alza: 0.012, contraste: 0.25, tramos: 3, forma: 'mechon', tono: NIEVE }); return [p.pieza(), ...boca(-0.04, 0.132, 0.022)]; },
    });
  }
  protected posar(l: Zorro, v: number, k: number): void {
    const s = this.seg, vuela = l.animo === 'salta', asoma = l.animo === 'asoma';
    this.trote(asoma ? 0 : v, 12);
    if (l.duerme) this.echar(1);
    // El salto: primero hacia arriba y después de cabeza.
    this.torso.rotation.x = acercar(this.torso.rotation.x, vuela ? -l.cuerpo.vel[1] * 0.2 + 0.25 : 0, k * 2);
    if (vuela) this.patas.forEach((p, i) => { p.rotation.x = i < 2 ? -0.9 : 0.9; });
    this.girar(asoma ? -0.25 : vuela ? 0.3 : Math.sin(s * 0.5) > 0.5 ? 0.6 : 0, asoma ? Math.round(Math.sin(s * 1.8) * 1.4) * 0.5 : Math.max(-1, Math.min(1, l.mira)) * 0.8, k);
    this.cola!.rotation.set(vuela ? 0.5 : -0.12, Math.sin(s * 2.1) * 0.3, 0);
  }
}

/* ---------- Ciervito moteado ---------- */
const CANELA = '#c07a45', CREMA = '#f5e8d0', CUERPO_CIERVITO: Corte[] = [[-0.31, 0.62, 0.02, 0.03], [-0.27, 0.61, 0.085, 0.095], [-0.12, 0.595, 0.108, 0.115], [0.05, 0.59, 0.105, 0.12], [0.19, 0.62, 0.085, 0.11], [0.27, 0.655, 0.03, 0.045]];
const ciervito = (_x: number, _y: number, z: number, n: number) => (z < -0.27 ? CREMA : entreTonos(CANELA, CREMA, (-n - 0.2) * 1.8));
export class FiguraCiervito extends Cuadrupedo<Ciervito> {
  constructor() {
    super('ciervito', {
      cuerpo: CUERPO_CIERVITO, pelo: ciervito, largo: 0.045, filas: 11, porFila: 12,
      cuello: [[0, 0.6, 0.14, 0.05], [0, 0.65, 0.21, 0.085], [0, 0.75, 0.275, 0.062], [0, 0.85, 0.31, 0.049], [0, 0.89, 0.32, 0.03]],
      cabeza: [0, 0.905, 0.33], craneo: [[-0.075, 0.01, 0.025, 0.028], [-0.05, 0.012, 0.06, 0.06], [0.005, 0.01, 0.07, 0.068], [0.06, -0.008, 0.051, 0.05], [0.11, -0.025, 0.034, 0.034], [0.15, -0.03, 0.029, 0.027], [0.165, -0.031, 0.011, 0.011]],
      cara: (_x, y, z, n) => entreTonos(CANELA, CREMA, Math.max((-n - 0.3) * 1.8, (z - 0.12) / 0.03, y < -0.02 ? 0.4 : 0)),
      nariz: { pos: [0, -0.022, 0.161], tam: [0.017, 0.0125, 0.011], color: '#2a1a16' },
      ojo: { pos: [0.049, 0.02, 0.043], dir: [0.8, 0.1, 0.58], r: 0.0245, iris: '#4a2a17', pupila: 0.7 }, parpado: '#d8a070',
      oreja: { largo: 0.13, ancho: 0.034, pos: [0.045, 0.055, -0.03], giro: [-0.1, 0.45, -1.05], tono: CANELA, dentro: '#f0c8b4' },
      pata: { largo: 0.52, grueso: 0.0165, ancho: 0.058, adelante: 0.17, atras: -0.21, tono: (_x, y) => entreTonos(CANELA, CREMA, (-y - 0.25) / 0.2), pie: como('cuero', '#33261f') },
      cola: { pos: [0, 0.66, -0.29], puntos: [[0, 0, 0, 0.02], [0, -0.03, -0.035, 0.026], [0, -0.08, -0.04, 0.008]], tono: CREMA, pelo: 0.045 },
      encima: () => { const p = new Manto(); for (const k of [1, -1]) for (let i = 0; i < 24; i++) { const z = -0.24 + ((i * 7) % 24) * 0.0165, a = 0.5 + (i % 4) * 0.23; const y0 = 0.6, an = 0.1, al = 0.112; p.hoja({ de: [Math.cos(a) * an * k * 1.05, y0 + Math.sin(a) * al * 1.06, z], hacia: [0, 0, -1], mira: [Math.cos(a) * k, Math.sin(a), 0], largo: 0.026, ancho: 0.021, alza: 0.006, contraste: 0.05, tramos: 3, tono: '#fff6e4' }); } return [p.pieza()]; },
      // Los dos botones donde le van a salir las astas.
      enCabeza: () => [...boca(-0.047, 0.158, 0.026), ...par(suave(piel(en(esfera(1, 9), [0.024, 0.076, 0.002], [0.0115, 0.02, 0.0115]), '#8a5a38', 0.05)))],
    });
  }
  protected posar(l: Ciervito, v: number, k: number): void {
    const s = this.seg, saluda = l.animo === 'saluda' ? l.nivel : 0, pasta = l.animo === 'pasta' && v < 0.2 && Math.sin(s * 0.4) > -0.2;
    this.trote(v, 9);
    if (l.duerme) this.echar(1);
    // La reverencia: baja las manos y la cabeza, y se queda un momento.
    this.torso.rotation.x = acercar(this.torso.rotation.x, saluda * 0.42, k); this.torso.position.y -= Math.max(0, this.torso.rotation.x) * 0.16;
    if (saluda > 0.05) { this.patas[0]!.rotation.x = -0.75 * saluda; this.patas[1]!.rotation.x = -0.25 * saluda; this.patas[2]!.rotation.x = this.patas[3]!.rotation.x = -this.torso.rotation.x; }
    this.girar(saluda ? 0.75 : pasta ? 0.55 : 0, saluda || pasta ? 0 : Math.max(-1.1, Math.min(1.1, l.mira)), k, l.manso && Math.sin(s * 0.8) > 0.5 ? 0.25 : 0);
    this.cola!.rotation.set(v > 4 ? 1.9 : 0, 0, Math.sin(s * 9) * 0.35 * Math.max(0, Math.sin(s * 0.9)));
  }
}

/* ---------- Mono ---------- */
const PARDO = '#7a5232', CARA = '#e8bd94', CUERPO_MONO: Corte[] = [[0.13, 0, 0.03, 0.03], [0.17, 0, 0.086, 0.08], [0.26, -0.005, 0.096, 0.088], [0.36, 0, 0.082, 0.072], [0.43, 0.005, 0.05, 0.048], [0.46, 0.005, 0.02, 0.02]];
const OJO_MONO: Ojo = { pos: [0.031, 0.014, 0.0735], dir: [0.24, 0.05, 0.97], r: 0.0225, iris: '#6b3f1e', pupila: 0.62 };
export class FiguraMono extends Bestia<Mono> {
  private brazos: THREE.Mesh[];
  constructor() {
    super('mono');
    const parar = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2), pelo = (_x: number, y: number, _z: number, n: number) => entreTonos(PARDO, '#d9a878', y < 0.03 && n < -0.35 ? 1 : 0);
    // Acostado para peinarlo y después parado: así la panza queda adelante.
    this.pieza('cuerpo', () => parar(unir(suave(piel(lomo(CUERPO_MONO, 18, 20), pelo, 0.05)), mechones(CUERPO_MONO, 10, 12, 0.055, pelo))));
    this.cabeza.position.set(0, 0.5, 0.01);
    this.pieza('cabeza', () => {
      const p = new Manto();
      for (let i = 0; i < 9; i++) p.hoja({ de: [(i - 4) * 0.012, 0.082 - Math.abs(i - 4) * 0.004, 0.012], hacia: [(i - 4) * 0.12, 1, -0.35], mira: [0, 0.4, 1], largo: 0.055, ancho: 0.024, contraste: 0.5, tramos: 3, forma: 'mechon', tono: PARDO });
      return unir(
        suave(piel(en(esfera(0.085, 18), [0, 0, 0], [1, 1, 0.96]), PARDO, 0.06)), p.pieza(),
        // La cara clara, con forma de corazón, y el hocico.
        ...par(piel(en(esfera(1, 14), [0.028, 0.012, 0.042], [0.042, 0.043, 0.04]), como('piel', CARA), 0.03)), piel(en(esfera(1, 16), [0, -0.03, 0.058], [0.05, 0.034, 0.04]), como('piel', CARA), 0.03),
        ...par(piel(en(esfera(1, 7), [0.0075, -0.016, 0.0955], [0.0042, 0.003, 0.003]), como('piel', '#5a3422'), 0)), ...par(piel(miembro([[0, -0.042, 0.094, 0.0018], [0.018, -0.0395, 0.089, 0.0022], [0.033, -0.031, 0.075, 0.0009]], 5, 7), como('piel', '#5a3422'), 0)),
        ...ojos(OJO_MONO, CARA, 0.85), ...par(piel(en(esfera(1, 12), [0.09, 0.006, -0.004], [0.026, 0.034, 0.012], [0, 0.5, 0]), PARDO, 0.04)), ...par(piel(en(esfera(1, 12), [0.093, 0.006, 0.004], [0.018, 0.025, 0.009], [0, 0.5, 0]), como('piel', '#d99a78'), 0.03)),
      );
    }, [0, 0, 0], this.cabeza);
    this.parpados = this.pieza('parpados', cerrados(OJO_MONO, CARA), [0, 0, 0], this.cabeza);
    const extremo = (largo: number, r: number, pie: boolean) => () => unir(suave(piel(miembro([[0, 0.02, 0, r * 0.7], [0, -0.02, 0, r * 1.3], [0, -largo * 0.5, pie ? 0.02 : -0.012, r], [0, -largo * 0.92, 0, r * 0.85]], 10, 12), PARDO, 0.05)), piel(en(esfera(1, 9), [0, -largo * 0.97, pie ? 0.024 : 0.004], pie ? [r * 1.1, r * 0.6, r * 2.3] : [r * 1.05, r * 1.35, r * 0.95]), como('piel', '#c08a64'), 0.04));
    this.patas = [1, -1].map((k) => this.pieza('pierna', extremo(0.19, 0.027, true), [k * 0.05, 0.19, 0]));
    this.brazos = [1, -1].map((k) => this.pieza('brazo', extremo(0.27, 0.0215, false), [k * 0.088, 0.4, 0]));
    this.cola = this.pieza('cola', () => suave(piel(miembro([[0, 0, 0, 0.018], [0, -0.04, -0.1, 0.017], [0, 0.04, -0.22, 0.016], [0, 0.18, -0.25, 0.015], [0, 0.27, -0.19, 0.014], [0, 0.26, -0.12, 0.013], [0, 0.2, -0.13, 0.006]], 9, 26), PARDO, 0.05)), [0, 0.2, -0.07]);
  }
  protected posar(l: Mono, v: number, k: number): void {
    const s = this.seg, copia = l.animo === 'imita', aire = !l.cuerpo.enSuelo, baja = l.duerme ? 1 : l.nivel;
    this.patas.forEach((p, i) => { p.rotation.x = aire ? (i ? 0.5 : -0.5) : baja > 0.3 ? -1.3 * baja : Math.sin(s * 11 + i * Math.PI) * Math.min(0.8, v * 0.6); });
    this.torso.position.y = -0.12 * baja + (v > 0.4 && !aire ? Math.abs(Math.sin(s * 11)) * 0.02 : 0);
    this.torso.rotation.x = acercar(this.torso.rotation.x, baja * 0.25 + (copia ? 0 : 0.18), k);
    // En el aire levanta los brazos; quieto, se rasca la cabeza.
    const rasca = copia && !aire && v < 0.3 && baja < 0.2 && Math.sin(s * 0.8) > 0.55;
    this.brazos.forEach((b, i) => { const l1 = i ? -1 : 1; b.rotation.x = acercar(b.rotation.x, aire ? -2.9 : rasca && !i ? -3 : baja > 0.3 ? -0.7 : Math.sin(s * 11 + (i ? 0 : Math.PI)) * Math.min(0.7, v * 0.5), k * 1.5); b.rotation.z = acercar(b.rotation.z, l1 * (aire ? 0.35 : rasca && !i ? -0.1 + Math.sin(s * 18) * 0.06 : 0.16), k); });
    this.girar(l.duerme ? 0.5 : 0, copia ? 0 : Math.max(-1, Math.min(1, l.mira)), k, copia ? Math.round(Math.sin(s * 0.9)) * 0.28 : 0);
    this.cola!.rotation.set(0, Math.sin(s * 1.6) * 0.3, Math.sin(s * 1.1) * 0.2);
  }
}
