import * as THREE from 'three';
import { en, esfera, lomo, miembro, par, paño, piel, type Corte } from '../../render/animales';
import { brasa, entreTonos, forma, Manto, ojazo, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { materialPersona } from '../../render/materiales';
import { como, completar } from '../../render/materias';
import { cristal, pieza, tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';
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

/** Los dos ojos grandes de adelante, y los seis chicos. */
const OJO_ARANA: Ojo = { pos: [0.043, 0.082, 0.262], dir: [0.42, 0.2, 0.88], r: 0.036, iris: '#c8652a', pupila: 0.62, lados: 16 };
const OJITOS: [number, number, number, number][] = [[0.092, 0.1, 0.212, 0.019], [0.018, 0.03, 0.287, 0.0105], [0.058, 0.03, 0.272, 0.0105]];
const suave = (g: THREE.BufferGeometry) => completar(g, 'pelaje');
/** Araña lobo peluda, del tamaño de un perro. Mira hacia +z. */
export class FiguraArana {
  readonly objeto = new THREE.Group();
  private material = materialPersona();
  private ojos = new THREE.MeshStandardMaterial({ color: '#c8652a', roughness: 0.1, emissive: '#c8652a', emissiveIntensity: 0.55, side: THREE.DoubleSide });
  private torso = new THREE.Group();
  private parpados: THREE.Mesh;
  private patas: { cadera: THREE.Group; rodilla: THREE.Group; lado: number; abre: number; fase: number }[] = [];
  private seg = Math.random() * 10;

  constructor() {
    this.objeto.name = 'arana';
    const poner = (a: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material = this.material) => a.add(new THREE.Mesh(g, m));
    this.torso.position.y = 0.34;
    this.objeto.add(this.torso);
    const abdomen: Corte[] = [[-0.64, 0.02, 0.02, 0.02], [-0.56, 0.035, 0.13, 0.115], [-0.38, 0.06, 0.215, 0.19], [-0.2, 0.035, 0.155, 0.14], [-0.1, 0, 0.05, 0.05]], pecho: Corte[] = [[-0.13, 0, 0.04, 0.04], [-0.04, 0.012, 0.14, 0.092], [0.1, 0.022, 0.155, 0.108], [0.21, 0.025, 0.115, 0.098], [0.275, 0.02, 0.07, 0.07], [0.295, 0.02, 0.02, 0.02]];
    const BASE = '#57402f', CLARO = '#c39b6c', HONDO = '#33251c', UNA = como('cuero', '#1c1412');
    // Dibujo del lomo: una banda clara en el medio, con dientes, y la panza oscura.
    const pelo = (x: number, y: number, z: number, n: number) => (n < -0.3 ? HONDO : entreTonos(CLARO, y > 0.04 ? BASE : entreTonos(BASE, HONDO, 0.5), (Math.abs(x) - 0.028 - 0.022 * Math.sin(z * 44)) / 0.03));
    poner(this.torso, forma('arana-cuerpo', () => {
      const p = new Manto();
      for (const [c, f, n, l] of [[abdomen, 9, 14, 0.075], [pecho, 6, 12, 0.055]] as const) p.cubrir(c, f, n, (q, m, i) => { const t = pelo(q.x, q.y, q.z, m.y); return { largo: l + (i % 3) * 0.01, ancho: l * 0.36, alza: 0.022, cae: 0.006, contraste: 0.4, tramos: 3, forma: 'mechon', tono: t, punta: entreTonos(t, '#e8c79c', 0.25) }; }, 0.08, 0.88);
      return unir(
        suave(piel(lomo(abdomen, 18, 20), pelo, 0.06)), suave(piel(lomo(pecho, 18, 18), pelo, 0.06)), p.pieza(),
        // Quelíceros con su uña, y palpos.
        ...par(unir(suave(piel(miembro([[0.042, 0.01, 0.25, 0.035], [0.047, -0.06, 0.295, 0.041], [0.042, -0.125, 0.285, 0.024]], 10), '#8a5636', 0.05)), piel(miembro([[0.042, -0.12, 0.285, 0.015], [0.032, -0.175, 0.275, 0.009], [0.018, -0.2, 0.25, 0.002]], 7), UNA, 0),
          suave(piel(miembro([[0.09, -0.02, 0.22, 0.021], [0.13, 0.02, 0.32, 0.02], [0.115, -0.07, 0.38, 0.021], [0.095, -0.13, 0.39, 0.012]], 9), (_x, y) => entreTonos(CLARO, BASE, (y + 0.1) / 0.08), 0.05)))),
        ...par(unir(...ojazo(OJO_ARANA), suave(sobreojo(OJO_ARANA, BASE, 0.7)))),
      );
    }));
    poner(this.torso, forma('arana-ojos', () => unir(...par(unir(brasa(OJO_ARANA), ...OJITOS.map(([x, y, z, r]) => piel(en(esfera(r, 10), [x, y, z]), '#ffffff', 0)))))), this.ojos);
    this.parpados = new THREE.Mesh(forma('arana-parpados', () => { const [tapa, raya] = parpado(OJO_ARANA, BASE, como('piel', '#1a100c')); return unir(...par(unir(suave(tapa!), raya!))); }), this.material);
    this.torso.add(this.parpados);
    // Patas con anillos claros y pelitos en los codos.
    const tono = (_x: number, y: number, z: number) => entreTonos(BASE, CLARO, (Math.sin((z - y) * 24) - 0.2) * 1.6);
    const mata = (q: readonly [number, number, number], r: number) => { const p = new Manto(); for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2; p.hoja({ de: [Math.sin(a) * r, q[1] + Math.cos(a) * r, q[2]], hacia: [Math.sin(a) * 0.7, Math.cos(a) * 0.7 - 0.5, 0.6], mira: [Math.sin(a), Math.cos(a), 0.2], largo: 0.055, ancho: 0.022, contraste: 0.4, tramos: 3, forma: 'mechon', tono: BASE, punta: CLARO }); } return p.pieza(); };
    for (const lado of [1, -1]) for (let i = 0; i < 4; i++) {
      const cadera = new THREE.Group(), rodilla = new THREE.Group(), l = [1, 0.92, 0.88, 1.08][i]!;
      cadera.position.set(lado * 0.1, 0, 0.17 - i * 0.075);
      poner(cadera, forma(`arana-cadera${i}`, () => unir(suave(piel(miembro([[0, 0, 0, 0.028], [0, 0.12 * l, 0.14 * l, 0.041], [0, 0.23 * l, 0.31 * l, 0.028]], 9), tono, 0.05)), mata([0, 0.14 * l, 0.17 * l], 0.034))));
      rodilla.position.set(0, 0.23 * l, 0.31 * l);
      poner(rodilla, forma(`arana-rodilla${i}`, () => unir(suave(piel(miembro([[0, 0.004, -0.006, 0.026], [0, -0.03 * l, 0.03 * l, 0.03], [0, -0.2 * l, 0.14 * l, 0.024], [0, -0.44 * l, 0.22 * l, 0.017], [0, -0.23 * l - 0.33, 0.27 * l, 0.008]], 9, 14), tono, 0.05)), mata([0, -0.16 * l, 0.115 * l], 0.019))));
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
    this.parpados.visible = pestanea(this.seg / 2);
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
  private material = materialPersona();
  private parpados: THREE.Mesh;
  private brillo = new THREE.MeshBasicMaterial({ color: '#8ff4ff', fog: false });
  private cola: THREE.Group[] = [];
  private cabeza = new THREE.Group();
  private patas: THREE.Object3D[] = [];
  private seg = Math.random() * 10;

  constructor() {
    this.objeto.name = 'triton';
    this.material.emissive.set('#5fd8e8');
    this.material.emissiveIntensity = 0.14;
    const poner = (a: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material = this.material) => { const x = new THREE.Mesh(g, m); a.add(x); return x; };
    const ROSA = '#f7cfc8', cuero = (_x: number, _y: number, _z: number, n: number) => como('piel', entreTonos('#d3e8ec', '#fbe3dc', (-n + 0.35) * 0.9));
    const manchas = (puntos: Tres[], r: number) => unir(...puntos.map((p) => piel(en(esfera(r, 10), p, [1, 0.45, 1.15]), '#ffffff', 0)));
    poner(this.objeto, forma('triton-cuerpo', () => piel(lomo([[-0.205, 0.08, 0.034, 0.036], [-0.1, 0.09, 0.057, 0.048], [0.04, 0.09, 0.06, 0.05], [0.14, 0.09, 0.042, 0.037], [0.16, 0.09, 0.02, 0.02]], 18, 20), cuero, 0.03)));
    poner(this.objeto, forma('triton-manchas', () => manchas([[0.022, 0.135, -0.08], [-0.02, 0.138, -0.02], [0.018, 0.14, 0.04], [-0.022, 0.131, 0.09]], 0.011)), this.brillo);
    this.cabeza.position.set(0, 0.09, 0.13);
    this.objeto.add(this.cabeza);
    const ojo: Ojo = { pos: [0.047, 0.02, 0.083], dir: [0.76, 0.3, 0.58], r: 0.0165, iris: '#2f7f94', pupila: 0.7, lados: 16 };
    poner(this.cabeza, forma('triton-cabeza', () => unir(
      // Cabeza ancha y chata, con una sonrisa larga.
      piel(lomo([[-0.045, 0, 0.02, 0.018], [-0.03, 0, 0.04, 0.034], [0.04, 0.004, 0.071, 0.044], [0.095, -0.001, 0.066, 0.036], [0.14, -0.005, 0.038, 0.023], [0.156, -0.006, 0.008, 0.007]], 20, 22), cuero, 0.03),
      ...par(unir(
        piel(miembro([[0, -0.013, 0.1555, 0.0016], [0.03, -0.015, 0.147, 0.0022], [0.057, -0.009, 0.117, 0.0022], [0.069, 0.003, 0.085, 0.0008]], 5, 9), como('piel', '#b8606a'), 0),
        piel(en(esfera(1, 10), [0.058, -0.004, 0.092], [0.009, 0.007, 0.012]), como('piel', '#ffb3ac'), 0),
        ...ojazo(ojo), piel(sobreojo(ojo, '#ffffff', 0.86), como('piel', '#d3e8ec'), 0),
        // Tres branquias de cada lado, como plumas.
        ...[0, 1, 2].map((i) => {
          const p = new Manto(), a = 0.05 + i * 0.5, d = [Math.cos(a), Math.sin(a), -0.5 - i * 0.08] as const, de = [0.052 - i * 0.008, 0.008 + i * 0.014, -0.004] as const, L = 0.1 - i * 0.006, q = (t: number): [number, number, number] => [de[0] + d[0] * L * t, de[1] + d[1] * L * t + t * t * 0.012, de[2] + d[2] * L * t];
          for (let j = 0; j < 9; j++) for (const s of [1, -1]) { const t = 0.16 + j * 0.1; p.hoja({ de: q(t), hacia: [d[0] * 0.7 - d[1] * s * 0.25, d[1] * 0.7 + d[0] * s * 0.35, d[2] * 0.7 - s * 0.95], mira: [-d[1], d[0], 0.15], largo: 0.036 * (1 - Math.abs(t - 0.45) * 0.8), ancho: 0.0105, contraste: 0.3, tramos: 3, forma: 'mechon', tono: '#e2566f', punta: '#ffa9b4' }); }
          return unir(p.pieza('piel'), piel(miembro([[...q(0), 0.0085], [...q(0.5), 0.006], [...q(1), 0.002]], 7, 8), como('piel', '#f08a98'), 0.03));
        }),
      )),
    )));
    this.parpados = poner(this.cabeza, forma('triton-parpados', () => { const [tapa, raya] = parpado(ojo, como('piel', '#d3e8ec'), como('piel', '#3c4a55')); return unir(...par(unir(tapa!, raya!))); }));
    let padre: THREE.Object3D = this.objeto;
    [0.1, 0.09, 0.08].forEach((largo, i) => {
      const g = new THREE.Group(), r = 0.034 - i * 0.0095, a = 0.036 - i * 0.008;
      g.position.set(0, i ? 0 : 0.08, i ? -[0.1, 0.09][i - 1]! : -0.19);
      poner(g, forma(`triton-cola${i}`, () => unir(piel(lomo([[-largo - 0.02, 0, i === 2 ? 0.002 : 0.012, i === 2 ? 0.003 : 0.016], [-largo - 0.005, 0, i === 2 ? 0.006 : r - 0.0095, i === 2 ? 0.008 : a - 0.008], [0.005, 0, r, a], [0.022, 0, r * 0.5, a * 0.6]], 14, 12), cuero, 0.03),
        // La aleta, arriba y abajo.
        piel(paño(8, 6, (u, v) => { const k = (i + u) / 3, h = 0.052 * Math.sin(Math.PI * (0.12 + k * 0.84)); return [0, (v * 2 - 1) * (h + a * 0.4), -u * largo - 0.002]; }), (_x, y) => como('piel', entreTonos(ROSA, '#ffb3ac', Math.abs(y) / 0.05)), 0.02))));
      poner(g, forma(`triton-mancha${i}`, () => manchas([[r * 0.72, a * 0.45, -largo * 0.4], [-r * 0.72, a * 0.45, -largo * 0.4]], 0.0075)), this.brillo);
      padre.add(g);
      this.cola.push(g);
      padre = g;
    });
    for (const [lado, z] of [[1, 0.09], [-1, 0.09], [1, -0.13], [-1, -0.13]] as const) {
      const g = new THREE.Group();
      g.position.set(lado * 0.045, 0.075, z);
      poner(g, forma(`triton-pata${lado}`, () => unir(piel(miembro([[lado * -0.015, 0, 0, 0.012], [0, 0, 0, 0.018], [lado * 0.045, -0.004, 0.01, 0.0145], [lado * 0.066, -0.06, 0.02, 0.011]], 9), cuero, 0.03), ...[-1.5, -0.5, 0.5, 1.5].map((k) => piel(miembro([[lado * 0.066, -0.064, 0.02, 0.0075], [lado * (0.088 - Math.abs(k) * 0.004), -0.07, 0.03 + k * 0.012, 0.005]], 6, 4), como('piel', ROSA), 0)))));
      this.objeto.add(g);
      this.patas.push(g);
    }
  }
  actualizar(t: Triton, dt: number): void {
    ubicar(this.objeto, t.cuerpo.pos, t.cuerpo.rumbo, dt);
    this.seg += dt * (1.5 + t.rapidez * 4);
    const anda = Math.min(1, t.rapidez / 1.5), s = Math.sin(this.seg);
    this.cola.forEach((g, i) => { g.rotation.y = Math.sin(this.seg - i * 0.9) * (0.12 + anda * 0.3); });
    this.parpados.visible = pestanea(this.seg / 1.5);
    this.cabeza.rotation.y = -s * 0.15 * anda + Math.sin(this.seg * 0.4) * 0.25 * (1 - anda);
    this.patas.forEach((g, i) => { g.rotation.y = Math.sin(this.seg + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * anda; });
  }
  liberar(): void { soltar(this.objeto); }
}
