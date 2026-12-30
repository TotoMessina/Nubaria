import * as THREE from 'three';
import { en, esfera, lomo, miembro, par, piel, type Corte } from '../../render/animales';
import { entreTonos, Manto, ojazo, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { como, completar } from '../../render/materias';
import { unir } from '../../render/piezas';
import { acercar, Figura, vivo } from './figura';
import type { DeTierra } from './suelo';

type G = THREE.BufferGeometry;
type Punto = [number, number, number];

const PLUMAJES = [
  { cuerpo: '#a4562a', claro: '#d99a55', cola: '#54291a', pecho: '#cf8a48', ojo: '#d9831f' },
  { cuerpo: '#e6dfd0', claro: '#fbf8f0', cola: '#c3b8a4', pecho: '#f6f1e6', ojo: '#d9831f' },
  { cuerpo: '#3a3540', claro: '#8d8794', cola: '#201d26', pecho: '#5b5560', ojo: '#d86a1c' },
  { cuerpo: '#8a3217', claro: '#eba43a', cola: '#14493c', pecho: '#43201a', ojo: '#e0902a' },
] as const;
export const GALLO = 3;
/** Alto de la cadera: ahí gira el cuerpo cuando se agacha a picotear. */
const CADERA = 0.172;
const CUERPO: Corte[] = [[-0.205, 0.375, 0.01, 0.016], [-0.165, 0.34, 0.062, 0.072], [-0.09, 0.283, 0.112, 0.114], [0, 0.254, 0.13, 0.128], [0.08, 0.264, 0.119, 0.124], [0.14, 0.302, 0.085, 0.1], [0.172, 0.335, 0.035, 0.05]];
const OJO: Ojo = { pos: [0.0385, 0.152, 0.056], dir: [0.84, 0.08, 0.54], r: 0.0185, iris: '#d9831f' };
/** El cuello, en el lugar de la cabeza: alto, adelante y radio. */
const CUELLO: [y: number, z: number, r: number][] = [[-0.1, -0.05, 0.062], [-0.05, -0.02, 0.079], [0.03, 0.018, 0.062], [0.09, 0.032, 0.052], [0.14, 0.036, 0.05]];
const enCuello = (y: number): [z: number, r: number] => { const i = Math.max(0, Math.min(CUELLO.length - 2, CUELLO.findIndex(([a]) => a > y) - 1)), a = CUELLO[i]!, b = CUELLO[i + 1]!, t = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

export class FiguraGallina extends Figura {
  private cuerpo = new THREE.Group();
  private cabeza = new THREE.Group();
  private alas: THREE.Mesh[];
  private patas: THREE.Mesh[];
  private parpados: THREE.Mesh;
  private porte: number;
  private baja = 0;
  constructor(readonly tipo: number) {
    super();
    this.objeto.name = 'gallina';
    const c = PLUMAJES[tipo]!, gallo = tipo === GALLO, id = `gallina-${tipo}`, m = vivo();
    const ROJO = como('piel', '#cc2f2a'), PICO = como('cuero', '#e8a33c'), PATA = como('cuero', '#e0983a');
    const deCuerpo = (x: number, y: number, z: number) => (z > 0.02 && y < 0.34 ? entreTonos(c.cuerpo, c.pecho, (z - 0.02) / 0.1) : entreTonos(c.cuerpo, c.claro, Math.abs(Math.sin(x * 61 + z * 37)) * 0.22));
    this.cuerpo.position.y = CADERA;
    this.objeto.add(this.cuerpo);
    this.parte(`${id}-cuerpo`, () => {
      const p = new Manto().cubrir(CUERPO, 9, 13, (q, n, i) => (Math.abs(n.x) > 0.8 && q.y < 0.3 && q.z < 0.03 && q.z > -0.1 && i % 2 ? null : {
        largo: 0.078 - Math.max(0, q.z) * 0.12, ancho: 0.062 - Math.max(0, q.z) * 0.09, alza: 0.014, cae: 0.012, tramos: 3, tono: deCuerpo(q.x, q.y, q.z), punta: entreTonos(deCuerpo(q.x, q.y, q.z), c.claro, 0.55),
      }), 0.1, 0.9);
      if (gallo) {
        // La cola del gallo: plumas largas en arco, con brillo verde, y otras más cortas que las tapan.
        const verdes = [c.cola, '#1f6a52', '#2f8a68'].map((v) => como('seda', v)), larga = [-2, -1, 0, 1, 2].flatMap((k) => [0, 1].map((n) => piel(miembro([[k * 0.012, 0.335, -0.15, 0.022], [k * 0.03, 0.505 - n * 0.055, -0.245, 0.024], [k * 0.045, 0.52 - n * 0.095, -0.365 - n * 0.02, 0.018], [k * 0.055, 0.385 - n * 0.07, -0.44, 0.002]], 4, 8), (_x, y, z) => verdes[z > -0.2 ? 0 : y > 0.47 ? 2 : 1]!, 0.1)));
        for (let k = -4; k <= 4; k++) p.hoja({ de: [k * 0.017, 0.375 - Math.abs(k) * 0.012, -0.11], hacia: [k * 0.16, 0.12, -1], mira: [k * 0.12, 1, 0.1], largo: 0.15, ancho: 0.028, cae: 0.08, tramos: 4, tono: c.claro, punta: '#f6c860', forma: 'mechon' });
        return unir(completar(piel(lomo(CUERPO, 18, 20), deCuerpo, 0.06), 'pelaje'), p.pieza(), ...larga).translate(0, -CADERA, 0);
      }
      // La de la gallina: un abanico corto, en dos capas.
      for (let n = 0; n < 2; n++) for (let k = -3; k <= 3; k++) p.hoja({ de: [k * 0.011, 0.36 - n * 0.018, -0.165 + n * 0.02], hacia: [k * 0.2, 0.78 - n * 0.12, -0.62], mira: [k * 0.16, 0.6, 0.78], largo: 0.135 - Math.abs(k) * 0.009 - n * 0.045, ancho: 0.054, cae: 0.02, tramos: 4, tono: n ? c.cuerpo : c.cola, punta: n ? c.claro : entreTonos(c.cola, c.cuerpo, 0.5) });
      return unir(completar(piel(lomo(CUERPO, 18, 20), deCuerpo, 0.06), 'pelaje'), p.pieza()).translate(0, -CADERA, 0);
    }, [0, 0, 0], this.cuerpo, m);
    this.alas = [1, -1].map((k) => this.parte(`${id}-ala${k}`, () => {
      const p = new Manto(), ala: Corte[] = [[-0.07, -0.05, 0.006, 0.02], [-0.035, -0.048, 0.015, 0.05], [0.03, -0.035, 0.019, 0.058], [0.075, -0.02, 0.008, 0.028]];
      // Tres capas: las del vuelo, largas y oscuras, las del medio, y las chiquitas del hombro.
      for (let i = 0; i < 6; i++) p.hoja({ de: [0.01 - i * 0.0005, -0.09 + i * 0.013, -0.012 - i * 0.004], hacia: [0, 0.05 + i * 0.022, -1], mira: [1, 0.12, 0], largo: 0.18 - i * 0.012, ancho: 0.037, alza: 0.006, cae: 0.022, tramos: 4, tono: c.cola, punta: entreTonos(c.cola, c.claro, 0.3) });
      for (let i = 0; i < 6; i++) p.hoja({ de: [0.016, -0.092 + i * 0.016, 0.04 - Math.abs(i - 3) * 0.008], hacia: [0, 0.02 + i * 0.04, -1], mira: [1, 0.15, 0.05], largo: 0.105 - Math.abs(i - 2) * 0.006, ancho: 0.037, alza: 0.008, cae: 0.014, tramos: 3, tono: c.cuerpo, punta: c.claro });
      for (let f = 0; f < 3; f++) for (let i = 0; i < 5 - f; i++) p.hoja({ de: [0.017 - f * 0.002, -0.082 + i * 0.019 + f * 0.0095, 0.042 + f * 0.019 - Math.abs(i - (4 - f) / 2) * 0.007], hacia: [0, -0.1 + i * 0.05, -1], mira: [1, 0.2, 0.2], largo: 0.052 - f * 0.005, ancho: 0.034, alza: 0.006, cae: 0.008, tramos: 3, tono: entreTonos(c.cuerpo, c.claro, 0.45), punta: c.claro });
      const g = unir(completar(piel(lomo(ala, 8, 9), c.cuerpo, 0.06), 'pelaje'), p.pieza());
      return k > 0 ? g : par(g)[1]!;
    }, [k * 0.121, 0.315 - CADERA, 0.02], this.cuerpo, m));
    this.cabeza.position.set(0, 0.325 - CADERA, 0.105);
    this.cuerpo.add(this.cabeza);
    const cara = gallo ? '#c8452c' : c.claro, ojo = { ...OJO, iris: c.ojo };
    this.parte(`${id}-cabeza`, () => {
      const p = new Manto(), filas = gallo ? 7 : 6;
      // El cuello se cubre de abajo hacia arriba: cada vuelta tapa la raíz de la anterior.
      for (let f = 0; f < filas; f++) for (let k = 0; k < 12; k++) {
        const y = -0.055 + (f / (filas - 1)) * 0.165, [z, r] = enCuello(y), a = ((k + (f % 2) / 2) / 12) * Math.PI * 2, s = Math.sin(a), co = Math.cos(a);
        if (co > 0.72 && y > 0.075) continue;
        p.hoja({ de: [s * (r - 0.003), y, z + co * (r - 0.003)], hacia: [s * 0.35, -1, co * 0.35 - 0.12], mira: [s, 0.32, co], largo: gallo ? 0.088 : 0.062, ancho: gallo ? 0.03 : 0.042, alza: 0.008, cae: 0.006, tramos: 3, forma: gallo ? 'mechon' : 'pluma', tono: gallo ? entreTonos('#c8611f', c.claro, f / filas) : entreTonos(c.pecho, c.cuerpo, f / filas), punta: gallo ? '#f6c860' : c.claro });
      }
      const alto = gallo ? 1.55 : 1;
      return unir(
        completar(piel(miembro(CUELLO.map(([y, z, r]) => [0, y, z, r] as [number, number, number, number]), 12, 10), (_x, y) => entreTonos(c.pecho, c.cuerpo, (y + 0.05) / 0.15), 0.06), 'pelaje'),
        completar(piel(en(esfera(0.055, 18), [0, 0.146, 0.038], [0.94, 0.97, 1.04]), (_x, y, z) => entreTonos(c.cuerpo, cara, (z - 0.03) / 0.05 + (0.15 - y) * 6), 0.05), 'pelaje'), p.pieza(),
        // Pico corto y gordito, en dos partes.
        piel(lomo([[0.07, 0.14, 0.02, 0.02], [0.09, 0.139, 0.0175, 0.0165], [0.11, 0.132, 0.011, 0.0105], [0.125, 0.123, 0.003, 0.004]], 10, 9), PICO, 0.03),
        piel(lomo([[0.07, 0.122, 0.0145, 0.008], [0.092, 0.12, 0.011, 0.007], [0.109, 0.117, 0.004, 0.003]], 8, 6), como('cuero', '#c07c28'), 0.03),
        // Cresta de lóbulos, barbillas y la piel roja alrededor del ojo.
        ...([[0.074, 0.011], [0.054, 0.017], [0.03, 0.0185], [0.006, 0.014]] as const).map(([z, r]) => piel(en(esfera(r, 8), [0, 0.189 + r * 0.55 * alto + (z < 0.06 ? 0.003 : -0.008), z], [0.42, 1.15 * alto, 0.86]), ROJO, 0.05)),
        piel(en(esfera(0.03, 8), [0, 0.19, 0.036], [0.2, 0.5 * alto, 1.25]), ROJO, 0.05),
        ...par(piel(en(esfera(0.0125, 8), [0.0095, 0.1 - (gallo ? 0.012 : 0), 0.081], [0.5, gallo ? 2 : 1.35, 0.85], [0.1, 0, 0.12]), ROJO, 0.05)),
        ...par(piel(en(esfera(0.0255, 11), [ojo.pos[0] - 0.0025, 0.148, ojo.pos[2] - 0.002], [0.42, 1, 1.04], [0, -0.55, 0]), como('piel', gallo ? '#d8402f' : '#dd6a52'), 0.04)),
        ...par(unir(...ojazo(ojo), sobreojo(ojo, como('piel', gallo ? '#cf4a36' : '#e08a6c')))),
      );
    }, [0, 0, 0], this.cabeza, m);
    this.parpados = this.parte(`${id}-parpados`, () => unir(...par(unir(...parpado(ojo, como('piel', gallo ? '#cf4a36' : '#e08a6c'), como('piel', '#4a1f18'))))), [0, 0, 0], this.cabeza, m);
    this.parpados.visible = false;
    this.patas = [1, -1].map((k) => this.parte(`${id}-pata`, () => {
      const p = new Manto(), dedo = (a: number, l: number): G => piel(miembro([[0, -0.158, 0.004, 0.0105], [Math.sin(a) * l * 0.5, -0.158, 0.004 + Math.cos(a) * l * 0.5, 0.0095], [Math.sin(a) * l, -0.1635, 0.004 + Math.cos(a) * l, 0.0065]] as [number, number, number, number][], 6, 5), (x, _y, z) => (Math.hypot(x, z) > l * 0.92 ? como('cuero', '#8a5a26') : PATA), 0.04);
      // El calzón de plumas.
      for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) { const a = ((i + f / 2) / 8) * Math.PI * 2, s = Math.sin(a), co = Math.cos(a), de: Punto = [s * (0.036 + f * 0.006), -0.014 + f * 0.026, co * (0.036 + f * 0.006)]; p.hoja({ de, hacia: [-s * 0.32, -1, -co * 0.32], mira: [s, 0.1, co], largo: 0.052, ancho: 0.034, tramos: 3, tono: c.cuerpo, punta: c.claro }); }
      return unir(p.pieza(), completar(piel(miembro([[0, 0.05, 0, 0.05], [0, -0.01, 0, 0.038], [0, -0.05, 0, 0.018]], 8, 6), c.cuerpo, 0.06), 'pelaje'),
        piel(miembro([[0, -0.03, 0, 0.0125], [0, -0.09, -0.003, 0.0095], [0, -0.156, 0.003, 0.0115]], 7, 6), PATA, 0.04), dedo(-0.55, 0.055), dedo(0, 0.064), dedo(0.55, 0.055), dedo(Math.PI, 0.034));
    }, [k * 0.054, CADERA, 0], this.objeto, m));
    this.porte = gallo ? 1.18 : 1;
  }
  actualizar(g: DeTierra, dt: number): void {
    const c = g.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), huye = g.animo === 'huye', duerme = g.animo === 'duerme' && v < 0.2, s = this.seg, r = this.cabeza.rotation, t = this.cuerpo;
    this.baja = acercar(this.baja, duerme ? 0.115 : 0, dt * 3);
    this.ubicar(c.pos, c.rumbo, dt, this.porte);
    const paso = s * (huye ? 24 : 11), anda = Math.min(1, v);
    // Echada, las patas quedan debajo de las plumas.
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(paso + i * Math.PI) * Math.min(0.75, v * 0.55); p.scale.y = 1 - this.baja * 5.4; p.position.y = CADERA * (1 - this.baja * 5.4) + 0.001; });
    // Picotea dos o tres veces y levanta la cabeza a mirar.
    const come = g.animo === 'come' && Math.sin(s * 0.9) > -0.35, pica = come ? Math.max(0, Math.sin(s * 9)) : 0;
    t.position.y = CADERA - this.baja + Math.abs(Math.sin(paso)) * anda * 0.01;
    t.rotation.x = acercar(t.rotation.x, come ? 0.62 : huye ? 0.12 : 0, dt * 7);
    // Se bambolea al andar, y sola respira.
    t.rotation.z = Math.sin(paso) * anda * 0.07;
    t.scale.setScalar(1 + (duerme ? Math.sin(s * 1.6) * 0.014 : Math.sin(s * 2.4) * 0.006));
    r.x = acercar(r.x, duerme ? 0.55 : come ? 1.38 + pica * 0.42 : huye ? 0.3 : 0, dt * 9);
    r.y = acercar(r.y, come || duerme || v > 0.3 ? 0 : Math.round(Math.sin(s * 1.3) * 1.6) * 0.45, dt * 14);
    // De vez en cuando ladea la cabeza, curiosa.
    r.z = acercar(r.z, come || duerme || v > 0.3 ? 0 : Math.sin(s * 0.7) > 0.6 ? 0.32 : 0, dt * 12);
    this.cabeza.position.z = 0.105 + (v > 0.2 && !huye ? Math.sin(paso * 2) * 0.02 : 0);
    this.parpados.visible = duerme || pestanea(s);
    this.alas.forEach((a, i) => { const k = i ? -1 : 1; a.rotation.z = k * (huye ? 0.9 + Math.sin(s * 34) * 0.75 : 0.05 + this.baja * 0.7); });
  }
}
