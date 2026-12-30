import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { Manto, ojazo, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { como, completar } from '../../render/materias';
import { unir, vuelta } from '../../render/piezas';
import type { Abeja, Gaviota } from './aire';
import { acercar, Figura, forma, material, vivo } from './figura';
import { abanico, alaDentro, alaFuera, alaPlegada, type Ala } from './plumaje';

export { Figura } from './figura';
export { FiguraConejo } from './conejo';
export { FiguraGallina, GALLO } from './gallina';

type G = THREE.BufferGeometry;
let gasa: THREE.Material | undefined;
/* ---------- Gaviota ---------- */
const GRIS = '#93a1ae', BLANCO = '#f6f5f0', NEGRO = '#23262c';
const CUERPO_GAVIOTA: Corte[] = [[-0.24, 0.165, 0.012, 0.012], [-0.18, 0.16, 0.052, 0.042], [-0.05, 0.148, 0.09, 0.085], [0.07, 0.162, 0.084, 0.086], [0.14, 0.205, 0.056, 0.062], [0.175, 0.235, 0.05, 0.054], [0.21, 0.256, 0.042, 0.044], [0.235, 0.262, 0.01, 0.01]];
const ALA_GAVIOTA: Ala = { dentro: 0.34, fuera: 0.44, fondo: 0.17, frente: (u) => 0.06 + Math.sin(u * 1.9) * 0.055, hombro: GRIS, medio: '#9fadb9', vuelo: '#8795a3', borde: '#f1f3f3', larga: (t) => (t > 0.45 ? [t > 0.7 ? NEGRO : GRIS, t > 0.9 ? '#f1f3f3' : NEGRO] : [GRIS, '#f1f3f3']) };
const OJO_GAVIOTA: Ojo = { pos: [0.036, 0.262, 0.214], dir: [0.84, 0.08, 0.54], r: 0.0165, iris: '#e3b93c', pupila: 0.58, lados: 14 };
export class FiguraGaviota extends Figura {
  private alas: { hombro: THREE.Group; muneca: THREE.Group; k: number }[];
  private plegadas: THREE.Mesh;
  private patas: THREE.Mesh;
  private parpados: THREE.Mesh;
  private abre = 1;
  constructor() {
    super();
    this.objeto.name = 'gaviota';
    const m = vivo(), suave = (g: G) => completar(g, 'pelaje'), PICO = como('cuero', '#f0b63a'), PATA = como('cuero', '#e59a7c'), tono = (y: number, z: number) => (y > 0.18 && z < 0.09 && z > -0.17 ? GRIS : BLANCO);
    this.parte('gaviota-cuerpo', () => {
      const p = new Manto().cubrir(CUERPO_GAVIOTA, 8, 12, (q) => ({ largo: 0.055, ancho: 0.034, alza: 0.005, cae: 0.006, contraste: 0.28, tramos: 3, tono: tono(q.y, q.z), punta: '#ffffff' }), 0.12, 0.9);
      abanico(p, 7, [0, 0.165, -0.19], 0.15, 0.046, 0.12, '#e6e8e8', '#ffffff');
      return unir(
        suave(piel(lomo(CUERPO_GAVIOTA, 16, 18), (_x, y, z) => tono(y, z), 0.04)), p.pieza(),
        suave(piel(en(esfera(0.0535, 16), [0, 0.254, 0.196], [0.94, 0.94, 1.06]), BLANCO, 0.03)),
        // Pico con su mancha roja.
        piel(lomo([[0.24, 0.247, 0.0175, 0.0165], [0.275, 0.245, 0.0135, 0.0135], [0.305, 0.241, 0.0105, 0.012], [0.324, 0.229, 0.003, 0.004]], 9, 10), PICO, 0.03),
        piel(lomo([[0.24, 0.234, 0.0135, 0.0085], [0.28, 0.23, 0.0095, 0.008], [0.304, 0.228, 0.004, 0.003]], 8, 7), (_x, _y, z) => (z > 0.272 && z < 0.296 ? como('cuero', '#d8402c') : PICO), 0.03),
        ...par(unir(...ojazo(OJO_GAVIOTA), suave(sobreojo(OJO_GAVIOTA, '#e2ddd2', 0.62)))),
      );
    }, undefined, undefined, m);
    this.parpados = this.parte('gaviota-parpados', () => { const [tapa, raya] = parpado(OJO_GAVIOTA, '#e2ddd2', como('piel', '#3a3230')); return unir(...par(unir(suave(tapa!), raya!))); }, undefined, undefined, m);
    this.patas = this.parte('gaviota-patas', () => unir(...par(unir(
      piel(miembro([[0.034, 0.1, 0, 0.015], [0.036, 0.05, -0.008, 0.0085], [0.036, 0.008, 0, 0.0095]], 7), PATA, 0.04),
      piel(paño(3, 8, (u, v) => { const a = (v - 0.5) * 1.15; return [0.036 + Math.sin(a) * u * 0.056, 0.018 - Math.min(1, u * 2.2) * 0.012 - u * 0.003, -0.007 + Math.cos(a) * u * (0.064 - Math.abs(Math.sin(v * Math.PI * 2)) * 0.009)]; }), PATA, 0.04),
    ))), undefined, undefined, m);
    this.plegadas = this.parte('gaviota-plegadas', () => unir(...par(alaPlegada(-0.33, 0.1, 0.178, 0.072, 0.062, ALA_GAVIOTA, NEGRO))), undefined, undefined, m);
    this.alas = [1, -1].map((k) => {
      const hombro = new THREE.Group(), muneca = new THREE.Group(), lado = (f: () => G) => () => (k > 0 ? f() : par(f())[1]!);
      hombro.position.set(k * 0.05, 0.2, 0.03);
      muneca.position.set(k * 0.34, 0, 0.112);
      hombro.add(muneca);
      this.objeto.add(hombro);
      this.parte(`gaviota-dentro${k}`, lado(() => alaDentro(ALA_GAVIOTA)), [0, 0, 0], hombro, m);
      this.parte(`gaviota-fuera${k}`, lado(() => alaFuera(ALA_GAVIOTA)), [0, 0, 0], muneca, m);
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
    this.parpados.visible = pestanea(s);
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
    // Bastante más grande que una de verdad, para que se la vea: un pompón con ojos.
    const m = vivo(), suave = (g: G) => completar(g, 'pelaje'), ojo: Ojo = { pos: [0.0075, 0.0035, 0.0345], dir: [0.78, 0.2, 0.6], r: 0.0072, iris: '#3c2a22', pupila: 0.6, lados: 14 }, OSCURO = '#33231a';
    this.parte('abeja-cuerpo', () => {
      const p = new Manto();
      for (let i = 0; i < 44; i++) { const y = 1 - ((i + 0.5) / 44) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.cos(a) * r, Math.sin(a) * r, y] as const; p.hoja({ de: [d[0] * 0.0145, 0.002 + d[1] * 0.0145, 0.012 + d[2] * 0.0135], hacia: [d[0] * 0.5, d[1] * 0.5, -1], mira: d, largo: 0.0115, ancho: 0.007, alza: 0.004, contraste: 0.4, tramos: 3, forma: 'mechon', tono: '#e6a83c', punta: '#ffdf8a' }); }
      return unir(
        suave(piel(lomo([[-0.052, -0.009, 0.002, 0.002], [-0.04, -0.006, 0.0125, 0.0125], [-0.018, -0.001, 0.0185, 0.018], [0.002, 0.001, 0.012, 0.012]], 14, 26), (_x, _y, z) => (Math.sin(z * 430 + 0.8) > 0 ? '#f0b332' : OSCURO), 0.05)),
        suave(piel(en(esfera(0.0155, 12), [0, 0.002, 0.012]), '#d9982f', 0.05)), p.pieza(),
        suave(piel(en(esfera(0.0118, 12), [0, 0.001, 0.0305], [1.12, 1, 0.86]), OSCURO, 0.04)),
        ...par(unir(...ojazo(ojo))),
        ...par(unir(piel(miembro([[0.003, 0.01, 0.036, 0.0009], [0.007, 0.018, 0.045, 0.0008], [0.01, 0.016, 0.053, 0.0008]], 5, 7), OSCURO, 0), piel(en(esfera(0.0019, 7), [0.01, 0.0155, 0.0535]), OSCURO, 0))),
        ...par(unir(...[-0.006, 0.006, 0.017].map((z) => piel(miembro([[0.009, -0.009, z, 0.0021], [0.0175, -0.0155, z - 0.003, 0.0019], [0.0165, -0.025, z - 0.008, 0.0015]], 5, 6), OSCURO, 0)))),
      );
    }, undefined, undefined, m);
    this.alas = [1, -1].map((k) => this.parte(`abeja-ala${k}`, () => {
      const g = unir(piel(paño(3, 16, (u, v) => { const a = v * Math.PI * 2; return [0.022 + Math.cos(a) * 0.022 * u, 0.002 * u, Math.sin(a) * (0.011 + Math.cos(a) * 0.004) * u - 0.006]; }), '#ffffff', 0));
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
