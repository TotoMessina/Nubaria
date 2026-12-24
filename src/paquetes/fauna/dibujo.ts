import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel, type Corte, type Tono } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { unir, vuelta } from '../../render/piezas';
import type { Abeja, Gaviota } from './aire';
import type { DeTierra } from './suelo';

type G = THREE.BufferGeometry;
/** Las formas y los materiales se hacen una vez y los comparten todos los animales iguales. */
const formas = new Map<string, G>();
const forma = (id: string, hacer: () => G): G => { let g = formas.get(id); if (!g) formas.set(id, (g = hacer())); return g; };
let pelo: THREE.Material | undefined, gasa: THREE.Material | undefined;
const material = () => (pelo ??= materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.35));
const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
/** Pluma o ala angosta hacia −z. */
const pluma = (largo: number, ancho: number, cae = 0) => paño(6, 2, (u, v) => [(v - 0.5) * ancho * Math.sin(Math.PI * (0.15 + u * 0.75)), -cae * u * u, -u * largo]);
const ojos = (x: number, y: number, z: number, r: number, aro: string) => par(unir(
  piel(en(esfera(r, 9), [x, y, z], [0.5, 1, 1]), aro, 0), piel(en(esfera(r * 0.65, 8), [x + r * 0.28, y, z], [0.5, 1, 1]), '#0b0908', 0), piel(en(esfera(r * 0.18, 4), [x + r * 0.55, y + r * 0.3, z + r * 0.2]), '#ffffff', 0),
));

export abstract class Figura {
  readonly objeto = new THREE.Group();
  protected seg = Math.random() * 10;
  private presencia = 0;
  /** Achicándose para irse. */
  seVa = false;
  /** Para las crías: 1 es el tamaño de un adulto. */
  tam = 1;
  /** Se ve entera desde el principio, sin agrandarse de a poco. */
  aparecer(): void { this.presencia = 1; }
  protected parte(id: string, hacer: () => G, pos: [number, number, number] = [0, 0, 0], a: THREE.Object3D = this.objeto, m = material()): THREE.Mesh {
    const x = new THREE.Mesh(forma(id, hacer), m);
    x.position.set(...pos);
    a.add(x);
    return x;
  }
  protected ubicar(pos: readonly number[], rumbo: number, dt: number, tam = 1): void {
    this.seg += dt;
    this.presencia = Math.max(0, Math.min(1, this.presencia + (this.seVa ? -dt : dt) * 1.5));
    this.objeto.scale.setScalar(Math.max(0.01, this.presencia * tam * this.tam));
    this.objeto.position.set(pos[0]!, pos[1]!, pos[2]!);
    const r = this.objeto.rotation, falta = rumbo - r.y;
    r.y += Math.atan2(Math.sin(falta), Math.cos(falta)) * Math.min(1, dt * 9);
  }
  get termino(): boolean { return this.seVa && !this.presencia; }
}

/* ---------- Gallina y gallo ---------- */
const PLUMAJES = [
  { cuerpo: '#9a5528', claro: '#c07a3c', cola: '#5a2f18' },
  { cuerpo: '#e9e4d8', claro: '#f6f3ea', cola: '#cfc8b8' },
  { cuerpo: '#3b3733', claro: '#8d867c', cola: '#23201e' },
  { cuerpo: '#7c2f16', claro: '#d98a2b', cola: '#12372f' },
] as const;
export const GALLO = 3;
const CUERPO_GALLINA: Corte[] = [[-0.2, 0.31, 0.02, 0.03], [-0.16, 0.28, 0.07, 0.075], [-0.06, 0.25, 0.115, 0.115], [0.05, 0.245, 0.12, 0.12], [0.13, 0.28, 0.085, 0.1], [0.17, 0.32, 0.045, 0.06]];

