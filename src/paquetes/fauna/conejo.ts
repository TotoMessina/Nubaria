import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { entreTonos, Manto, ojazo, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { como, completar } from '../../render/materias';
import { unir } from '../../render/piezas';
import { acercar, Figura, vivo } from './figura';
import type { DeTierra } from './suelo';

type G = THREE.BufferGeometry;

const PELAJES = [
  { lomo: '#96734f', punta: '#c39b6c', panza: '#f0e2cb', oreja: '#e0a48f', ojo: '#6b3a1c' },
  { lomo: '#ebe5dc', punta: '#ffffff', panza: '#fdfbf7', oreja: '#efb3a8', ojo: '#5c86a8' },
  { lomo: '#6f6b70', punta: '#a19ca2', panza: '#ddd7d2', oreja: '#cf9c94', ojo: '#5a4630' },
] as const;
const CUERPO: Corte[] = [[-0.105, 0.09, 0.02, 0.03], [-0.075, 0.095, 0.086, 0.09], [0, 0.106, 0.106, 0.112], [0.08, 0.094, 0.094, 0.1], [0.15, 0.092, 0.074, 0.086], [0.2, 0.112, 0.05, 0.062], [0.225, 0.13, 0.016, 0.026]];
const CABEZA: Corte[] = [[-0.07, 0.012, 0.022, 0.026], [-0.045, 0.02, 0.06, 0.062], [0, 0.022, 0.074, 0.071], [0.04, 0.01, 0.066, 0.061], [0.07, -0.006, 0.047, 0.043], [0.092, -0.013, 0.026, 0.026], [0.101, -0.013, 0.006, 0.008]];
const OJO: Ojo = { pos: [0.0475, 0.03, 0.036], dir: [0.82, 0.1, 0.56], r: 0.0225, iris: '#6b3a1c', pupila: 0.68 };
/** La oreja: alto, hacia atrás y medio ancho. */
const OREJA: [number, number, number][] = [[0, 0, 0.015], [0.05, 0.002, 0.027], [0.105, -0.003, 0.03], [0.15, -0.012, 0.019], [0.172, -0.018, 0.005]];

export class FiguraConejo extends Figura {
  private torso = new THREE.Group();
  private cabeza = new THREE.Group();
  private orejas: THREE.Mesh[];
  private atras: THREE.Mesh;
  private adelante: THREE.Mesh;
  private hocico: THREE.Mesh;
  private parpados: THREE.Mesh;
  constructor(tipo: number) {
    super();
    this.objeto.name = 'conejo';
    const c = PELAJES[tipo]!, id = `conejo-${tipo}`, m = vivo(), ojo = { ...OJO, iris: c.ojo };
    // De la panza clara al lomo, de a poco.
    const pelaje = (n: number) => entreTonos(c.panza, c.lomo, (n + 0.75) / 0.6), claro = (n: number) => entreTonos(c.panza, c.punta, (n + 0.75) / 0.6), suave = (g: G) => completar(g, 'pelaje');
    this.objeto.add(this.torso);
    this.torso.position.set(0, 0.06, -0.1);
    this.parte(`${id}-cuerpo`, () => {
      const p = new Manto().cubrir(CUERPO, 9, 15, (q, n, i) => ((q.z > 0.1 && n.y < 0.2) || n.y < -0.3 ? null : { largo: 0.05 + (i % 3) * 0.009, ancho: 0.027 + (i % 2) * 0.006, alza: 0.004, cae: 0.0095, grueso: 0.0015, contraste: 0.3, tramos: 3, forma: 'mechon', tono: pelaje(n.y), punta: entreTonos(pelaje(n.y), claro(n.y), 0.6) }), 0.12, 0.9);
      // El pecho, más peludo.
      for (let f = 0; f < 3; f++) for (let k = -2; k <= 2; k++) p.hoja({ de: [k * 0.02, 0.135 - f * 0.026, 0.2 - f * 0.004 - Math.abs(k) * 0.009], hacia: [k * 0.16, -1, 0.05], mira: [k * 0.3, 0.1, 1], largo: 0.052, ancho: 0.03, alza: 0.01, cae: 0.008, contraste: 0.4, tramos: 3, forma: 'mechon', tono: c.panza });
      // La cola, un pompón.
      for (let i = 0; i < 20; i++) { const y = 1 - (i / 19) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, d = [Math.cos(a) * r, y, -Math.abs(Math.sin(a) * r) - 0.25] as const; p.hoja({ de: [d[0] * 0.026, 0.13 + d[1] * 0.026, -0.108 + d[2] * 0.026], hacia: [d[0] * 0.3, 0.9, -0.5], mira: d, largo: 0.036, ancho: 0.032, cae: 0.008, contraste: 0.4, tramos: 3, forma: 'mechon', tono: '#efe9de', punta: '#ffffff' }); }
      return unir(suave(piel(lomo(CUERPO, 16, 18), (_x, _y, _z, n) => pelaje(n), 0.05)), suave(piel(en(esfera(0.034, 10), [0, 0.13, -0.112]), '#f1ebe0', 0.05)), p.pieza());
    }, [0, 0, 0], this.torso, m);
    this.cabeza.position.set(0, 0.145, 0.205);
    this.torso.add(this.cabeza);
    this.parte(`${id}-cabeza`, () => {
      const p = new Manto();
      // Cachetes y nuca.
      for (const k of [1, -1]) for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) p.hoja({ de: [k * (0.058 - i * 0.007 + f * 0.003), 0.008 - i * 0.016, 0.014 - f * 0.024], hacia: [k * 0.22, -0.55, -1], mira: [k, -0.15 - i * 0.12, 0.1], largo: 0.042, ancho: 0.024, alza: 0.009, contraste: 0.4, tramos: 3, forma: 'mechon', tono: entreTonos(c.lomo, c.panza, i * 0.32), punta: entreTonos(entreTonos(c.lomo, c.punta, 0.5), c.panza, i * 0.32) });
      for (let k = -2; k <= 2; k++) p.hoja({ de: [k * 0.013, 0.088 - Math.abs(k) * 0.004, 0.012], hacia: [k * 0.2, 0.3, -1], mira: [k * 0.2, 1, 0.1], largo: 0.046, ancho: 0.02, alza: 0.017, cae: 0.012, contraste: 0.5, tramos: 3, forma: 'mechon', tono: c.lomo, punta: c.punta });
      return unir(
        suave(piel(lomo(CABEZA, 22, 22), (x, y, z, n) => {
          const d = Math.hypot(Math.abs(x) - ojo.pos[0] - 0.01, y - ojo.pos[1], z - ojo.pos[2]);
          return entreTonos(c.lomo, c.panza, Math.max((-0.2 - n) * 2.4, (z - 0.062) / 0.03, (0.041 - d) / 0.02));
        }, 0.04)), p.pieza(),
        // Los dos cachetitos del hocico, y la boca que asoma debajo.
        ...par(suave(piel(en(esfera(0.0225, 14), [0.0135, -0.026, 0.079], [0.95, 0.84, 0.95]), c.panza, 0.03))), suave(piel(en(esfera(0.016, 10), [0, -0.043, 0.07], [1, 0.7, 1]), entreTonos(c.panza, c.oreja, 0.25), 0.03)),
        ...par(piel(en(new THREE.BoxGeometry(0.0062, 0.011, 0.004), [0.0034, -0.0425, 0.0885]), como('loza', '#fffaf0'), 0)),
        ...par(unir(...ojazo(ojo), suave(sobreojo(ojo, entreTonos(c.lomo, c.panza, 0.25), 0.86)))),
        // Bigotes, y un toque rosado en los cachetes.
        ...par(unir(...[-1, 0, 1].map((a) => piel(miembro([[0.026, -0.025 + a * 0.005, 0.086, 0.0011], [0.055, -0.02 + a * 0.011, 0.088, 0.0009], [0.088, -0.026 + a * 0.02, 0.074, 0.0004]], 3, 6), '#fbf6ec', 0)))),
      );
    }, [0, 0, 0], this.cabeza, m);
    this.hocico = this.parte(`${id}-hocico`, () => unir(piel(en(esfera(0.0105, 12), [0, 0, 0], [1.15, 0.78, 0.7]), como('piel', c.oreja), 0.03), piel(en(esfera(0.004, 8), [0, -0.0085, 0.001], [0.35, 1.6, 0.6]), como('piel', '#8a4a42'), 0)), [0, -0.0095, 0.099], this.cabeza, m);
    this.parpados = this.parte(`${id}-parpados`, () => unir(...par(unir(suave(parpado(ojo, entreTonos(c.lomo, c.panza, 0.5), '#3a241a')[0]!), parpado(ojo, c.lomo, como('piel', '#3a241a'))[1]!))), [0, 0, 0], this.cabeza, m);
    this.parpados.visible = false;
    this.orejas = [1, -1].map((k) => this.parte(`${id}-oreja`, () => {
      const fila = (y: number) => { const i = Math.max(0, Math.min(OREJA.length - 2, OREJA.findIndex(([a]) => a > y) - 1)), a = OREJA[i]!, b = OREJA[i + 1]!, t = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as const; };
      const rosa = paño(8, 6, (u, v) => { const y = 0.012 + u * 0.126, [z, r] = fila(y), x = (v * 2 - 1) * r * 0.66 * Math.sin(Math.PI * (0.12 + u * 0.82)) ** 0.5; return [x, y, z + 0.36 * Math.sqrt(Math.max(0, r * r - x * x)) + 0.004 - 0.0012 * (1 - Math.abs(v * 2 - 1))]; });
      const g = miembro(OREJA.map(([y, z, r]) => [0, y, z / 0.36, r] as [number, number, number, number]), 12, 12).scale(1, 1, 0.36);
      g.computeVertexNormals();
      return unir(suave(piel(g, (_x, y) => entreTonos(c.lomo, tipo === 1 ? c.lomo : '#3a2a20', (y - 0.12) / 0.09), 0.05)), piel(rosa, como('piel', c.oreja), 0.04));
    }, [k * 0.028, 0.078, -0.012], this.cabeza, m));
    this.atras = this.parte(`${id}-atras`, () => unir(...par(unir(
        suave(piel(en(esfera(0.074, 14), [0.069, 0.004, 0.008], [0.56, 1, 1.06]), (_x, y) => entreTonos(c.panza, c.lomo, (y + 0.065) / 0.035), 0.05)),
        // El pie largo, apoyado, con sus dedos.
        suave(piel(miembro([[0.074, -0.04, -0.012, 0.022], [0.08, -0.09, -0.006, 0.0215], [0.081, -0.096, 0.035, 0.0215], [0.081, -0.095, 0.088, 0.0215], [0.081, -0.098, 0.102, 0.01]], 9, 10), c.panza, 0.05)),
        ...[-1, 0, 1].map((k) => suave(piel(en(esfera(0.0105, 6), [0.081 + k * 0.0125, -0.1, 0.099 - Math.abs(k) * 0.005], [0.9, 0.9, 1.2]), c.panza, 0.04))),
    ))), [0, 0.06, -0.02], this.torso, m);
    this.adelante = this.parte(`${id}-adelante`, () => unir(...par(unir(
      suave(piel(miembro([[0.037, 0.035, -0.005, 0.035], [0.04, -0.03, 0.004, 0.0215], [0.041, -0.085, 0.01, 0.0175], [0.041, -0.099, 0.022, 0.0175], [0.041, -0.103, 0.036, 0.008]], 9, 10), (_x, y) => entreTonos(c.panza, c.lomo, (y + 0.085) / 0.03), 0.05)),
      ...[-1, 0, 1].map((k) => suave(piel(en(esfera(0.0085, 6), [0.041 + k * 0.0105, -0.106, 0.034 - Math.abs(k) * 0.004], [0.9, 0.9, 1.15]), c.panza, 0.04))),
    ))), [0, 0.055, 0.165], this.torso, m);
  }
  actualizar(g: DeTierra, dt: number): void {
    const c = g.cuerpo, f = g.fase, huye = g.animo === 'huye', u = Math.min(1, f / 0.75), en1 = f > 0 ? 1 : 0, arco = Math.sin(Math.PI * u) * en1, s = this.seg, t = this.torso;
    this.ubicar(c.pos, c.rumbo, dt);
    const mira = g.animo === 'mira' || g.animo === 'sigue', come = g.animo === 'come', duerme = g.animo === 'duerme' && !en1, k = dt * 10;
    // Dormido se aplasta; al saltar se estira, y al caer se achata.
    const cae = en1 && f > 0.75 ? Math.sin(((f - 0.75) / 0.25) * Math.PI) * 0.12 : 0, y = acercar(t.scale.y, duerme ? 0.86 + Math.sin(s * 1.7) * 0.012 : 1 - cae + arco * 0.04, dt * 16);
    t.scale.set(2 - y, y, 1 + arco * 0.09);
    t.position.y = 0.06 * y + arco * (huye ? 0.2 : 0.13);
    // Atento, se para en dos patas.
    t.rotation.x = acercar(t.rotation.x, en1 ? Math.cos(Math.PI * u) * -0.35 : mira ? -0.75 : 0, k);
    this.atras.rotation.x = en1 ? Math.sin(u * Math.PI * 2) * 0.8 : -t.rotation.x;
    this.adelante.rotation.x = acercar(this.adelante.rotation.x, en1 ? -0.9 * arco : mira ? 0.9 + Math.max(0, Math.sin(s * 0.8)) * Math.sin(s * 11) * 0.12 : 0, k);
    const h = this.cabeza.rotation, quieto = !en1 && !come && !duerme;
    h.x = acercar(h.x, come && !en1 ? 0.62 + Math.sin(s * 14) * 0.05 : mira ? 0.65 : duerme ? 0.3 : 0, k);
    h.y = acercar(h.y, quieto ? Math.round(Math.sin(s * 0.9) * 1.4) * 0.35 : 0, dt * 8);
    h.z = acercar(h.z, quieto && Math.sin(s * 0.55) > 0.55 ? 0.2 : 0, dt * 8);
    // De chico, la cabeza es más grande para su cuerpo.
    this.cabeza.scale.setScalar(1 + Math.max(0, 1 - this.tam) * 0.35);
    // La nariz no para nunca, salvo dormido.
    const n = duerme ? 0 : Math.max(0, Math.sin(s * 1.1) + 0.4) * Math.sin(s * 22);
    this.hocico.scale.set(1 - n * 0.05, 1 + n * 0.12, 1);
    this.hocico.position.y = -0.0095 + n * 0.0011;
    this.parpados.visible = duerme || pestanea(s);
    this.orejas.forEach((o, i) => { const l = i ? -1 : 1; o.rotation.set(acercar(o.rotation.x, duerme ? -1.25 : huye ? -1.35 : come ? -0.6 : -0.14 - arco * 0.5, k), l * 0.25, -l * (0.17 + Math.max(0, Math.sin(s * 1.9 + i * 2.4) - 0.9) * 4)); });
  }
}
