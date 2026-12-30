import * as THREE from 'three';
import { en, esfera, lomo, miembro, par, piel, type Corte } from '../../render/animales';
import { entreTonos, Manto, ojazo, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { como, completar } from '../../render/materias';
import { lamina, pieza, tallada, torno, unir, vuelta } from '../../render/piezas';
import { Figura, vivo } from '../fauna/figura';
import type { DeTierra } from '../fauna/suelo';
import { LADOS } from './cercas';

type G = THREE.BufferGeometry;
type Tres = [number, number, number];
const POSTE = '#6d4a2e', TABLA = '#9a7148', CLARA = '#b58a5b', METAL = '#3d3b3a';
const caja = (tam: Tres, color: `#${string}`, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.006), color, pos, [1, 1, 1], giro);
const poste = (x: number, z: number, alto = 1) => [caja([0.15, alto, 0.15], POSTE, [x, alto / 2, z]), pieza(new THREE.ConeGeometry(0.1, 0.07, 4).rotateY(Math.PI / 4), CLARA, [x, alto + 0.03, z])];

/** Un poste con dos travesaños hacia cada lado que se une. */
export const cerca = (lados = 0): G => unir(
  ...poste(0, 0),
  ...LADOS.flatMap(([x, z], i) => (lados & (1 << i) ? [0.38, 0.76].map((y, k) => caja(x ? [0.46, 0.11, 0.05] : [0.05, 0.11, 0.46], k ? TABLA : CLARA, [x * 0.28, y, z * 0.28])) : [])),
);
export const cercaChica = () => unir(...poste(-0.3, 0), ...poste(0.3, 0), caja([0.98, 0.11, 0.05], CLARA, [0, 0.38, 0]), caja([0.98, 0.11, 0.05], TABLA, [0, 0.76, 0])).scale(0.32, 0.32, 0.32).translate(0, -0.16, 0);

/** Hoja del portón, con el eje en x = 0 y hacia +x. */
const hoja = () => unir(
  ...[0.25, 0.5, 0.75].map((y, i) => caja([0.74, 0.1, 0.05], i % 2 ? TABLA : CLARA, [0.4, y, 0])),
  ...[0.07, 0.73].map((x) => caja([0.08, 0.66, 0.06], POSTE, [x, 0.5, 0])),
  caja([0.82, 0.07, 0.03], TABLA, [0.4, 0.5, 0.035], [0, 0, 0.62]),
  ...[0.25, 0.75].map((y) => caja([0.2, 0.035, 0.075], METAL, [0.07, y, 0])), caja([0.09, 0.05, 0.09], METAL, [0.74, 0.62, 0]),
);
export const porton = (abierto: boolean): G => unir(...poste(-0.43, 0), ...poste(0.43, 0), hoja().rotateY(abierto ? -1.45 : 0).translate(-0.4, 0, 0));
export const portonChico = () => porton(false).scale(0.32, 0.32, 0.32).translate(0, -0.16, 0);

/** Colmena de cajones, con la piquera hacia +z. */
export const colmena = (): G => unir(
  ...[[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]].map(([x, z]) => caja([0.07, 0.2, 0.07], POSTE, [x!, 0.1, z!])),
  caja([0.72, 0.05, 0.7], POSTE, [0, 0.215, 0.02]),
  caja([0.62, 0.27, 0.56], '#e2d3ae', [0, 0.375, 0]), caja([0.6, 0.23, 0.54], '#d8bd82', [0, 0.63, 0]),
  ...[0.4, 0.65].flatMap((y) => [-1, 1].map((k) => caja([0.03, 0.04, 0.17], POSTE, [k * 0.315, y, 0]))),
  caja([0.63, 0.018, 0.57], '#a98a58', [0, 0.512, 0]),
  caja([0.74, 0.06, 0.68], '#8d9a9c', [0, 0.775, 0], [0.04, 0, 0]),
  caja([0.3, 0.035, 0.03], '#1d1510', [0, 0.27, 0.282]), caja([0.4, 0.02, 0.12], TABLA, [0, 0.245, 0.34], [0.15, 0, 0]),
  ...vuelta(5, (c, s) => pieza(new THREE.SphereGeometry(0.013, 6, 5), '#c98a22', [c * 0.09, 0.29 + s * 0.02, 0.297])),
);
export const colmenaChica = () => colmena().scale(0.34, 0.34, 0.34).translate(0, -0.14, 0);

/** Frasco de vidrio lleno de miel, con tapa de tela. */
export const frascoMiel = (): G => unir(
  piel(torno([[0, -0.09], [0.085, -0.09], [0.1, -0.07], [0.1, 0.05], [0.08, 0.085], [0, 0.085]], 20), (_x, y) => (y > 0.055 ? '#e6cf94' : y > 0.035 ? '#dc961c' : '#b9690c'), 0.08),
  piel(torno([[0.106, 0.07], [0.092, 0.088], [0.088, 0.115], [0, 0.125]], 18), (x, _y, z) => ((Math.floor(x * 32 + 40) + Math.floor(z * 32 + 40)) % 2 ? '#a33a30' : '#cfc4ac'), 0.06),
  pieza(lamina(0.075, 0.07, 0, 0.05, 2), '#efe3c4', [0, -0.045, 0.103], [1, 1, 1], [-Math.PI / 2, 0, 0]),
);