export class FiguraGallina extends Figura {
  private cabeza = new THREE.Group();
  private alas: THREE.Mesh[];
  private patas: THREE.Mesh[];
  private cresta: number;
  private baja = 0;
  constructor(readonly tipo: number) {
    super();
    this.objeto.name = 'gallina';
    const c = PLUMAJES[tipo]!, gallo = tipo === GALLO, id = `gallina-${tipo}`;
    const moteado: Tono = (x, y, z) => (Math.sin(x * 90 + z * 40) * Math.sin(y * 80 + z * 70) > 0.45 ? c.claro : c.cuerpo);
    this.parte(`${id}-cuerpo`, () => unir(
      piel(lomo(CUERPO_GALLINA, 18, 22), moteado, 0.2),
      // Cola: en abanico, o con plumas largas en arco.
      ...(gallo ? [-2, -1, 0, 1, 2].flatMap((k) => [0, 1].map((n) => piel(miembro([[k * 0.012, 0.3, -0.16, 0.022], [k * 0.025, 0.46 - n * 0.05, -0.25, 0.022], [k * 0.035, 0.48 - n * 0.09, -0.36 - n * 0.02, 0.016], [k * 0.04, 0.36 - n * 0.07, -0.43, 0.003]], 5, 12), (_x, y) => (y > 0.42 ? '#1d5a48' : c.cola), 0.15)))
        : [-2, -1, 0, 1, 2].map((k) => piel(en(pluma(0.16, 0.07), [k * 0.014, 0.31, -0.15], [1, 1, 1], [0.85, 0, k * 0.24]), c.cola, 0.15))),
    ));
    this.alas = [1, -1].map((k) => this.parte(`${id}-ala${k}`, () => {
      const g = unir(piel(lomo([[-0.16, -0.045, 0.006, 0.012], [-0.09, -0.04, 0.016, 0.05], [0.02, -0.035, 0.022, 0.065], [0.08, -0.02, 0.01, 0.03]], 10, 14), (_x, _y, z) => (z < -0.07 ? c.cola : c.claro), 0.2));
      return k > 0 ? g : par(g)[1]!;
    }, [k * 0.112, 0.3, 0.02]));
    this.cabeza.position.set(0, 0.3, 0.12);
    this.objeto.add(this.cabeza);
    this.parte(`${id}-cabeza`, () => unir(
      piel(miembro([[0, -0.05, -0.02, 0.075], [0, 0.03, 0.02, 0.058], [0, 0.1, 0.035, 0.038], [0, 0.14, 0.04, 0.034]], 12, 14), (_x, y) => (y < 0.08 ? c.claro : c.cuerpo), 0.2),
      piel(en(esfera(0.04, 12), [0, 0.15, 0.048], [0.9, 0.95, 1.1]), gallo ? '#a8392a' : c.cuerpo, 0.12),
      piel(en(new THREE.ConeGeometry(0.014, 0.045, 8), [0, 0.145, 0.108], [1, 1, 0.8], [Math.PI / 2 + 0.15, 0, 0]), '#d6a13c', 0.05),
      // Cresta, barbillas y cara roja.
      ...[0, 1, 2, 3].map((i) => piel(en(esfera(0.014, 7), [0, 0.187 + Math.sin(i * 1.05) * 0.008, 0.078 - i * 0.02], [0.4, gallo ? 1.9 : 1.1, 0.9]), '#c02a20', 0.1)),
      ...par(piel(en(esfera(0.012, 8), [0.012, 0.115, 0.083], [0.5, gallo ? 1.9 : 1.1, 0.8]), '#c02a20', 0.1)),
      ...par(piel(en(esfera(0.016, 8), [0.029, 0.15, 0.062], [0.4, 0.9, 1]), '#c9463a', 0.08)),
      ...ojos(0.034, 0.158, 0.062, 0.0075, '#d98a2b'),
    ), [0, 0, 0], this.cabeza);
    this.patas = [1, -1].map((k) => this.parte('gallina-pata', () => unir(
      piel(miembro([[0, 0.03, 0, 0.042], [0, -0.03, 0, 0.026], [0, -0.05, 0, 0.011], [0, -0.16, 0.005, 0.009]], 7, 12), (_x, y) => (y > -0.04 ? '#8a6a48' : '#d9a441'), 0.1),
      ...[-0.5, 0, 0.5, Math.PI].map((a) => piel(miembro([[0, -0.16, 0.005, 0.008], [Math.sin(a) * 0.03, -0.163, 0.005 + Math.cos(a) * (a > 3 ? 0.018 : 0.032), 0.006], [Math.sin(a) * 0.052, -0.17, 0.005 + Math.cos(a) * (a > 3 ? 0.03 : 0.058), 0.002]], 5, 6), '#d9a441', 0.1)),
    ), [k * 0.05, 0.172, 0]));
    this.cresta = gallo ? 1.22 : 1;
  }
  actualizar(g: DeTierra, dt: number): void {
    const c = g.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), huye = g.animo === 'huye', duerme = g.animo === 'duerme' && v < 0.2, s = this.seg;
    this.baja = acercar(this.baja, duerme ? 0.13 : 0, dt * 3);
    this.ubicar([c.pos[0], c.pos[1] - this.baja * this.cresta, c.pos[2]], c.rumbo, dt, this.cresta);
    const paso = s * (huye ? 24 : 11);
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(paso + i * Math.PI) * Math.min(0.75, v * 0.55); });
    // Picotea dos o tres veces y levanta la cabeza a mirar.
    const come = g.animo === 'come' && Math.sin(s * 0.9) > -0.35, r = this.cabeza.rotation;
    r.x = acercar(r.x, duerme ? 0.75 : come ? 1.75 + Math.max(0, Math.sin(s * 9)) * 0.45 : huye ? 0.35 : 0, dt * 9);
    r.y = acercar(r.y, come || duerme || v > 0.3 ? 0 : Math.round(Math.sin(s * 1.3) * 1.6) * 0.45, dt * 14);
    this.cabeza.position.z = 0.12 + (v > 0.2 && !huye ? Math.sin(paso * 2) * 0.02 : 0);
    this.alas.forEach((a, i) => { const k = i ? -1 : 1; a.rotation.z = k * (huye ? 0.9 + Math.sin(s * 34) * 0.75 : 0.06); });
  }
}

