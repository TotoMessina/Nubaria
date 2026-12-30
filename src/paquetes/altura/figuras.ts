import * as THREE from 'three';
import { en, esfera, espejo, lomo, miembro, par, piel, type Corte } from '../../render/animales';
import { entreTonos, Manto, ojazo, parpado, pestanea, type Ojo } from '../../render/manto';
import { como, completar } from '../../render/materias';
import { unir, vuelta } from '../../render/piezas';
import { Figura, vivo } from '../fauna/figura';
import type { DeTierra } from '../fauna/suelo';
import { abanico, alaDentro, alaFuera, alaPlegada, type Ala } from '../fauna/plumaje';
import { FiguraRes } from '../granja/figuras';
import { CRECE, type Res } from '../granja/reses';
import type { Aguila } from './aguila';

type G = THREE.BufferGeometry;
const PARDO = '#4a3424', OSCURO = '#2c2019', DORADO = '#b98a4e', PICO = '#e0a93a';

/** Cabra montés: más robusta que la del llano, con barba y cuernos anillados hacia atrás. */
export class FiguraMontes extends FiguraRes {
  private dato: Res;
  constructor(k: number) {
    super('cabras', k % 2 ? 2 : 1, false);
    this.objeto.name = 'cabra-montes';
    this.dato = { especie: 'cabras', color: 0, tam: 1.12 + (k % 3) * 0.05, rinde: 1, pos: [0, 0, 0], casa: [0, 0, 0], edad: CRECE, descanso: 0, busca: 0, falta: 0, contenta: 0, mia: false };
    const curva = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 2.5; return [0.055 + i * 0.012, 0.24 + Math.sin(a) * 0.3, 0.12 - (1 - Math.cos(a)) * 0.24, 0.044 * (1 - i * 0.095)] as [number, number, number, number]; });
    this.parte('montes-cuernos', () => unir(...[(g: G) => g, espejo].map((f) => f(unir(
      piel(miembro(curva, 10, 26), como('cuero', '#7d6a50'), 0.06),
      ...curva.slice(1, 7).map(([x, y, z, r]) => piel(en(new THREE.TorusGeometry(r * 1.02, r * 0.2, 5, 10), [x, y, z], [1, 1, 1], [Math.PI / 2, 0, 0]), como('cuero', '#57482f'), 0.05)),
    )))), [0, 0, 0], this.cabeza, vivo());
  }
  seguir(l: DeTierra, dt: number): void { this.mover(l, this.dato, dt); }
}

