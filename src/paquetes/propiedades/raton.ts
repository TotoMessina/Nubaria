import * as THREE from 'three';
import { en, esfera, lomo, miembro, par, piel, type Corte } from '../../render/animales';
import { entreTonos, Manto, ojazo, type Ojo } from '../../render/manto';
import { materialModelo, materialPersona } from '../../render/materiales';
import { como, completar } from '../../render/materias';
import { torno, unir } from '../../render/piezas';

const GRIS = '#a1907f', PANZA = '#ece0d0', ROSA = como('piel', '#eba79d');
const CUERPO: Corte[] = [[-0.125, 0.062, 0.012, 0.014], [-0.1, 0.066, 0.048, 0.05], [-0.03, 0.074, 0.073, 0.068], [0.05, 0.078, 0.06, 0.056], [0.1, 0.092, 0.04, 0.042], [0.125, 0.096, 0.012, 0.012]];
const OJO: Ojo = { pos: [0.033, 0.122, 0.163], dir: [0.74, 0.24, 0.62], r: 0.0145, iris: '#4a2e20', pupila: 0.72, lados: 8 };
let hecho: THREE.BufferGeometry | null = null;
/** Mira hacia +z y mide menos de medio bloque con la cola. */
export const raton = (): THREE.BufferGeometry => (hecho ??= (() => {
  const suave = (g: THREE.BufferGeometry) => completar(g, 'pelaje'), pelo = (_x: number, _y: number, _z: number, n: number) => entreTonos(GRIS, PANZA, (-n - 0.15) * 2), OSCURO = como('piel', '#3a2620');
  const p = new Manto().cubrir(CUERPO, 5, 7, (_q, n, i) => ({ largo: 0.036 + (i % 3) * 0.004, ancho: 0.016, alza: 0.003, contraste: 0.22, tramos: 3, forma: 'mechon', tono: pelo(0, 0, 0, n.y) }), 0.1, 0.92);
  for (let k = -1; k <= 1; k++) p.hoja({ de: [k * 0.008, 0.152, 0.13], hacia: [k * 0.4, 0.7, 0.5], mira: [0, 0.5, -1], largo: 0.026, ancho: 0.011, contraste: 0.3, tramos: 3, forma: 'mechon', tono: GRIS });
  const oreja = (g: THREE.BufferGeometry, dentro: boolean) => piel(g, dentro ? ROSA : GRIS, 0.04);
  return unir(
    suave(piel(lomo(CUERPO, 12, 10), pelo, 0.04)), p.pieza(),
    // Cabeza redonda que termina en un hociquito.
    suave(piel(lomo([[0.075, 0.104, 0.02, 0.02], [0.09, 0.106, 0.043, 0.043], [0.128, 0.108, 0.051, 0.049], [0.165, 0.101, 0.037, 0.035], [0.196, 0.093, 0.018, 0.017], [0.208, 0.091, 0.005, 0.005]], 12, 10), pelo, 0.04)),
    piel(en(esfera(0.0095, 7), [0, 0.097, 0.207]), ROSA, 0),
    ...par(unir(
      ...ojazo(OJO),
      suave(oreja(en(esfera(0.037, 10), [0.046, 0.158, 0.108], [1, 1.05, 0.2], [-0.12, 0.42, -0.2]), false)), oreja(en(esfera(0.028, 8), [0.049, 0.158, 0.1135], [1, 1.05, 0.16], [-0.12, 0.42, -0.2]), true),
      piel(miembro([[0, 0.079, 0.197, 0.001], [0.01, 0.077, 0.19, 0.0013], [0.019, 0.082, 0.178, 0.0007]], 4, 3), OSCURO, 0),
      ...[-0.25, 0.05, 0.35].map((a) => piel(miembro([[0.012, 0.093, 0.196, 0.0008], [0.062, 0.093 + a * 0.05, 0.188, 0.0003]], 3, 1), '#f4ece0', 0)),
      // Manitos adelante y patas largas atrás.
      suave(piel(miembro([[0.036, 0.062, 0.072, 0.02], [0.038, 0.03, 0.084, 0.011], [0.036, 0.013, 0.09, 0.008]], 7, 4), GRIS, 0.04)), ...[-1, 0, 1].map((k) => piel(miembro([[0.036, 0.0085, 0.09, 0.0065], [0.036 + k * 0.009, 0.0045, 0.112, 0.0035]], 4, 1), ROSA, 0)),
      suave(piel(en(esfera(0.036, 9), [0.05, 0.042, -0.055], [0.7, 1, 1.2]), GRIS, 0.04)), piel(en(esfera(1, 7), [0.055, 0.0095, -0.03], [0.0135, 0.0095, 0.036]), ROSA, 0.02),
    )),
    piel(miembro([[0, 0.062, -0.11, 0.0115], [0.03, 0.028, -0.19, 0.0095], [-0.03, 0.022, -0.27, 0.007], [0.025, 0.05, -0.335, 0.0045], [0.05, 0.08, -0.345, 0.0015]], 6, 9), ROSA, 0.04),
  );
})());
/** La bolsa del ladrón, al hombro, tan llena que asoman monedas. */
const bolsa = (): THREE.BufferGeometry => unir(
  piel(torno([[0, -0.27], [0.17, -0.25], [0.26, -0.12], [0.24, 0.04], [0.12, 0.17], [0.05, 0.21], [0.09, 0.29], [0.06, 0.3], [0, 0.24]], 20), (_x, y) => (y > 0.18 && y < 0.225 ? '#6b4a2c' : '#cbb489')),
  ...[[0.05, 0.28, 0.03, 0.4], [-0.04, 0.29, -0.02, -0.5], [0, 0.31, 0.03, 1.2]].map(([x, y, z, g]) => piel(en(new THREE.CylinderGeometry(0.055, 0.055, 0.016, 14), [x!, y!, z!], [1, 1, 1], [1.2, 0, g!]), '#f0c65a')),
);
const material = materialModelo({ vertexColors: true }, 0.8);
const pelaje = materialPersona();
export const mallaRaton = (): THREE.Mesh => { const m = new THREE.Mesh(raton(), pelaje); m.scale.setScalar(1.35); m.castShadow = true; return m; };
export const mallaBolsa = (): THREE.Mesh => { const m = new THREE.Mesh(bolsa(), material.clone()); m.castShadow = true; m.position.set(-0.16, 1.2, -0.3); m.rotation.set(-0.35, 0, 0.25); return m; };
