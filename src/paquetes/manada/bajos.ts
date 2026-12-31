import * as THREE from 'three';
import { en, esfera, lomo, miembro, par, piel, type Corte } from '../../render/animales';
import { entreTonos, type Ojo } from '../../render/manto';
import { materialModelo } from '../../render/materiales';
import { como } from '../../render/materias';
import { unir, vuelta } from '../../render/piezas';
import { acercar } from '../fauna/figura';
import { Bestia, cerrados, type G, ojos, type Punto } from './cuadrupedo';
import type { Cangrejo, Caracol, Lagarto, Robot, Salamandra, Tortuga } from './logicas';

/* ---------- Lagarto y salamandra: el mismo armazón, pegado al piso ---------- */
interface Reptil { cuerpo: Corte[]; tono: (x: number, y: number, z: number, n: number) => string; cabeza: [number, number, number]; craneo: Corte[]; ojo: Ojo; parpado: string; pata: { largo: number; r: number; ancho: number; adelante: number; atras: number; tono: string }; cola: Punto[]; encima: () => G[]; enCabeza: () => G[] }
abstract class Reptante<L extends Lagarto | Salamandra> extends Bestia<L> {
  constructor(nombre: string, protected t: Reptil) {
    super(nombre);
    this.pieza('cuerpo', () => unir(piel(lomo(t.cuerpo, 16, 22), t.tono, 0.09), ...t.encima()));
    this.cabeza.position.set(...t.cabeza);
    this.pieza('cabeza', () => unir(piel(lomo(t.craneo, 18, 20), t.tono, 0.07), ...ojos(t.ojo, t.parpado, 0.75), ...t.enCabeza()), [0, 0, 0], this.cabeza);
    this.parpados = this.pieza('parpados', cerrados(t.ojo, t.parpado), [0, 0, 0], this.cabeza);
    const { largo: a, r, ancho, adelante, atras, tono } = t.pata;
    // Las patas salen para el costado, con el codo en alto.
    this.patas = [[1, adelante], [-1, adelante], [1, atras], [-1, atras]].map(([k, z]) => this.pieza(`pata${k}`, () => { const g = unir(piel(miembro([[0, 0, 0, r * 1.2], [a * 0.45, a * 0.12, 0, r * 1.1], [a * 0.85, -a * 0.3, 0.01, r * 0.85], [a, -a * 0.62, 0.02, r * 0.8]], 9, 12), tono, 0.09), ...[-1, 0, 1].map((d) => piel(miembro([[a, -a * 0.62, 0.02, r * 0.55], [a * 1.1 + d * 0.004, -a * 0.68, 0.045 + d * 0.012 - Math.abs(d) * 0.012, r * 0.42], [a * 1.15 + d * 0.016, -a * 0.7, 0.062 + d * 0.014 - Math.abs(d) * 0.02, r * 0.18]], 5, 6), tono, 0.05))); return k! > 0 ? g : par(g)[1]!; }, [k! * ancho, t.cuerpo[2]![1], z!]));
    this.cola = this.pieza('cola', () => piel(miembro(t.cola, 10, 22), (x, y, z, n) => t.tono(x, y, z - 0.2, n), 0.09), [0, t.cuerpo[0]![1], t.cuerpo[0]![0] + 0.02]);
  }
  protected reptar(v: number): void {
    const s = this.seg * (v > 3 ? 26 : 9), f = Math.min(1, v * 0.7);
    this.patas.forEach((p, i) => { const l = i % 2 ? -1 : 1; p.rotation.y = Math.sin(s + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 * f * l; p.rotation.z = Math.max(0, Math.cos(s + (i === 0 || i === 3 ? 0 : Math.PI))) * 0.35 * f * l; });
    this.torso.rotation.y = Math.sin(s) * 0.16 * f;
    this.cola!.rotation.y = -Math.sin(s - 0.6) * 0.45 * f + Math.sin(this.seg * 1.4) * 0.14 * (1 - f);
  }
}
const OCRE = '#d98a3a', TURQUESA = '#3aa79c';
export class FiguraLagarto extends Reptante<Lagarto> {
  constructor() {
    super('lagarto', {
      cuerpo: [[-0.19, 0.075, 0.03, 0.028], [-0.14, 0.078, 0.054, 0.043], [-0.02, 0.08, 0.074, 0.052], [0.09, 0.083, 0.066, 0.05], [0.16, 0.092, 0.045, 0.041], [0.19, 0.097, 0.02, 0.022]],
      tono: (x, _y, z, n) => (n < -0.35 ? '#f0ddb0' : Math.sin(z * 58) > 0.45 ? '#7a3d22' : Math.abs(x) < 0.014 ? '#f0c46a' : entreTonos(OCRE, TURQUESA, (Math.abs(x) - 0.038) / 0.03)),
      cabeza: [0, 0.105, 0.175], craneo: [[-0.045, 0, 0.022, 0.02], [-0.02, 0.003, 0.052, 0.035], [0.025, 0.004, 0.058, 0.037], [0.07, -0.004, 0.042, 0.027], [0.105, -0.01, 0.023, 0.017], [0.117, -0.011, 0.007, 0.007]],
      ojo: { pos: [0.043, 0.018, 0.028], dir: [0.86, 0.3, 0.42], r: 0.0165, iris: '#e8b52c', pupila: 0.5, lados: 14 }, parpado: '#b86a2c',
      pata: { largo: 0.095, r: 0.0135, ancho: 0.05, adelante: 0.11, atras: -0.12, tono: '#c9793a' },
      cola: [[0, 0, 0.02, 0.032], [0, -0.008, -0.08, 0.026], [0.02, -0.04, -0.2, 0.017], [0.05, -0.058, -0.33, 0.009], [0.04, -0.062, -0.42, 0.002]],
      // La cresta.
      encima: () => Array.from({ length: 13 }, (_, i) => { const z = 0.16 - i * 0.026; return piel(en(new THREE.ConeGeometry(0.0085, 0.032 - Math.abs(i - 4) * 0.0015, 5), [0, 0.134 - Math.abs(z - 0.02) * 0.09, z], [0.6, 1, 1.2], [-0.45, 0, 0]), como('cuero', '#7a3d22'), 0.05); }),
      enCabeza: () => [...par(piel(miembro([[0, -0.018, 0.115, 0.0016], [0.026, -0.017, 0.094, 0.002], [0.05, -0.008, 0.04, 0.0012]], 5, 8), '#6a3420', 0)), ...par(piel(en(esfera(1, 6), [0.009, 0.002, 0.109], [0.003, 0.0025, 0.003]), '#3a2016', 0)), piel(en(esfera(1, 12), [0, -0.03, 0.02], [0.035, 0.016, 0.035]), '#e86a3a', 0.05)],
    });
  }
  protected posar(l: Lagarto, v: number, k: number): void {
    const duro = l.animo === 'duro', s = this.seg;
    this.reptar(v);
    // Las flexiones: así avisa que ese es su lugar.
    const sube = duro && Math.sin(s * 0.9) > -0.2 ? Math.max(0, Math.sin(s * 8)) * 0.045 : 0;
    this.torso.position.y = l.duerme ? -0.015 : sube; this.torso.rotation.x = -sube * 3.4;
    this.girar(v > 3 ? 0 : duro ? -0.28 : Math.sin(s * 0.7) > 0.7 ? -0.35 : 0, duro ? Math.max(-0.9, Math.min(0.9, l.mira)) : Math.round(Math.sin(s * 0.8) * 1.3) * 0.3, k * 1.6);
  }
}
const CARBON = '#2c2528';
export class FiguraSalamandra extends Reptante<Salamandra> {
  private llamas: THREE.Mesh[];
  constructor() {
    super('salamandra', {
      cuerpo: [[-0.27, 0.1, 0.045, 0.042], [-0.2, 0.105, 0.085, 0.068], [-0.04, 0.11, 0.115, 0.082], [0.12, 0.113, 0.102, 0.077], [0.21, 0.12, 0.072, 0.062], [0.25, 0.123, 0.03, 0.03]],
      tono: (x, y, z, n) => { const m = Math.sin(x * 34 + 1) * Math.sin(z * 25 + y * 12) + Math.sin(z * 14 + x * 9) * 0.4; return n < -0.4 ? '#e8782a' : m > 0.42 ? como('fuego', '#ff8a2a') : entreTonos(CARBON, '#5a3f3a', (n - 0.3) * 0.8); },
      cabeza: [0, 0.135, 0.235], craneo: [[-0.06, 0, 0.035, 0.03], [-0.03, 0.002, 0.082, 0.052], [0.035, 0.003, 0.096, 0.055], [0.095, -0.004, 0.08, 0.043], [0.13, -0.008, 0.046, 0.027], [0.142, -0.009, 0.014, 0.012]],
      ojo: { pos: [0.07, 0.034, 0.045], dir: [0.72, 0.4, 0.56], r: 0.025, iris: '#ffc13a', pupila: 0.58 }, parpado: '#4a3632',
      pata: { largo: 0.13, r: 0.022, ancho: 0.075, adelante: 0.14, atras: -0.17, tono: CARBON },
      cola: [[0, 0, 0.02, 0.047], [0, -0.01, -0.1, 0.042], [0.03, -0.045, -0.24, 0.032], [0.09, -0.07, -0.36, 0.02], [0.1, -0.078, -0.45, 0.005]],
      encima: () => [], enCabeza: () => [...par(piel(miembro([[0, -0.021, 0.14, 0.0022], [0.045, -0.018, 0.122, 0.003], [0.084, -0.004, 0.05, 0.0016]], 5, 9), como('fuego', '#ff6a1a'), 0)), ...par(piel(en(esfera(1, 6), [0.014, 0.008, 0.135], [0.0045, 0.0035, 0.004]), '#120c0c', 0))],
    });
    // Llamas en fila sobre el lomo: crecen cuando se enoja.
    this.llamas = [0, 1, 2, 3, 4].map((i) => this.pieza(`llama${i % 2}`, () => unir(...vuelta(3, (c, s, _a, j) => piel(en(new THREE.ConeGeometry(0.03, 0.15 + j * 0.02, 5, 3), [c * 0.02, 0.07, s * 0.02], [1, 1, 1], [s * 0.2, 0, -c * 0.2]), (_x, y) => como('fuego', y > 0.1 ? '#ffe27a' : y > 0.04 ? '#ff9a2a' : '#ff5a1a'), 0))), [0, 0.18 - Math.abs(i - 2) * 0.012, 0.15 - i * 0.085]));
  }
  protected posar(l: Salamandra, v: number, k: number): void {
    const s = this.seg, n = l.nivel, echada = l.animo === 'echada';
    this.reptar(v);
    this.torso.position.y = acercar(this.torso.position.y, echada ? -0.03 : l.animo === 'arde' ? 0.02 : 0, k);
    this.llamas.forEach((q, i) => { const f = (0.12 + n * 1.05) * (1 + Math.sin(s * 11 + i * 2.1) * 0.16) * (1 - Math.abs(i - 2) * 0.1); q.visible = n > 0.03; q.scale.set(0.4 + n * 0.8, f, 0.4 + n * 0.8); q.rotation.x = -0.2 + Math.sin(s * 7 + i) * 0.14 - Math.min(0.7, v * 0.14); });
    this.girar(echada ? 0.12 : l.animo === 'arde' ? -0.15 : 0, echada ? 0.2 : Math.max(-0.8, Math.min(0.8, l.mira)), k);
    if (this.parpados && echada) this.parpados.visible = Math.sin(s * 0.8) > -0.3 || this.parpados.visible;
  }
}

/* ---------- Cangrejo ---------- */
const ROJO = como('cuero', '#e2553a'), CREMOSO = '#f6d9b0';
export class FiguraCangrejo extends Bestia<Cangrejo> {
  private pinzas: THREE.Mesh[];
  private ojitos: THREE.Mesh;
  constructor() {
    super('cangrejo');
    this.pieza('cuerpo', () => unir(piel(en(esfera(1, 18), [0, 0.095, 0], [0.12, 0.052, 0.088]), (_x, y, _z, n) => (n < -0.3 ? CREMOSO : y > 0.13 ? como('cuero', '#f0714e') : ROJO), 0.07), ...[[-0.05, -0.03], [0.05, -0.03], [0, 0.02], [-0.07, 0.02], [0.07, 0.02]].map(([x, z]) => piel(en(esfera(1, 7), [x!, 0.141 - Math.hypot(x!, z!) * 0.16, z!], [0.011, 0.005, 0.011]), como('cuero', '#ffb08a'), 0)), ...par(piel(miembro([[0, 0.083, 0.087, 0.002], [0.016, 0.079, 0.085, 0.0024], [0.027, 0.086, 0.081, 0.001]], 5, 6), '#7a2417', 0))));
    this.ojitos = this.pieza('ojos', () => unir(...par(unir(piel(miembro([[0.032, 0, 0, 0.0075], [0.036, 0.028, 0.004, 0.006], [0.037, 0.05, 0.006, 0.007]], 7, 7), ROJO, 0.05), piel(en(esfera(0.0185, 14), [0.038, 0.062, 0.008]), como('loza', '#fbf6ea'), 0), piel(en(esfera(0.0115, 12), [0.0395, 0.064, 0.0185]), como('loza', '#1a1310'), 0), piel(en(esfera(0.0036, 7), [0.043, 0.0695, 0.0285]), '#ffffff', 0)))), [0, 0.125, 0.05]);
    this.patas = [0, 1, 2, 3, 4, 5].map((i) => { const k = i % 2 ? -1 : 1, z = -0.045 + Math.floor(i / 2) * 0.04; return this.pieza(`pata${k}`, () => { const g = piel(miembro([[0, 0, 0, 0.0125], [0.055, 0.032, 0, 0.0115], [0.1, -0.02, 0, 0.0085], [0.122, -0.082, 0, 0.002]], 7, 11), (_x, y) => (y < -0.05 ? como('cuero', '#8a2c1e') : ROJO), 0.06); return k > 0 ? g : par(g)[1]!; }, [k * 0.095, 0.085, z]); });
    this.pinzas = [1, -1].map((k) => this.pieza(`pinza${k}`, () => {
      // Una es bastante más grande que la otra.
      const t = k > 0 ? 1.25 : 0.9, g = unir(piel(miembro([[0, 0, 0, 0.015], [0.035, 0.004, 0.035, 0.0145], [0.03, 0.012, 0.075, 0.013]], 8, 9), ROJO, 0.06), ...[1, -1].map((q) => piel(en(lomo([[0, 0, 0.012, 0.014], [0.024 * t, q * 0.012, 0.023 * t, 0.018 * t], [0.055 * t, q * 0.02, 0.016 * t, 0.012 * t], [0.082 * t, q * 0.006, 0.003, 0.003]], 10, 12), [0.03, 0.013, 0.076], [1, 1, 1], [q * -0.12, -0.2, 0]), (_x, _y, z) => (z > 0.135 ? CREMOSO : ROJO), 0.06)));
      return k > 0 ? g : par(g)[1]!;
    }, [k * 0.085, 0.1, 0.055]));
  }
  protected posar(l: Cangrejo, v: number, k: number): void {
    const s = this.seg, arriba = l.animo === 'pinzas' ? l.nivel : 0;
    this.patas.forEach((p, i) => { const q = i % 2 ? -1 : 1, f = s * 17 + Math.floor(i / 2) * 2.1 + (i % 2 ? Math.PI : 0); p.rotation.z = q * Math.max(0, Math.sin(f)) * 0.45 * Math.min(1, v); p.rotation.y = q * (Math.floor(i / 2) - 1) * -0.35; });
    this.torso.position.y = Math.abs(Math.sin(s * 17)) * 0.008 * Math.min(1, v) + arriba * 0.012;
    this.torso.rotation.x = -arriba * 0.22; this.torso.rotation.z = l.animo === 'abajo' ? Math.sin(s * 26) * 0.12 : 0;
    this.pinzas.forEach((p, i) => { const q = i ? -1 : 1; p.rotation.x = acercar(p.rotation.x, arriba ? -1.25 + Math.sin(s * 9 + i * Math.PI) * 0.22 : 0.15, k * 1.5); p.rotation.y = acercar(p.rotation.y, q * (arriba ? 0.45 : -0.35), k); });
    this.ojitos.scale.y = 1 + Math.sin(s * 1.9) * 0.06; this.ojitos.rotation.z = Math.sin(s * 1.3) * 0.08;
  }
}

/* ---------- Tortuga ---------- */
const VERDE = '#7d9a55', OLIVA = como('cuero', '#6d6a34'), MIEL = como('cuero', '#c9a24e'), OJO_TORTUGA: Ojo = { pos: [0.036, 0.015, 0.032], dir: [0.8, 0.16, 0.58], r: 0.0175, iris: '#4a3218', pupila: 0.68, lados: 14 };
export class FiguraTortuga extends Bestia<Tortuga> {
  constructor() {
    super('tortuga');
    this.pieza('caparazon', () => {
      // Placas de seis lados: la del medio y una vuelta alrededor, con el borde claro.
      const centros = [[0, 0], ...vuelta(7, (c, s) => [c * 0.16, s * 0.18])];
      return unir(
        piel(en(new THREE.SphereGeometry(1, 64, 26, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.12, 0], [0.265, 0.2, 0.31]), (x, _y, z) => { const d = centros.map(([a, b]) => Math.hypot(x - a!, (z - b!) * 0.94)).sort((p, q) => p - q); return d[1]! - d[0]! < 0.022 ? MIEL : d[0]! < 0.04 ? como('cuero', '#8f8a45') : OLIVA; }, 0.1),
        piel(en(new THREE.TorusGeometry(1, 0.085, 8, 30), [0, 0.125, 0], [0.265, 0.31, 0.32], [Math.PI / 2, 0, 0]), (x, _y, z) => (Math.sin(Math.atan2(z, x) * 11) > 0 ? OLIVA : MIEL), 0.08), piel(en(esfera(1, 18), [0, 0.12, 0], [0.24, 0.045, 0.285]), '#e8d49a', 0.06),
      );
    });
    this.cabeza.position.set(0, 0.165, 0.37);
    this.pieza('cabeza', () => unir(piel(miembro([[0, -0.03, -0.16, 0.04], [0, -0.02, -0.08, 0.044], [0, 0, -0.01, 0.04]], 12, 10), VERDE, 0.08), piel(lomo([[-0.045, 0, 0.025, 0.025], [-0.02, 0.003, 0.051, 0.046], [0.025, 0.004, 0.054, 0.048], [0.065, -0.004, 0.037, 0.034], [0.084, -0.008, 0.012, 0.013]], 16, 16), (_x, _y, _z, n) => entreTonos(VERDE, '#dfe0a4', (-n - 0.2) * 1.6), 0.08), ...ojos(OJO_TORTUGA, '#5f7a40', 0.7), ...par(piel(miembro([[0, -0.018, 0.0825, 0.0016], [0.024, -0.019, 0.071, 0.0022], [0.045, -0.008, 0.035, 0.001]], 5, 7), '#3f5228', 0)), ...par(piel(en(esfera(1, 6), [0.007, 0.006, 0.081], [0.0026, 0.002, 0.002]), '#33421f', 0))), [0, 0, 0], this.cabeza);
    this.parpados = this.pieza('parpados', cerrados(OJO_TORTUGA, '#5f7a40'), [0, 0, 0], this.cabeza);
    this.patas = [[1, 0.17], [-1, 0.17], [1, -0.18], [-1, -0.18]].map(([k, z]) => this.pieza(`pata${k}`, () => { const g = unir(piel(miembro([[0, 0, 0, 0.04], [0.045, -0.02, 0.01, 0.046], [0.07, -0.07, 0.015, 0.041], [0.075, -0.1, 0.02, 0.036]], 10, 9), (_x, y, zz) => (Math.sin(y * 130) * Math.sin(zz * 130) > 0.4 ? '#5f7a40' : VERDE), 0.08), ...[-1, 0, 1].map((d) => piel(en(esfera(1, 6), [0.08 + d * 0.004, -0.1, 0.052 - Math.abs(d) * 0.006 + d * 0.002], [0.009, 0.009, 0.01]).translate(d * 0.017, 0, 0), como('cuero', '#e6dcb8'), 0))); return k! > 0 ? g : par(g)[1]!; }, [k! * 0.17, 0.11, z!]));
    this.cola = this.pieza('cola', () => piel(miembro([[0, 0, 0.04, 0.026], [0, -0.02, -0.04, 0.018], [0, -0.05, -0.09, 0.004]], 8), VERDE, 0.08), [0, 0.12, -0.29]);
  }
  protected posar(l: Tortuga, v: number, k: number): void {
    const n = l.duerme ? 0.8 : l.nivel, s = this.seg;
    // Adentro van la cabeza, las patas y la cola; el caparazón baja hasta el suelo.
    this.cabeza.position.z = 0.37 - n * 0.27; this.cabeza.position.y = 0.165 - n * 0.03; this.cabeza.scale.setScalar(1 - n * 0.35);
    this.patas.forEach((p, i) => { const q = i % 2 ? -1 : 1; p.position.x = q * (0.17 - n * 0.12); p.scale.setScalar(1 - n * 0.4); p.rotation.y = q * Math.sin(s * 5 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 * Math.min(1, v * 3); });
    this.cola!.position.z = -0.29 + n * 0.13; this.torso.position.y = -n * 0.075;
    this.girar(n > 0.2 ? 0 : -0.1 + Math.sin(s * 0.9) * 0.1, n > 0.2 ? 0 : Math.max(-0.7, Math.min(0.7, l.mira)), k * 0.5);
  }
}

/* ---------- Caracol gigante ---------- */
const BABA = '#b9a6d8', NACAR = '#6f5a9c';
export class FiguraCaracol extends Bestia<Caracol> {
  private cuernos: THREE.Group[];
  private luz = materialModelo({ vertexColors: true, roughness: 0.4, emissive: new THREE.Color('#6affc0'), emissiveIntensity: 0.12 }, 0.2);
  private concha: THREE.Group;
  constructor() {
    super('caracol');
    this.pieza('cuerpo', () => unir(
      piel(lomo([[-0.62, 0.03, 0.02, 0.015], [-0.45, 0.06, 0.12, 0.055], [-0.1, 0.1, 0.19, 0.1], [0.25, 0.12, 0.19, 0.12], [0.48, 0.2, 0.15, 0.15], [0.62, 0.31, 0.12, 0.13], [0.7, 0.35, 0.075, 0.085], [0.73, 0.35, 0.02, 0.03]], 20, 30), (x, y, z, n) => (n < -0.5 ? '#d9cbea' : Math.sin(x * 48) * Math.sin(z * 42 + y * 30) > 0.5 ? '#9c88c4' : BABA), 0.06),
      ...par(piel(miembro([[0, 0.285, 0.725, 0.004], [0.035, 0.283, 0.712, 0.005], [0.066, 0.303, 0.685, 0.002]], 6, 8), '#5f4a84', 0)), ...par(piel(miembro([[0.05, 0.29, 0.69, 0.018], [0.07, 0.26, 0.77, 0.014], [0.075, 0.235, 0.8, 0.012]], 8, 7), BABA, 0.05)), ...par(piel(en(esfera(1, 10), [0.095, 0.325, 0.66], [0.018, 0.022, 0.02]), '#e6a6cf', 0)),
    ));
    this.concha = new THREE.Group(); this.concha.position.set(0, 0.5, -0.08); this.torso.add(this.concha);
    /** La espiral: se achica al girar, y se abre un poco hacia los dos lados. */
    const vueltas = 2.6, en1 = (u: number, aire = 0): Punto => { const a = u * vueltas * Math.PI * 2 + 0.5, k = (1 - u) ** 1.15, R = 0.3 * k + 0.012; return [0.02 * Math.sin(u * 9), -Math.cos(a) * R + 0.02, -Math.sin(a) * R, (0.17 * k + 0.022) * (1 + aire)]; };
    this.pieza('concha', () => { const pts = Array.from({ length: 34 }, (_, i) => en1(i / 33)); return piel(miembro(pts, 16, 90).scale(1.15, 1, 1), (x, y, z) => (Math.sin(Math.atan2(y, z) * 9) > 0.55 ? '#a07fc8' : entreTonos(NACAR, '#c8a4dc', Math.abs(x) * 5)), 0.06); }, [0, 0, 0], this.concha);
    // Los lunares y la raya del borde, que son lo que se enciende.
    const brillo = new THREE.Mesh(unir(...Array.from({ length: 26 }, (_, i) => { const u = 0.03 + (i / 26) * 0.72, [x, y, z, r] = en1(u), a = i % 2 ? 0.75 : -0.75, d = Math.hypot(y - 0.02, z) || 1, s = Math.sin(a) * 1.15, c = Math.cos(a); return piel(en(esfera(1, 9), [x * 1.15 + s * r * 0.97, y + ((y - 0.02) / d) * c * r * 0.97, z + (z / d) * c * r * 0.97], [r * 0.2, r * 0.2, r * 0.2]), '#b8ffe0', 0); })), this.luz);
    this.concha.add(brillo);
    this.cuernos = [1, -1].map((k) => { const g = new THREE.Group(); g.position.set(k * 0.055, 0.42, 0.63); this.torso.add(g); this.pieza('cuerno', () => unir(piel(miembro([[0, -0.03, 0, 0.026], [0, 0.08, 0.02, 0.018], [0, 0.2, 0.03, 0.0165]], 9, 10), BABA, 0.05), piel(en(esfera(0.038, 16), [0, 0.23, 0.035]), como('loza', '#f8f4ff'), 0), piel(en(esfera(0.0255, 14), [0, 0.234, 0.0535]), como('loza', '#2a1f3c'), 0), piel(en(esfera(0.0085, 8), [0.009, 0.246, 0.0755]), '#ffffff', 0)), [0, 0, 0], g); return g; });
  }
  protected posar(l: Caracol, v: number, k: number): void {
    const s = this.seg, n = l.nivel, onda = Math.sin(s * 3);
    this.torso.scale.set(1, 1, 1 + onda * 0.025 * Math.min(1, v * 8));
    this.concha.rotation.set(Math.sin(s * 1.1) * 0.03, 0, Math.sin(s * 0.9) * 0.05 + l.toque * Math.sin(s * 24) * 0.09);
    this.cuernos.forEach((c, i) => { const q = i ? -1 : 1; c.scale.set(1, 0.7 + n * 0.75 + Math.sin(s * 1.4 + i) * 0.05, 1); c.rotation.set(acercar(c.rotation.x, 0.1 + n * 0.35 * Math.cos(l.mira), k * 0.5), Math.max(-1.6, Math.min(1.6, l.mira)) * Math.min(1, n * 1.5), -q * (0.22 - n * 0.08) + Math.sin(s * 1.7 + i * 1.8) * 0.07); });
    this.luz.emissiveIntensity = 0.12 + n * (0.75 + Math.sin(s * 2.2) * 0.2) + l.toque * 1.6;
    this.luz.emissive.setHSL((0.43 + l.toque * (Math.sin(s * 5) * 0.25 + 0.2)) % 1, 0.9, 0.6);
  }
}

/* ---------- Robot limpiador ---------- */
const CHAPA = como('metal', '#e4e8ee'), GOMA = como('mate', '#2a2f3a'), NARANJA = como('metal', '#f08a3a');
export class FiguraRobot extends Bestia<Robot> {
  private cepillos: THREE.Mesh[];
  private tapa = new THREE.Group();
  private cara: THREE.Mesh;
  private enojo: THREE.Mesh;
  private haz: THREE.Mesh;
  private antena: THREE.Mesh;
  constructor() {
    super('robot-limpiador');
    const redonda = (x: number, y: number, z: number, r: number) => { const s = new THREE.Shape(), a = x / 2 - r, b = z / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const g = new THREE.ExtrudeGeometry(s, { depth: y - 0.03, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 7 }); return g.rotateX(-Math.PI / 2).translate(0, 0.015, 0); };
    this.pieza('base', () => unir(piel(en(redonda(0.4, 0.17, 0.44, 0.09), [0, 0.09, 0]), (_x, y) => (y < 0.125 ? NARANJA : CHAPA), 0.03), piel(en(redonda(0.42, 0.045, 0.46, 0.09), [0, 0.07, 0]), GOMA, 0.03), ...par(piel(en(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 18), [0.2, 0.076, -0.08], [1, 1, 1], [0, 0, Math.PI / 2]), GOMA, 0.05)), ...par(piel(en(new THREE.CylinderGeometry(0.032, 0.032, 0.056, 12), [0.202, 0.076, -0.08], [1, 1, 1], [0, 0, Math.PI / 2]), CHAPA, 0)), ...[0, 1, 2].map((i) => piel(en(new THREE.BoxGeometry(0.16, 0.012, 0.012), [0, 0.15 + i * 0.028, -0.236]), GOMA, 0))));
    this.tapa.position.set(0, 0.255, 0); this.torso.add(this.tapa);
    this.tapa.add(this.cabeza);
    // La cabeza: una pantalla redondeada con dos ojos de luz.
    this.pieza('cabeza', () => unir(piel(en(redonda(0.3, 0.19, 0.25, 0.08), [0, 0.05, 0]), CHAPA, 0.03), piel(en(redonda(0.24, 0.13, 0.03, 0.013), [0, 0.08, 0.128]), como('loza', '#141a2a'), 0), piel(en(new THREE.CylinderGeometry(0.06, 0.075, 0.07, 16), [0, 0.02, 0]), GOMA, 0), ...par(piel(en(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16), [0.165, 0.145, 0], [1, 1, 1], [0, 0, Math.PI / 2]), NARANJA, 0))), [0, 0, 0], this.cabeza);
    this.antena = this.pieza('antena', () => unir(piel(miembro([[0, 0, 0, 0.007], [0, 0.07, -0.005, 0.006], [0.01, 0.13, -0.015, 0.006]], 6), GOMA, 0), piel(en(esfera(0.02, 12), [0.011, 0.145, -0.016]), como('fuego', '#ffb43a'), 0)), [0.08, 0.24, -0.04], this.cabeza);
    const luces = (c: string, alto: number) => () => { const f = como('fuego', c); return unir(...par(piel(en(esfera(1, 14), [0.053, 0.155, 0.16], [0.025, alto, 0.008]), f, 0)), piel(miembro([[-0.025, 0.107, 0.16, 0.004], [0, alto > 0.02 ? 0.1 : 0.112, 0.162, 0.005], [0.025, 0.107, 0.16, 0.004]], 6, 8), f, 0)); };
    this.cara = this.pieza('contento', luces('#6af2ff', 0.032), [0, 0, 0], this.cabeza); this.enojo = this.pieza('susto', luces('#ff5a4a', 0.012), [0, 0, 0], this.cabeza);
    this.haz = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.02).translate(0, 0, 0), new THREE.MeshBasicMaterial({ color: '#7af4ff', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.haz.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.55, 0, 1.9, 0.55, 0, 1.9], 3)); this.haz.position.set(0, 0.155, 0.165); this.cabeza.add(this.haz);
    this.cepillos = [1, -1].map((k) => this.pieza('cepillo', () => unir(piel(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), NARANJA, 0), ...vuelta(14, (c, s, a) => piel(en(new THREE.ConeGeometry(0.012, 0.095, 4), [c * 0.06, -0.014, s * 0.06], [1, 1, 1], [0, -a, -Math.PI / 2 - 0.3]), '#7fd0e8', 0.08))), [k * 0.13, 0.04, 0.23]));
  }
  protected posar(l: Robot, v: number, k: number): void {
    const s = this.seg, n = l.nivel, mira = l.animo === 'escanea';
    this.cepillos.forEach((c, i) => { c.rotation.y += (0.03 + Math.min(1, v) * 0.35) * (i ? -1 : 1); c.scale.setScalar(1 - n * 0.6); });
    // Cerrado, la cabeza se mete adentro y queda una caja.
    this.tapa.position.y = 0.255 - n * 0.17; this.tapa.scale.set(1, 1 - n * 0.15, 1);
    this.torso.position.y = Math.sin(s * 26) * 0.0025 * Math.min(1, v) + (n > 0.5 ? Math.sin(s * 40) * 0.003 : 0);
    this.cara.visible = n < 0.4 && !(s % 4.7 < 0.12); this.enojo.visible = n >= 0.4; this.antena.visible = n < 0.8; this.antena.rotation.z = Math.sin(s * 9) * 0.1 * Math.min(1, v + 0.2);
    this.haz.visible = mira; this.haz.rotation.x = Math.sin(s * 5) * 0.42 - 0.12;
    this.girar(mira ? Math.sin(s * 5) * 0.12 : l.animo === 'sigue' ? -0.15 : 0.08, n > 0.3 || mira ? 0 : Math.max(-1.2, Math.min(1.2, l.mira)), k, mira ? 0 : Math.sin(s * 0.8) > 0.7 ? 0.2 : 0);
  }
}