const CUERPO_AGUILA: Corte[] = [[-0.28, 0.17, 0.015, 0.012], [-0.2, 0.165, 0.062, 0.048], [-0.05, 0.158, 0.106, 0.096], [0.08, 0.175, 0.1, 0.1], [0.165, 0.222, 0.066, 0.072], [0.205, 0.252, 0.055, 0.058]];
const ALA_AGUILA: Ala = { dentro: 0.42, fuera: 0.52, fondo: 0.25, frente: (u) => 0.07 + Math.sin(u * 1.9) * 0.05, hombro: '#7a5636', medio: '#5f4329', vuelo: '#453020', borde: '#a07a4e', larga: (t) => (t > 0.4 ? ['#3a291d', '#1f1712'] : ['#4a3424', '#8a6842']), dedos: true };
const OJO_AGUILA: Ojo = { pos: [0.0385, 0.276, 0.243], dir: [0.8, 0.06, 0.6], r: 0.0165, iris: '#f0b02e', pupila: 0.5, lados: 14 };
export class FiguraAguila extends Figura {
  private alas: { hombro: THREE.Group; muneca: THREE.Group; k: number }[];
  private plegadas: THREE.Mesh;
  private parpados: THREE.Mesh;
  constructor() {
    super();
    this.objeto.name = 'aguila';
    const m = vivo(), suave = (g: G) => completar(g, 'pelaje'), AMARILLO = como('cuero', PICO), GARRA = como('cuero', '#33312f'), tono = (y: number, z: number) => entreTonos(y < 0.13 ? '#6d4e35' : PARDO, DORADO, (z - 0.09) / 0.07);
    this.parte('aguila-cuerpo', () => {
      const p = new Manto().cubrir(CUERPO_AGUILA, 9, 12, (q) => ({ largo: 0.066, ancho: 0.042, alza: 0.008, cae: 0.007, contraste: 0.75, tramos: 3, tono: tono(q.y, q.z), punta: entreTonos(tono(q.y, q.z), '#e0b87e', 0.45) }), 0.1, 0.92);
      abanico(p, 7, [0, 0.17, -0.21], 0.25, 0.066, 0.13, '#8a6946', OSCURO);
      // La melena dorada de la nuca, en punta.
      for (let f = 0; f < 3; f++) for (let k = -3; k <= 3; k++) { const a = k * 0.42; p.hoja({ de: [Math.sin(a) * 0.05, 0.255 + Math.cos(a) * 0.045 - f * 0.012, 0.222 - f * 0.034], hacia: [Math.sin(a) * 0.35, -0.12, -1], mira: [Math.sin(a), Math.cos(a), -0.1], largo: 0.068, ancho: 0.026, alza: 0.009, contraste: 0.7, tramos: 3, forma: 'mechon', tono: DORADO, punta: '#ecc98c' }); }
      return unir(
        suave(piel(lomo(CUERPO_AGUILA, 16, 18), (_x, y, z) => tono(y, z), 0.05)), p.pieza(),
        suave(piel(en(esfera(0.058, 16), [0, 0.268, 0.226], [0.93, 0.93, 1.06]), DORADO, 0.05)),
        // Pico grande y ganchudo, con la cera amarilla.
        piel(lomo([[0.265, 0.264, 0.023, 0.026], [0.3, 0.264, 0.0195, 0.025], [0.328, 0.255, 0.0125, 0.021], [0.344, 0.236, 0.006, 0.013], [0.345, 0.222, 0.002, 0.003]], 10, 13), (_x, _y, z) => (z > 0.3 ? como('cuero', '#3d3a38') : AMARILLO), 0.03),
        piel(lomo([[0.265, 0.244, 0.018, 0.009], [0.3, 0.24, 0.0135, 0.008], [0.325, 0.236, 0.005, 0.004]], 8, 7), AMARILLO, 0.03),
        ...par(unir(...ojazo(OJO_AGUILA),
          // La ceja que le da cara seria.
          suave(piel(miembro([[0.018, 0.295, 0.268, 0.004], [0.036, 0.294, 0.262, 0.0085], [0.053, 0.291, 0.234, 0.008], [0.055, 0.284, 0.205, 0.003]], 7, 8), '#8f6538', 0.04)))),
        ...par(unir(suave(piel(miembro([[0.044, 0.12, 0, 0.038], [0.046, 0.07, 0, 0.024], [0.046, 0.045, 0.004, 0.012]], 9), '#6d4e35', 0.05)), piel(miembro([[0.046, 0.06, 0.003, 0.013], [0.046, 0.02, 0.008, 0.0125]], 7, 5), AMARILLO, 0.04),
          ...[-0.55, 0, 0.55, Math.PI].map((a) => piel(miembro([[0.046, 0.017, 0.008, 0.011], [0.046 + Math.sin(a) * 0.03, 0.012, 0.008 + Math.cos(a) * 0.036, 0.0085], [0.046 + Math.sin(a) * 0.046, 0.003, 0.008 + Math.cos(a) * 0.057, 0.002]], 6, 7), (_x, y, z) => (Math.hypot(z - 0.008) > 0.047 || y < 0.004 ? GARRA : AMARILLO), 0.03)))),
      );
    }, undefined, undefined, m);
    this.parpados = this.parte('aguila-parpados', () => { const [tapa, raya] = parpado(OJO_AGUILA, '#a87c48', como('piel', '#2a1c12')); return unir(...par(unir(suave(tapa!), raya!))); }, undefined, undefined, m);
    this.plegadas = this.parte('aguila-plegadas', () => unir(...par(alaPlegada(-0.38, 0.14, 0.18, 0.084, 0.082, ALA_AGUILA, OSCURO))), undefined, undefined, m);
    this.alas = [1, -1].map((k) => {
      const hombro = new THREE.Group(), muneca = new THREE.Group(), lado = (f: () => G) => () => (k > 0 ? f() : espejo(f()));
      hombro.position.set(k * 0.06, 0.22, 0.03);
      muneca.position.set(k * 0.42, 0, 0.115);
      hombro.add(muneca);
      this.objeto.add(hombro);
      this.parte(`aguila-dentro${k}`, lado(() => alaDentro(ALA_AGUILA)), [0, 0, 0], hombro, m);
      this.parte(`aguila-fuera${k}`, lado(() => alaFuera(ALA_AGUILA)), [0, 0, 0], muneca, m);
      return { hombro, muneca, k };
    });
  }
  actualizar(g: Aguila, dt: number): void {
    const posada = g.animo === 'posada', pica = g.animo === 'pica', s = this.seg;
    this.ubicar(g.pos, g.rumbo, dt, 1.7);
    this.objeto.rotation.order = 'YXZ';
    this.objeto.rotation.z = g.inclina;
    this.objeto.rotation.x = posada ? 0 : Math.max(-0.5, Math.min(1, -g.vel[1] * 0.08));
    this.plegadas.visible = posada;
    this.parpados.visible = pestanea(s);
    const golpe = g.bate ? Math.sin(s * 6) : 0.12, luego = g.bate ? Math.sin(s * 6 - 0.8) : -0.1;
    for (const a of this.alas) {
      a.hombro.visible = !posada;
      a.hombro.rotation.set(0, pica ? a.k * 0.7 : 0, a.k * (0.1 + golpe * 0.45));
      a.muneca.rotation.set(0, a.k * (pica ? 0.7 : 0.08), a.k * luego * 0.4);
    }
  }
}

/* ---- Lo que se pone o se lleva ---- */
export const palos = (n: number, r: number, alto: number, color: string): G[] => vuelta(n, (c, s, a, i) => piel(en(miembro([[-0.22, 0, 0, 0.018], [0, 0.02, 0, 0.022], [0.22, 0, 0, 0.015]], 5), [c * r, alto + (i % 3) * 0.045, s * r], [1, 1, 1], [0, -a + Math.PI / 2 + (i % 2 ? 0.3 : -0.2), 0]), i % 2 ? color : '#6d543b', 0.2));