/* ---------- Conejo ---------- */
const PELAJES = [{ lomo: '#8a7358', panza: '#ded2c0', oreja: '#c99a88' }, { lomo: '#eeeae4', panza: '#fbfaf7', oreja: '#e2b3aa' }, { lomo: '#6e6a68', panza: '#cfcac4', oreja: '#b58d84' }] as const;
export class FiguraConejo extends Figura {
  private torso = new THREE.Group();
  private cabeza = new THREE.Group();
  private orejas: THREE.Mesh[];
  private atras: THREE.Mesh;
  private adelante: THREE.Mesh;
  constructor(tipo: number) {
    super();
    this.objeto.name = 'conejo';
    const c = PELAJES[tipo]!, id = `conejo-${tipo}`, pelaje: Tono = (_x, _y, _z, n) => (n < -0.5 ? c.panza : c.lomo);
    this.objeto.add(this.torso);
    this.torso.position.set(0, 0.06, -0.1);
    this.parte(`${id}-cuerpo`, () => unir(
      piel(lomo([[-0.09, 0.07, 0.03, 0.035], [-0.06, 0.08, 0.08, 0.085], [0.03, 0.09, 0.095, 0.1], [0.13, 0.075, 0.075, 0.08], [0.21, 0.08, 0.055, 0.06], [0.24, 0.09, 0.03, 0.035]], 16, 22), pelaje, 0.16),
      piel(en(esfera(0.035, 10), [0, 0.1, -0.1]), '#fbfaf7', 0.12),
    ), [0, 0, 0], this.torso);
    this.cabeza.position.set(0, 0.13, 0.22);
    this.torso.add(this.cabeza);
    this.parte(`${id}-cabeza`, () => unir(
      piel(lomo([[-0.06, 0, 0.03, 0.035], [-0.02, 0.01, 0.052, 0.056], [0.03, 0.005, 0.048, 0.05], [0.075, -0.012, 0.032, 0.033], [0.095, -0.015, 0.012, 0.014]], 14, 18), (_x, y, z, n) => (n < -0.4 || (z > 0.07 && y < -0.01) ? c.panza : c.lomo), 0.14),
      piel(en(esfera(0.007, 7), [0, -0.004, 0.094], [1.3, 0.8, 0.7]), '#c98078', 0),
      ...ojos(0.044, 0.018, 0.034, 0.0115, '#4a2e1c'),
      ...par(unir(...[-0.25, 0, 0.25].map((a) => piel(miembro([[0.02, -0.018, 0.08, 0.0011], [0.05, -0.018 + a * 0.05, 0.085, 0.0009], [0.085, -0.022 + a * 0.12, 0.07, 0.0005]], 3, 6), '#e8e2d8', 0)))),
    ), [0, 0, 0], this.cabeza);
    this.orejas = [1, -1].map((k) => this.parte(`${id}-oreja`, () => unir(
      piel(paño(8, 6, (u, v) => { const w = 0.024 * Math.sin(Math.PI * (0.14 + u * 0.84)), q = v * 2 - 1; return [q * w, u * 0.15, q * q * 0.012 - u * u * 0.02]; }), c.lomo, 0.12),
      piel(paño(8, 4, (u, v) => { const w = 0.015 * Math.sin(Math.PI * (0.14 + u * 0.8)), q = v * 2 - 1; return [q * w, 0.008 + u * 0.13, q * q * 0.006 - u * u * 0.018 + 0.003]; }), c.oreja, 0.05),
    ), [k * 0.02, 0.05, -0.02], this.cabeza));
    this.atras = this.parte(`${id}-atras`, () => unir(...par(unir(
      piel(en(esfera(0.06, 12), [0.07, 0.015, 0.015], [0.55, 1, 1.15]), c.lomo, 0.14),
      piel(miembro([[0.075, -0.03, 0, 0.02], [0.078, -0.05, 0.04, 0.018], [0.078, -0.052, 0.1, 0.012]], 7), c.panza, 0.12),
    ))), [0, 0.06, -0.02], this.torso);
    this.adelante = this.parte(`${id}-adelante`, () => unir(...par(piel(miembro([[0.035, 0.03, 0, 0.026], [0.036, -0.04, 0.01, 0.017], [0.036, -0.1, 0.012, 0.014], [0.036, -0.108, 0.035, 0.011]], 8), (_x, y) => (y < -0.08 ? c.panza : c.lomo), 0.12))), [0, 0.055, 0.17], this.torso);
  }
  actualizar(g: DeTierra, dt: number): void {
    const c = g.cuerpo, f = g.fase, huye = g.animo === 'huye', arco = Math.sin(Math.PI * Math.min(1, f / 0.75)), en1 = f > 0 ? 1 : 0, s = this.seg;
    this.ubicar(c.pos, c.rumbo, dt);
    const mira = g.animo === 'mira' || g.animo === 'sigue', come = g.animo === 'come', k = dt * 10;
    this.torso.position.y = 0.06 + arco * en1 * (huye ? 0.2 : 0.13);
    // Al saltar se estira; atento, se para en dos patas.
    this.torso.rotation.x = acercar(this.torso.rotation.x, en1 ? Math.cos(Math.PI * Math.min(1, f / 0.75)) * -0.35 : mira ? -0.75 : 0, k);
    this.atras.rotation.x = en1 ? Math.sin(Math.min(1, f / 0.75) * Math.PI * 2) * 0.8 : -this.torso.rotation.x * 0.9;
    this.adelante.rotation.x = acercar(this.adelante.rotation.x, en1 ? -0.9 * arco : mira ? 0.9 : 0, k);
    this.cabeza.rotation.x = acercar(this.cabeza.rotation.x, come && !en1 ? 0.55 + Math.sin(s * 14) * 0.05 : mira ? 0.65 : 0, k);
    this.orejas.forEach((o, i) => { const l = i ? -1 : 1; o.rotation.set(acercar(o.rotation.x, huye ? -1.35 : come ? -0.75 : -0.2, k), 0, -l * (0.16 + Math.max(0, Math.sin(s * 1.9 + i * 2.4) - 0.9) * 4)); });
  }
}

