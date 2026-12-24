import * as THREE from 'three';
import { en, esfera, lomo, miembro, par, paño, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { cristal, pieza, tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';
import { hash2 } from '../../motor/azar';
import type { Arana } from './arana';
import type { Triton } from './triton';

/* ---- Lo que crece ---- */
const punta = (x: number, z: number, alto: number, ancho: number, giro: Tres, tono: '#8f7fe0' | '#b7a6f2') => pieza(cristal(), tono, [x, 0, z], [ancho, alto, ancho], giro);
export const ramillete = () => unir(
  punta(0, 0, 0.72, 0.26, [0.06, 0, -0.05], '#b7a6f2'),
  ...vuelta(5, (c, s, a, i) => punta(c * 0.13, s * 0.13, 0.36 + (i % 3) * 0.09, 0.15, [s * 0.6, a, -c * 0.6], i % 2 ? '#8f7fe0' : '#b7a6f2')),
);
export const ramilleteChico = () => ramillete().scale(0.42, 0.42, 0.42).translate(0, -0.13, 0);

/** Cono de roca con anillos, de `alto` hacia arriba. */
const cono = (alto: number, r: number, k: number) => tallada(torno(Array.from({ length: 9 }, (_, i): [number, number] => { const t = i / 8; return [r * (1 - t) ** 0.8 * (1 + 0.16 * Math.sin(i * 2.3 + k)) + (i === 8 ? 0 : 0.008), t * alto]; }), 9), 0.012);
export const estalagmita = () => unir(...([[0, 0, 0.7, 0.17], [0.22, 0.1, 0.38, 0.11], [-0.16, 0.2, 0.26, 0.09]] as const).map(([x, z, h, r], k) => pieza(cono(h, r, k), '#8d8f92', [x, -0.02, z])));
/** Cuelga: la base queda apenas metida en el techo. */
export const estalactita = () => unir(...([[0, 0, 0.85, 0.16], [0.2, -0.12, 0.5, 0.1], [-0.17, 0.15, 0.36, 0.09], [-0.1, -0.22, 0.24, 0.07]] as const).map(([x, z, h, r], k) => pieza(cono(h, r, k), '#8d8f92', [x, 1.13, z], [1, 1, 1], [Math.PI, 0, 0])));

/* ---- Criaturas ---- */
const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
function soltar(o: THREE.Object3D): void { o.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); } }); }
function ubicar(o: THREE.Object3D, [x, y, z]: readonly number[], rumbo: number, dt: number): void {
  o.position.x = x!; o.position.z = z!;
  // Los escalones se suben de a poco.
  o.position.y = Math.abs(y! - o.position.y) > 1.5 ? y! : acercar(o.position.y, y!, dt * 14);
  o.rotation.y += (((rumbo - o.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 10);
}

/** Araña lobo, del tamaño de un perro. Mira hacia +z. */
export class FiguraArana {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.8);
  private ojos = new THREE.MeshStandardMaterial({ color: '#0d0a08', roughness: 0.08, emissive: '#c8652a', emissiveIntensity: 0.55 });
  private torso = new THREE.Group();
  private patas: { cadera: THREE.Group; rodilla: THREE.Group; lado: number; abre: number; fase: number }[] = [];
  private seg = Math.random() * 10;

  constructor() {
    this.objeto.name = 'arana';
    const poner = (a: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material = this.material) => a.add(new THREE.Mesh(g, m));
    this.torso.position.y = 0.34;
    this.objeto.add(this.torso);
    // Dibujo del lomo: una banda clara en el medio y manchas a los costados.
    const pelo = (x: number, y: number, z: number, n: number) => (n < -0.3 ? '#2a221c' : Math.abs(x) < 0.035 + 0.02 * Math.sin(z * 40) ? '#8d7457' : Math.sin(z * 34 + Math.abs(x) * 22) > 0.55 && y > 0 ? '#6a533d' : '#3b2e25');
    poner(this.torso, unir(
      piel(lomo([[-0.62, 0.02, 0.02, 0.02], [-0.55, 0.03, 0.12, 0.1], [-0.38, 0.05, 0.2, 0.17], [-0.2, 0.03, 0.15, 0.13], [-0.1, 0, 0.05, 0.05]], 16, 22), pelo, 0.3),
      piel(lomo([[-0.12, 0, 0.05, 0.05], [-0.04, 0.01, 0.14, 0.09], [0.1, 0.02, 0.15, 0.105], [0.22, 0.02, 0.1, 0.09], [0.28, 0.01, 0.06, 0.06]], 14, 18), pelo, 0.3),
      // Pelos cortos en el abdomen.
      ...Array.from({ length: 60 }, (_, i) => { const a = hash2(i, 3, 1) * Math.PI, z = -0.56 + hash2(i, 5, 1) * 0.36, r = 0.19 * Math.sin(((z + 0.62) / 0.52) * Math.PI) ** 0.6; return piel(en(new THREE.ConeGeometry(0.005, 0.06, 3), [Math.cos(a) * r, 0.045 + Math.sin(a) * r * 0.85, z], [1, 1, 1], [-0.9, 0, Math.PI * 1.5 + a]), '#5d4a39'); }),
      // Quelíceros con su uña, y palpos.
      ...par(piel(miembro([[0.04, 0, 0.25, 0.03], [0.045, -0.07, 0.29, 0.036], [0.04, -0.13, 0.28, 0.022]], 8), '#4a2d1f')),
      ...par(piel(miembro([[0.04, -0.13, 0.28, 0.013], [0.03, -0.18, 0.27, 0.008], [0.018, -0.2, 0.245, 0.002]], 6), '#120c0a', 0)),
      ...par(piel(miembro([[0.09, -0.02, 0.22, 0.02], [0.13, 0.02, 0.32, 0.018], [0.11, -0.08, 0.38, 0.016], [0.09, -0.13, 0.39, 0.006]], 7), '#4c3a2c')),
    ));
    poner(this.torso, unir(...par(unir(...([[0.03, 0.075, 0.262, 0.023], [0.075, 0.095, 0.215, 0.019], [0.02, 0.035, 0.285, 0.01], [0.05, 0.03, 0.275, 0.01]] as const).map(([x, y, z, r]) => piel(en(esfera(r, 10), [x, y, z]), '#ffffff', 0))))), this.ojos);
    const tono = (_x: number, _y: number, z: number) => (Math.sin(z * 30) > 0.35 ? '#6a533d' : '#35291f');
    for (const lado of [1, -1]) for (let i = 0; i < 4; i++) {
      const cadera = new THREE.Group(), rodilla = new THREE.Group(), l = [1, 0.92, 0.88, 1.08][i]!;
      cadera.position.set(lado * 0.1, 0, 0.17 - i * 0.075);
      poner(cadera, piel(miembro([[0, 0, 0, 0.022], [0, 0.12 * l, 0.14 * l, 0.032], [0, 0.23 * l, 0.31 * l, 0.022]], 7), tono, 0.2));
      rodilla.position.set(0, 0.23 * l, 0.31 * l);
      poner(rodilla, piel(miembro([[0, 0, 0, 0.022], [0, -0.2 * l, 0.14 * l, 0.019], [0, -0.44 * l, 0.22 * l, 0.012], [0, -0.23 * l - 0.33, 0.27 * l, 0.005]], 7), tono, 0.2));
      cadera.add(rodilla);
      this.torso.add(cadera);
      this.patas.push({ cadera, rodilla, lado, abre: lado * (0.62 + i * 0.56), fase: ((i + (lado > 0 ? 0 : 1)) % 2) * Math.PI });
    }
  }
  actualizar(a: Arana, dt: number): void {
    const c = a.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), avisa = a.animo === 'avisa', salta = a.animo === 'salta', k = dt * 14;
    ubicar(this.objeto, c.pos, c.rumbo, dt);
    this.material.color.set(a.helado > 0 ? '#a8d4ee' : '#ffffff');
    if (a.helado > 0) return;
    this.seg += dt * (2 + v * 5);
    const quieta = a.animo === 'espera';
    this.torso.rotation.x = acercar(this.torso.rotation.x, avisa ? -0.5 : salta ? -0.15 : 0, k);
    this.torso.position.y = acercar(this.torso.position.y, quieta ? 0.27 : avisa ? 0.3 : 0.35 + Math.sin(this.seg * 2) * 0.01, k);
    this.patas.forEach(({ cadera, rodilla, abre, fase }, i) => {
      const s = Math.sin(this.seg + fase), anda = Math.min(1, v / 1.5), delante = i % 4 < 1;
      cadera.rotation.order = 'YXZ';
      cadera.rotation.y = acercar(cadera.rotation.y, abre + s * 0.28 * anda * Math.sign(abre), k);
      cadera.rotation.x = acercar(cadera.rotation.x, avisa && delante ? -1 : salta ? 0.15 : -Math.max(0, Math.cos(this.seg + fase)) * 0.28 * anda + (quieta ? 0.1 : 0), k);
      rodilla.rotation.x = acercar(rodilla.rotation.x, avisa && delante ? -0.5 : salta ? -0.55 : quieta ? -0.12 : 0, k);
    });
  }
  liberar(): void { soltar(this.objeto); }
}