/** Pollito: una bola de plumón con patitas. */
const OJITO: Ojo = { pos: [0.0305, 0.03, 0.03], dir: [0.8, 0.08, 0.6], r: 0.0135, iris: '#3a2416', pupila: 0.72, lados: 14 };
export class FiguraPollito extends Figura {
  private cabeza: THREE.Mesh;
  private patas: THREE.Mesh[];
  private parpados: THREE.Mesh;
  constructor() {
    super();
    const m = vivo(), suave = (g: G) => completar(g, 'pelaje'), PICO = como('cuero', '#ef9440'), tono = (y: number) => entreTonos('#fbe9a8', '#f5cf55', (y - 0.04) / 0.05);
    this.parte('pollito-cuerpo', () => {
      const cuerpo: Corte[] = [[-0.09, 0.11, 0.008, 0.01], [-0.064, 0.096, 0.042, 0.044], [0, 0.084, 0.064, 0.06], [0.045, 0.09, 0.048, 0.05], [0.066, 0.1, 0.018, 0.02]], p = new Manto().cubrir(cuerpo, 6, 11, (q, _n, i) => ({ largo: 0.032 + (i % 3) * 0.005, ancho: 0.022, alza: 0.008, cae: 0.004, grueso: 0.002, contraste: 0.3, tramos: 3, forma: 'mechon', tono: tono(q.y), punta: '#fff0b0' }), 0.12, 0.9);
      // Las alitas y la colita, apenas unas plumas.
      for (const k of [1, -1]) for (let i = 0; i < 4; i++) p.hoja({ de: [k * 0.06, 0.106 - i * 0.012, 0.018 - i * 0.003], hacia: [0, -0.1 + i * 0.06, -1], mira: [k, 0.15, 0], largo: 0.058 - i * 0.004, ancho: 0.024, alza: 0.007, cae: 0.01, contraste: 0.7, tramos: 3, tono: '#e9b640', punta: '#ffe594' });
      return unir(suave(piel(lomo(cuerpo, 14, 14), (_x, y) => tono(y), 0.04)), p.pieza());
    }, undefined, undefined, m);
    this.cabeza = this.parte('pollito-cabeza', () => {
      const p = new Manto();
      for (let i = 0; i < 26; i++) { const y = 0.95 - (i / 25) * 1.5, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.sin(a) * r, y, Math.cos(a) * r] as const; if (d[2] > 0.25 && y < 0.8) continue; p.hoja({ de: [d[0] * 0.046, 0.024 + d[1] * 0.046, 0.004 + d[2] * 0.046], hacia: [d[0] * 0.2, 0.35 - y, -1], mira: d, largo: 0.026, ancho: 0.02, alza: 0.007, contraste: 0.3, tramos: 3, forma: 'mechon', tono: '#f8da6c', punta: '#fff0b0' }); }
      // Un copete parado.
      for (const k of [-1, 0, 1]) p.hoja({ de: [k * 0.005, 0.07, 0.006], hacia: [k * 0.4, 1, -0.3], mira: [0, 0.3, 1], largo: 0.03, ancho: 0.011, cae: 0.012, contraste: 0.4, forma: 'mechon', tono: '#f5cf55', punta: '#fff0b0' });
      return unir(
        suave(piel(en(esfera(0.049, 16), [0, 0.024, 0.004], [1, 0.97, 0.98]), (_x, y) => entreTonos('#fbe9a8', '#f8da6c', (y + 0.01) / 0.03), 0.04)), p.pieza(),
        piel(lomo([[0.036, 0.018, 0.012, 0.0105], [0.052, 0.016, 0.009, 0.0075], [0.066, 0.011, 0.002, 0.002]], 9, 7), PICO, 0.03), piel(lomo([[0.036, 0.008, 0.0095, 0.005], [0.057, 0.007, 0.002, 0.002]], 8, 5), como('cuero', '#d67c30'), 0.03),
        ...par(unir(...ojazo(OJITO), suave(sobreojo(OJITO, '#f3cd5a', 0.8)))),
      );
    }, [0, 0.122, 0.045], undefined, m);
    this.parpados = this.parte('pollito-parpados', () => { const [tapa, raya] = parpado(OJITO, '#f3cd5a', como('piel', '#5a3c18')); return unir(...par(unir(suave(tapa!), raya!))); }, [0, 0, 0], this.cabeza, m);
    this.parpados.visible = false;
    this.patas = [1, -1].map((k) => this.parte('pollito-pata', () => unir(
      piel(miembro([[0, 0, 0, 0.0085], [0, -0.041, 0.002, 0.0055]], 7, 5), PICO, 0.04),
      ...[-0.55, 0, 0.55].map((a) => piel(miembro([[0, -0.0415, 0.002, 0.0052], [Math.sin(a) * 0.026, -0.043, Math.cos(a) * 0.031, 0.0038]], 6, 4), PICO, 0.04)),
    ), [k * 0.026, 0.048, 0], undefined, m));
  }
  actualizar(g: DeTierra, dt: number): void {
    const c = g.cuerpo, v = Math.hypot(c.vel[0], c.vel[2]), s = this.seg, duerme = g.animo === 'duerme' && v < 0.2;
    this.ubicar([c.pos[0], c.pos[1] - (duerme ? 0.03 : 0) + Math.abs(Math.sin(s * 15)) * Math.min(1, v) * 0.012, c.pos[2]], c.rumbo, dt, 1.25);
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(s * 19 + i * Math.PI) * Math.min(0.8, v); });
    this.cabeza.rotation.x = duerme ? 0.6 : g.animo === 'come' && Math.sin(s * 1.4) > 0 ? 0.9 + Math.max(0, Math.sin(s * 12)) * 0.5 : 0;
    this.cabeza.rotation.y = v > 0.3 || duerme ? 0 : Math.round(Math.sin(s * 1.7) * 1.5) * 0.4;
    this.cabeza.rotation.z = v > 0.3 || duerme || Math.sin(s * 0.8) < 0.5 ? 0 : 0.28;
    this.parpados.visible = duerme || pestanea(s);
  }
}