/* ---------- Gaviota ---------- */
const GRIS = '#8f9ba5', BLANCO = '#f4f4f0', NEGRO = '#1b1d20';
export class FiguraGaviota extends Figura {
  private alas: { hombro: THREE.Group; muneca: THREE.Group; k: number }[];
  private plegadas: THREE.Mesh;
  private patas: THREE.Mesh;
  private abre = 1;
  constructor() {
    super();
    this.objeto.name = 'gaviota';
    this.parte('gaviota-cuerpo', () => unir(
      piel(lomo([[-0.24, 0.165, 0.012, 0.012], [-0.18, 0.16, 0.05, 0.04], [-0.05, 0.15, 0.085, 0.08], [0.07, 0.16, 0.08, 0.08], [0.15, 0.2, 0.05, 0.055], [0.2, 0.235, 0.046, 0.047], [0.245, 0.235, 0.03, 0.032], [0.262, 0.232, 0.012, 0.014]], 16, 30), (_x, y, z) => (y > 0.195 && z < 0.08 ? GRIS : BLANCO), 0.06),
      piel(miembro([[0, 0.233, 0.25, 0.016], [0, 0.232, 0.3, 0.013], [0, 0.218, 0.335, 0.003]], 8), (_x, y, z) => (z > 0.295 && z < 0.32 && y < 0.226 ? '#c8321f' : '#e5b53a'), 0.04),
      ...ojos(0.038, 0.246, 0.215, 0.0085, '#e8d27a'),
      ...[-2, -1, 0, 1, 2].map((q) => piel(en(pluma(0.15, 0.05), [q * 0.015, 0.165, -0.2], [1, 1, 1], [0, q * 0.13, 0]), BLANCO, 0.05)),
    ));
    this.patas = this.parte('gaviota-patas', () => unir(...par(unir(
      piel(miembro([[0.032, 0.09, 0, 0.01], [0.034, 0.04, -0.008, 0.007], [0.034, 0.006, 0, 0.007]], 6), '#d98d72', 0.05),
      piel(paño(3, 6, (u, v) => { const a = (v - 0.5) * 1.1; return [0.034 + Math.sin(a) * u * 0.05, 0.005, Math.cos(a) * u * (0.05 - Math.abs(Math.sin(v * Math.PI * 2)) * 0.006)]; }), '#d98d72', 0.05),
    ))));
    this.plegadas = this.parte('gaviota-plegadas', () => unir(...par(unir(
      piel(lomo([[-0.32, 0.18, 0.004, 0.008], [-0.2, 0.17, 0.012, 0.028], [-0.02, 0.17, 0.018, 0.055], [0.09, 0.18, 0.008, 0.03]], 8, 16).translate(0.078, 0, 0), (_x, _y, z) => (z < -0.2 ? NEGRO : GRIS), 0.06),
    ))));
    const ala = (dentro: boolean) => unir(piel(paño(10, 5, (u, v) => (dentro
      ? [u * 0.34, 0.012 * Math.sin(v * Math.PI), 0.06 + Math.sin(u * 1.9) * 0.055 - v * (0.17 - u * 0.03)]
      : [u * 0.42, 0.01 * Math.sin(v * Math.PI), 0.0 - u * u * 0.17 - v * (0.14 * (1 - u) ** 0.65 + 0.004)])), (x, _y, z) => (dentro ? (z < -0.075 + x * 0.1 ? BLANCO : GRIS) : x > 0.36 && x < 0.385 ? BLANCO : x > 0.27 ? NEGRO : GRIS), 0.06));
    this.alas = [1, -1].map((k) => {
      const hombro = new THREE.Group(), muneca = new THREE.Group(), lado = (f: () => G) => () => (k > 0 ? f() : par(f())[1]!);
      hombro.position.set(k * 0.05, 0.2, 0.03);
      muneca.position.set(k * 0.34, 0, 0.112);
      hombro.add(muneca);
      this.objeto.add(hombro);
      this.parte(`gaviota-dentro${k}`, lado(() => ala(true)), [0, 0, 0], hombro);
      this.parte(`gaviota-fuera${k}`, lado(() => ala(false)), [0, 0, 0], muneca);
      return { hombro, muneca, k };
    });
  }
  actualizar(g: Gaviota, dt: number): void {
    const posada = g.animo === 'posada', s = this.seg;
    this.ubicar(g.pos, g.rumbo, dt, 1.15);
    this.objeto.rotation.order = 'YXZ';
    this.objeto.rotation.z = g.inclina;
    this.objeto.rotation.x = posada ? 0 : Math.max(-0.5, Math.min(0.4, -g.vel[1] * 0.08)) - (g.animo === 'baja' ? 0.2 : 0);
    this.abre = acercar(this.abre, posada ? 0 : 1, dt * 5);
    this.plegadas.visible = this.abre < 0.15;
    this.patas.visible = g.animo !== 'vuela';
    const golpe = g.bate ? Math.sin(s * 9) : 0.18, luego = g.bate ? Math.sin(s * 9 - 0.8) : -0.25;
    for (const a of this.alas) {
      a.hombro.visible = !this.plegadas.visible;
      a.hombro.scale.setScalar(Math.max(0.2, this.abre));
      a.hombro.rotation.set(0, 0, a.k * (0.12 + golpe * 0.5));
      a.muneca.rotation.set(0, a.k * 0.12, a.k * luego * 0.5);
    }
  }
}

