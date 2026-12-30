import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { entreTonos, forma, Manto, ojazo, orejota, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { materialPersona } from '../../render/materiales';
import { como, completar } from '../../render/materias';
import { unir } from '../../render/piezas';
import type { Color, Vec3 } from '../../motor/tipos';
import type { Porte } from '../criaturas/ciervo';
import { Figura } from '../criaturas/dibujo';
import { blason } from './reglas';

/** Más alto y más rápido que un ciervo. */
export const CABALLO: Porte = { paso: 7, galope: 13, solo: 1.6, jinete: 2.6, asiento: 0.86 };
export const PELAJES = [{ pelo: '#7a4a2c', crin: '#241812' }, { pelo: '#8d8b88', crin: '#e4e0d8' }, { pelo: '#2e2826', crin: '#15110f' }, { pelo: '#c79a5c', crin: '#efe3c8' }] as const;
type Malla = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
/** Cuánto más grande que un ciervo. */
const TALLA = 1.2;

/** Un caballo con montura y gualdrapa de los colores de su dueño. Mira hacia +z. */
export class FiguraCaballo extends Figura {
  private material = materialPersona();
  private parpados: Malla;
  private cuerpo = new THREE.Group();
  private cuello = new THREE.Group();
  private cabeza = new THREE.Group();
  private patas: Malla[];
  private cola: Malla;
  private tela: Malla;
  constructor(cual: number, colores: number) {
    super();
    this.objeto.name = 'caballo';
    const { pelo, crin } = PELAJES[cual % PELAJES.length]!, m = this.material, c = this.cuerpo;
    c.scale.setScalar(TALLA);
    this.objeto.add(c);
    const suave = (g: THREE.BufferGeometry) => completar(g, 'pelaje'), k0 = `caballo${cual % PELAJES.length}`, claro = entreTonos(pelo, '#ffffff', 0.28), hondo = entreTonos(pelo, '#120a06', 0.3), oscuro = entreTonos(pelo, crin, 0.75), CUERO = como('cuero', '#6b4329');
    const cuerpo: Corte[] = [[-0.67, 0.98, 0.04, 0.05], [-0.6, 0.98, 0.16, 0.18], [-0.42, 0.975, 0.222, 0.24], [-0.1, 0.925, 0.2, 0.215], [0.2, 0.945, 0.205, 0.24], [0.4, 0.985, 0.175, 0.225], [0.52, 1.02, 0.09, 0.13], [0.56, 1.03, 0.02, 0.03]];
    const tono = (_x: number, y: number, _z: number, n: number) => entreTonos(entreTonos(pelo, claro, (-n - 0.3) * 0.9), hondo, (y - 1.1) / 0.2);
    this.sumar(forma(`${k0}-cuerpo`, () => suave(piel(lomo(cuerpo, 22, 28), tono, 0.05))), m, [0, 0, 0], c);
    this.tela = this.sumar(this.gualdrapa(colores), m, [0, 0, 0], c);
    this.cola = this.sumar(forma(`${k0}-cola`, () => {
      const p = new Manto();
      for (let i = 0; i < 22; i++) { const a = i * 2.4, f = i % 4, r = 0.03 + f * 0.006; p.hoja({ de: [Math.sin(a) * r, -0.05 - f * 0.1, -0.1 - f * 0.018 + Math.cos(a) * r], hacia: [Math.sin(a) * 0.12, -1, -0.12 + Math.cos(a) * 0.12], mira: [Math.sin(a), 0.05, Math.cos(a)], largo: 0.42 - f * 0.02, ancho: 0.075, alza: 0.02, cae: 0.04, contraste: 0.5, forma: 'mechon', tono: crin, punta: entreTonos(crin, '#ffffff', 0.12) }); }
      return unir(suave(piel(miembro([[0, 0, 0.02, 0.035], [0, -0.05, -0.09, 0.05], [0, -0.3, -0.14, 0.045], [0, -0.5, -0.13, 0.015]], 9), crin, 0.05)), p.pieza());
    }), m, [0, 1.08, -0.62], c);
    this.cuello.position.set(0, 1.04, 0.4);
    c.add(this.cuello);
    this.sumar(forma(`${k0}-cuello`, () => {
      const p = new Manto();
      // La crin cae para un lado, en mechones largos.
      for (let i = 0; i < 26; i++) { const t = i / 25, y = 0.0 + t * 0.62, z = -0.13 + t * 0.3, d = i % 2; p.hoja({ de: [0.012 + d * 0.01, y + 0.075, z], hacia: [0.75, -0.75 - d * 0.25, -0.12], mira: [1, 0.75, -0.25], largo: 0.25 - t * 0.05 + ((i * 7) % 5) * 0.01, ancho: 0.075, alza: 0.05, cae: 0.085, contraste: 0.5, forma: 'mechon', tono: crin, punta: entreTonos(crin, '#ffffff', 0.12) }); }
      return unir(suave(piel(miembro([[0, -0.15, -0.1, 0.07], [0, -0.1, -0.05, 0.15], [0, 0.05, 0.06, 0.17], [0, 0.24, 0.17, 0.132], [0, 0.42, 0.25, 0.102], [0, 0.53, 0.28, 0.08]], 18, 20), (_x, y, z) => entreTonos(pelo, claro, (z - 0.12 - y * 0.42) / 0.1 * 0.5), 0.05)), p.pieza());
    }), m, [0, 0, 0], this.cuello);
    this.cabeza.position.set(0, 0.52, 0.27);
    this.cuello.add(this.cabeza);
    const ojo: Ojo = { pos: [0.07, 0.03, 0.055], dir: [0.86, 0.12, 0.5], r: 0.03, iris: '#4e2e1a', pupila: 0.66, lados: 16 };
    this.sumar(forma(`${k0}-cabeza`, () => {
      const p = new Manto(), LILA = como('piel', entreTonos(hondo, '#a5857a', 0.35));
      for (let i = 0; i < 7; i++) { const k = (i % 3) - 1; p.hoja({ de: [k * 0.02, 0.135 - (i % 2) * 0.006, -0.04 + (i % 2) * 0.03], hacia: [k * 0.18 + 0.05, -0.25, 1], mira: [k * 0.2, 1, 0.5], largo: 0.17, ancho: 0.05, alza: 0.02, cae: 0.05, contraste: 0.5, forma: 'mechon', tono: crin, punta: entreTonos(crin, '#ffffff', 0.12) }); }
      return unir(
        suave(piel(en(lomo([[-0.13, 0.03, 0.03, 0.04], [-0.08, 0.03, 0.07, 0.09], [0.01, 0.028, 0.09, 0.118], [0.12, 0.01, 0.079, 0.1], [0.26, -0.03, 0.056, 0.069], [0.36, -0.045, 0.06, 0.064], [0.405, -0.05, 0.046, 0.05], [0.425, -0.052, 0.014, 0.016]], 20, 26), [0, 0, 0], [1, 1, 1], [0.55, 0, 0]),
          (x, _y, z, n) => entreTonos(entreTonos(entreTonos(pelo, claro, (-n - 0.2) * 0.9), entreTonos(hondo, '#a5857a', 0.35), (z - 0.23) / 0.06), '#f5efe2', n > -0.1 && z > 0.03 && z < 0.27 ? (0.03 - Math.abs(x)) / 0.014 : 0), 0.04)), p.pieza(),
        // Ollares y la boca, que apenas sonríe.
        ...par(piel(en(esfera(1, 9), [0.041, -0.212, 0.319], [0.013, 0.018, 0.01], [0.5, 0.5, 0.3]), como('piel', '#2a1814'), 0)),
        ...par(piel(miembro([[0, -0.289, 0.32, 0.003], [0.034, -0.297, 0.303, 0.0036], [0.056, -0.262, 0.262, 0.003], [0.058, -0.235, 0.235, 0.0008]], 5, 8), LILA, 0)),
        ...par(unir(...ojazo(ojo), suave(sobreojo(ojo, entreTonos(pelo, '#ffffff', 0.12), 0.72)))),
        ...par(en(orejota(0.14, 0.04, pelo, '#c08e7e'), [0.045, 0.12, -0.05], [1, 1, 1], [0.1, 0.35, -0.22])),
        // Riendas y cabezal, con sus argollas.
        piel(paño(3, 28, (u, v) => { const a = v * Math.PI * 2; return [Math.sin(a) * 0.076, -0.085 + Math.cos(a) * 0.084 + u * 0.014, 0.2 + Math.cos(a) * 0.05 + u * 0.026]; }), CUERO, 0.04),
        ...par(unir(piel(new THREE.TorusGeometry(0.014, 0.004, 6, 12).rotateY(Math.PI / 2).translate(0.079, -0.085, 0.21), como('metal', '#d9b25a'), 0), piel(miembro([[0.077, -0.07, 0.2, 0.007], [0.088, 0.03, 0.0, 0.007], [0.07, 0.1, -0.05, 0.007]], 6), CUERO, 0.04), piel(miembro([[0.079, -0.09, 0.2, 0.008], [0.12, -0.14, -0.02, 0.008], [0.135, -0.2, -0.3, 0.008], [0.06, -0.22, -0.47, 0.008]], 6, 14), CUERO, 0.04))),
      );
    }), m, [0, 0, 0], this.cabeza);
    this.parpados = this.sumar(forma(`${k0}-parpados`, () => { const [tapa, raya] = parpado(ojo, entreTonos(pelo, '#ffffff', 0.12), como('piel', '#1c100b')); return unir(...par(unir(suave(tapa!), raya!))); }), m, [0, 0, 0], this.cabeza);
    this.parpados.visible = false;
    this.patas = [[-0.12, 0.33], [0.12, 0.33], [-0.13, -0.46], [0.13, -0.46]].map(([x, z], i) => this.sumar(forma(`${k0}-pata${i < 2}`, () => {
      const p = new Manto(), zc = i < 2 ? 0.015 : 0;
      // Las cernejas, el pelo que tapa el casco.
      for (let j = 0; j < 11; j++) { const a = (j / 11) * Math.PI * 2; p.hoja({ de: [Math.sin(a) * 0.036, -0.69, zc + Math.cos(a) * 0.036], hacia: [Math.sin(a) * 0.35, -1, Math.cos(a) * 0.35], mira: [Math.sin(a), 0.2, Math.cos(a)], largo: 0.115, ancho: 0.042, alza: 0.012, contraste: 0.4, tramos: 3, forma: 'mechon', tono: oscuro, punta: crin }); }
      return unir(
        suave(piel(miembro(i < 2 ? [[0, 0.24, 0, 0.03], [0, 0.12, 0, 0.09], [0, -0.05, 0, 0.09], [0, -0.28, 0.01, 0.055], [0, -0.42, 0.018, 0.05], [0, -0.64, 0, 0.034], [0, -0.77, 0.015, 0.046]]
          : [[0, 0.26, 0.03, 0.04], [0, 0.14, 0.03, 0.125], [0, -0.05, 0.045, 0.125], [0, -0.26, -0.02, 0.066], [0, -0.42, -0.07, 0.05], [0, -0.64, -0.03, 0.034], [0, -0.77, 0, 0.046]], 12, 20), (_x, y) => entreTonos(pelo, oscuro, (-y - 0.42) / 0.22), 0.05)), p.pieza(),
        piel(en(new THREE.CylinderGeometry(0.047, 0.062, 0.085, 14, 1), [0, -0.837, zc + 0.012], [1, 1, 1.12]), como('cuero', '#3a2c24'), 0.03),
      );
    }), m, [x!, 0.88, z!], c));
  }
  private gualdrapa(n: number): THREE.BufferGeometry {
    const { a, b } = blason(n);
    return unir(
      estampa(paño(6, 22, (u, v) => { const t = (v - 0.5) * 4.1, cae = Math.max(0, Math.abs(t) - 1.4); return [Math.sin(t) * (0.262 + cae * 0.03), 0.95 + Math.cos(t) * 0.285 - cae * 0.1, -0.5 + u * 0.72]; }), (x, y, z) => como('lana', y < 0.82 || z < -0.46 || z > 0.18 ? '#d9a441' : x > 0 === z > -0.14 ? a : b), 0.05),
      // La montura, con su respaldo.
      piel(lomo([[-0.3, 1.24, 0.12, 0.05], [-0.22, 1.21, 0.15, 0.045], [0, 1.18, 0.14, 0.03], [0.12, 1.21, 0.09, 0.045], [0.16, 1.26, 0.04, 0.05]], 16, 18), como('cuero', '#7a4629'), 0.05),
    );
  }
  vestir(n: number): void { this.tela.geometry.dispose(); this.tela.geometry = this.gualdrapa(n); }
  /** `rapidez` en metros por segundo. */
  mover(pos: Readonly<Vec3>, rumbo: number, rapidez: number, dt: number, pasta = false): void {
    this.ubicar(pos, rumbo, dt);
    const v = rapidez, galopa = v > 5, k = dt * 4;
    this.cuerpo.position.y = galopa ? Math.abs(Math.sin(this.seg * 7)) * 0.07 : 0;
    this.cuerpo.rotation.x = galopa ? Math.sin(this.seg * 14) * 0.035 : 0;
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.seg * (galopa ? 14 : 5.5) + (galopa ? (i < 2 ? i * 0.5 : 2.5 + i * 0.4) : i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.75, v * 0.2); });
    this.cuello.rotation.x = acercar(this.cuello.rotation.x, pasta ? 1.7 : galopa ? 0.38 + Math.sin(this.seg * 14) * 0.06 : 0, k);
    this.cabeza.rotation.x = acercar(this.cabeza.rotation.x, pasta ? -0.45 + Math.sin(this.seg * 6) * 0.05 : galopa ? -0.25 : 0, k);
    this.parpados.visible = pestanea(this.seg);
    this.cola.rotation.x = galopa ? 0.9 + Math.sin(this.seg * 9) * 0.1 : Math.max(0, Math.sin(this.seg * 1.3) - 0.7) * 1.2;
  }
}
export const COLOR_CABALLO: Color = '#c79a5c';