/** Tritón pálido con branquias como plumas y manchas que brillan. Mira hacia +z. */
export class FiguraTriton {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.35, emissive: '#5fd8e8', emissiveIntensity: 0.16 }, 0.4);
  private brillo = new THREE.MeshBasicMaterial({ color: '#8ff4ff', fog: false });
  private cola: THREE.Group[] = [];
  private cabeza = new THREE.Group();
  private patas: THREE.Object3D[] = [];
  private seg = Math.random() * 10;

  constructor() {
    this.objeto.name = 'triton';
    const poner = (a: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material = this.material) => { const x = new THREE.Mesh(g, m); a.add(x); return x; };
    const cuero = (_x: number, _y: number, _z: number, n: number) => (n < -0.2 ? '#f0dcd6' : '#cfe0e4');
    const manchas = (puntos: Tres[], r: number) => unir(...puntos.map((p) => piel(en(esfera(r, 8), p, [1, 0.5, 1.2]), '#ffffff', 0)));
    poner(this.objeto, piel(lomo([[-0.2, 0.08, 0.035, 0.035], [-0.1, 0.09, 0.055, 0.045], [0.04, 0.09, 0.058, 0.048], [0.14, 0.09, 0.04, 0.036]], 14, 18), cuero, 0.06));
    poner(this.objeto, manchas([[0.022, 0.134, -0.08], [-0.02, 0.137, -0.02], [0.018, 0.139, 0.04], [-0.022, 0.13, 0.09]], 0.011), this.brillo);
    this.cabeza.position.set(0, 0.09, 0.13);
    this.objeto.add(this.cabeza);
    poner(this.cabeza, unir(
      piel(lomo([[-0.03, 0, 0.038, 0.034], [0.04, 0.004, 0.062, 0.04], [0.1, -0.002, 0.052, 0.03], [0.14, -0.006, 0.026, 0.017], [0.15, -0.006, 0.006, 0.006]], 14, 18), cuero, 0.05),
      ...par(piel(en(esfera(0.009, 8), [0.045, 0.028, 0.085]), '#101418', 0)),
      ...par(unir(...[0, 1, 2].map((i) => piel(en(paño(8, 4, (u, v) => { const w = 0.014 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85)) * (1 + 0.4 * Math.sin(u * 40)); return [u * 0.1, u * u * 0.05, (v - 0.5) * 2 * w - u * 0.045]; }), [0.045, 0.004 + i * 0.012, 0.005], [1, 1, 1], [0, 0.3, 0.2 + i * 0.4]), '#e0607a', 0.15)))),
    ));
    let padre: THREE.Object3D = this.objeto;
    [0.1, 0.09, 0.08].forEach((largo, i) => {
      const g = new THREE.Group(), r = 0.033 - i * 0.009;
      g.position.set(0, i ? 0 : 0.08, i ? -[0.1, 0.09][i - 1]! : -0.19);
      poner(g, unir(piel(lomo([[-largo - 0.01, 0, 0.004 + (2 - i) * 0.006, 0.035 - i * 0.008], [-largo / 2, 0, r * 0.85, 0.04 - i * 0.004], [0.01, 0, r, i ? 0.04 : 0.034]], 10, 10), cuero, 0.06)));
      poner(g, manchas([[0, 0.036, -largo / 2]], 0.008), this.brillo);
      padre.add(g);
      this.cola.push(g);
      padre = g;
    });
    for (const [lado, z] of [[1, 0.09], [-1, 0.09], [1, -0.13], [-1, -0.13]] as const) {
      const g = new THREE.Group();
      g.position.set(lado * 0.045, 0.075, z);
      poner(g, unir(piel(miembro([[0, 0, 0, 0.014], [lado * 0.05, 0, 0.01, 0.012], [lado * 0.07, -0.065, 0.02, 0.009]], 7), cuero), ...[-1, 0, 1].map((k) => piel(miembro([[lado * 0.07, -0.065, 0.02, 0.006], [lado * (0.085 + (k ? 0 : 0.01)), -0.071, 0.03 + k * 0.016, 0.004]], 5), cuero))));
      this.objeto.add(g);
      this.patas.push(g);
    }
  }
  actualizar(t: Triton, dt: number): void {
    ubicar(this.objeto, t.cuerpo.pos, t.cuerpo.rumbo, dt);
    this.seg += dt * (1.5 + t.rapidez * 4);
    const anda = Math.min(1, t.rapidez / 1.5), s = Math.sin(this.seg);
    this.cola.forEach((g, i) => { g.rotation.y = Math.sin(this.seg - i * 0.9) * (0.12 + anda * 0.3); });
    this.cabeza.rotation.y = -s * 0.15 * anda + Math.sin(this.seg * 0.4) * 0.25 * (1 - anda);
    this.patas.forEach((g, i) => { g.rotation.y = Math.sin(this.seg + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * anda; });
  }
  liberar(): void { soltar(this.objeto); }
}