/* ---------- Abeja ---------- */
export class FiguraAbeja extends Figura {
  private alas: THREE.Mesh[];
  constructor() {
    super();
    this.objeto.name = 'abeja';
    gasa ??= new THREE.MeshStandardMaterial({ color: '#eef4fa', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, roughness: 0.3 });
    // Bastante más grande que una de verdad, para que se la vea.
    this.parte('abeja-cuerpo', () => unir(
      piel(lomo([[-0.052, -0.008, 0.002, 0.002], [-0.035, -0.004, 0.012, 0.012], [-0.012, 0, 0.015, 0.015], [0.004, 0, 0.008, 0.008]], 12, 24), (_x, _y, z) => (Math.sin(z * 520) > 0 ? '#e3a52b' : '#2a1c10'), 0.1),
      piel(en(esfera(0.0145, 10), [0, 0.002, 0.015]), '#b98235', 0.35),
      piel(en(esfera(0.0095, 9), [0, 0, 0.033], [1.1, 1, 0.8]), '#2a1c10', 0.1),
      ...par(piel(en(esfera(0.005, 7), [0.008, 0.002, 0.036], [0.6, 1.2, 0.9]), '#0b0908', 0)),
      ...par(piel(miembro([[0.003, 0.006, 0.039, 0.0008], [0.007, 0.012, 0.05, 0.0008], [0.009, 0.008, 0.057, 0.0008]], 4, 6), '#1a120b', 0)),
      ...par(unir(...[-0.006, 0.008, 0.02].map((z) => piel(miembro([[0.008, -0.008, z, 0.0014], [0.018, -0.015, z - 0.003, 0.0012], [0.017, -0.026, z - 0.008, 0.0009]], 4, 6), '#2a1c10', 0)))),
    ));
    this.alas = [1, -1].map((k) => this.parte(`abeja-ala${k}`, () => {
      const g = unir(piel(paño(5, 8, (u, v) => { const a = v * Math.PI * 2; return [0.021 + Math.cos(a) * 0.02 * u, 0, Math.sin(a) * 0.009 * u - 0.006]; }), '#ffffff', 0));
      return k > 0 ? g : par(g)[1]!;
    }, [k * 0.004, 0.013, 0.014], this.objeto, gasa));
  }
  actualizar(a: Abeja, dt: number): void {
    this.ubicar(a.pos, a.rumbo, dt, 1.1);
    this.objeto.rotation.x = 0.2;
    this.alas.forEach((x, i) => { x.rotation.z = (i ? -1 : 1) * (0.35 + Math.sin(this.seg * 95) * 0.7); });
  }
}

/* ---------- Nido y comida ---------- */
const HUEVO: Corte[] = [[-0.032, 0, 0.004, 0.004], [-0.024, 0, 0.018, 0.018], [-0.004, 0, 0.025, 0.025], [0.018, 0, 0.018, 0.018], [0.034, 0, 0.004, 0.004]];
export const huevo = (tam = 1) => piel(lomo(HUEVO, 14, 14).scale(tam, tam, tam), '#dcb48c', 0.06);
export class FiguraNido {
  readonly objeto = new THREE.Group();
  private huevos: THREE.Mesh[];
  constructor() {
    this.objeto.add(new THREE.Mesh(forma('nido', () => unir(
      ...Array.from({ length: 90 }, (_, i) => {
        const a = i * 2.4, r = 0.15 + ((i * 7) % 9) * 0.009, y = 0.012 + ((i * 5) % 11) * 0.009, q = a + 1.35 + ((i * 3) % 5) * 0.12, l = 0.09 + (i % 4) * 0.018;
        return piel(miembro([[Math.cos(a) * r - Math.cos(q) * l, y, Math.sin(a) * r - Math.sin(q) * l, 0.0045], [Math.cos(a) * r, y + 0.012, Math.sin(a) * r, 0.005], [Math.cos(a) * r + Math.cos(q) * l, y - 0.004, Math.sin(a) * r + Math.sin(q) * l, 0.003]], 4, 5), i % 3 ? '#c9a558' : '#9c7a3a', 0.15);
      }),
      piel(en(new THREE.CylinderGeometry(0.15, 0.13, 0.02, 18), [0, 0.012, 0]), '#a5823f', 0.25),
    )), material()));
    this.huevos = vuelta(3, (c, s, a) => {
      const h = new THREE.Mesh(forma('huevo', () => unir(huevo(1.15))), material());
      h.position.set(c * 0.045, 0.045, s * 0.045);
      h.rotation.set(0.15, a * 1.7, 0);
      this.objeto.add(h);
      return h;
    });
  }
  mostrar(cuantos: number): void { this.huevos.forEach((h, i) => { h.visible = i < cuantos; }); }
}
/** Plato de tortilla, con una porción cortada. */
export const tortilla = () => unir(
  piel(new THREE.CylinderGeometry(0.15, 0.1, 0.02, 24).translate(0, -0.03, 0), '#e6e2d8', 0.05),
  piel(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 28, 1, false, 0, Math.PI * 1.7).translate(0, 0.005, 0), (x, y, z) => (y < 0.025 ? '#d9a441' : Math.sin(x * 70) * Math.sin(z * 60) > 0.3 ? '#a8682a' : '#e0b04e'), 0.12),
);
