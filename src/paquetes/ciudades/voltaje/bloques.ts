import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import type { Registro } from '../../../motor/registro';
import { bola, pieza, torno, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { vidriar } from '../../../render/vidrio';
import { rumboFrente } from '../../muebles/rumbos';
import { chico } from '../escarcha/modelos';

export const PLACA = 'voltaje:placa', CHAPA = 'voltaje:chapa', NEON = 'voltaje:neon', ROSA = 'voltaje:rosa', CRISTAL = 'voltaje:cristal', CARTEL = 'voltaje:cartel', NUCLEO = 'voltaje:nucleo';
type G = THREE.BufferGeometry;
const METAL = '#5b6578', OSCURO = '#232833', CELESTE = '#5ff0ff', MAGENTA = '#ff5ad0';
const caja = (tam: Tres, c: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(new THREE.BoxGeometry(...tam), c, pos, [1, 1, 1], giro);
const luz = (tam: Tres, c: Color, pos: Tres, giro: Tres = [0, 0, 0], fuerza = 2.2) => vidriar(new THREE.BoxGeometry(...tam).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(1, 1, 1))), c, 0.95, fuerza);

/** Cartel de neón: un marco, un rayo en el medio y tres renglones que nadie sabe leer. */
const cartel = (): G => unir(caja([0.92, 1.5, 0.06], OSCURO, [0, 0.2, -0.45]), ...[-0.3, 0.3].map((x) => caja([0.06, 0.06, 0.1], METAL, [x, 0.85, -0.45])));
const luzCartel = (): G => unir(
  ...[-0.42, 0.42].map((x) => luz([0.03, 1.4, 0.03], CELESTE, [x, 0.2, -0.4])), ...[-0.5, 0.9].map((y) => luz([0.86, 0.03, 0.03], CELESTE, [0, y, -0.4])),
  luz([0.07, 0.4, 0.03], MAGENTA, [0.05, 0.62, -0.4], [0, 0, -0.45]), luz([0.24, 0.06, 0.03], MAGENTA, [0, 0.45, -0.4]), luz([0.07, 0.4, 0.03], MAGENTA, [-0.05, 0.28, -0.4], [0, 0, -0.45]),
  ...[-0.08, -0.2, -0.32].flatMap((y, f) => [0, 1, 2, 3].map((i) => luz([0.05 + ((i * 3 + f) % 4) * 0.022, 0.05, 0.02], f === 1 ? '#fff08a' : CELESTE, [-0.24 + i * 0.16, y, -0.4]))),
);
/** El corazón de la ciudad: una esfera de luz entre tres anillos, arriba de un pie de metal. */
const nucleo = (): G => unir(
  pieza(torno([[0, 0], [0.46, 0], [0.46, 0.1], [0.36, 0.16], [0.2, 0.3], [0.16, 0.5], [0, 0.52]], 8), METAL, [0, 0, 0]), ...vuelta(4, (c, s) => pieza(tubo([[c * 0.3, 0.2, s * 0.3], [c * 0.62, 0.8, s * 0.62], [c * 0.5, 1.5, s * 0.5]] as Tres[], 0.035, 0.5), OSCURO, [0, 0, 0])),
  ...([[0, 0, 0], [1.1, 0.4, 0], [-1.1, 0.4, 0]] as Tres[]).map((giro, i) => pieza(new THREE.TorusGeometry(0.5 + i * 0.07, 0.022, 7, 40), i ? '#8fa0b8' : '#c7d4e6', [0, 1.15, 0], [1, 1, 1], [Math.PI / 2 + giro[0], giro[1], 0])),
);
const luzNucleo = (): G => unir(vidriar(bola(0.27, 20).translate(0, 1.15, 0), (_x, y) => (Math.sin(y * 60) > 0.6 ? '#ffffff' : CELESTE), 0.9, 2.6), vidriar(bola(0.36, 20).translate(0, 1.15, 0), CELESTE, 0.25, 1.4), vidriar(new THREE.CylinderGeometry(0.05, 0.09, 0.5, 10).translate(0, 0.72, 0), MAGENTA, 0.8, 2.2));

/** Lo que falta para construir como en Voltaje: vidrio que se prende, neón rosa y carteles. */
export function bloques(r: Registro): void {
  const nada = { arriba: METAL, lado: OSCURO, pisada: 'dura' } as const;
  r.bloque({ id: CRISTAL, nombre: 'Ventanal encendido', arriba: '#2c5f7a', lado: '#3b86a3', textura: 'laminas', pisada: 'cristal', dureza: 0.5, brillo: 0.45, detalle: 'Vidrio de torre. Siempre hay alguien despierto adentro' });
  r.bloque({ id: ROSA, nombre: 'Neón rosa', arriba: '#ff7ad8', lado: '#ff62cc', textura: 'farol', pisada: 'cristal', dureza: 0.4, brillo: 0.95, luz: { color: [1, 0.3, 0.75], radio: 9 }, detalle: 'Alumbra con luz rosa' });
  r.bloque({ id: CARTEL, nombre: 'Cartel de neón', ...nada, arriba: CELESTE, dureza: 0.3, brillo: 0.5, luz: { color: [0.5, 0.55, 0.9], radio: 7 }, modelo: cartel, vidrio: luzCartel, giro: rumboFrente, miniatura: chico(() => unir(cartel(), caja([0.1, 0.5, 0.04], MAGENTA, [0, 0.4, -0.4], [0, 0, -0.45])), 0.42, 0.2), detalle: 'Un rayo y tres renglones que nadie sabe leer. Va contra una pared' });
  r.bloque({ id: NUCLEO, nombre: 'El Núcleo', ...nada, arriba: CELESTE, colocable: false, dureza: Infinity, suelta: {}, choca: true, brillo: 0.5, luz: { color: [0.35, 0.95, 1.1], radio: 16 }, modelo: nucleo, vidrio: luzNucleo, giro: () => 0 });
  r.recetaSiHay({ da: PLACA, cantidad: 4, pide: { 'base:pizarra': 2, [NEON]: 1 } });
  r.recetaSiHay({ da: CRISTAL, cantidad: 4, pide: { [CHAPA]: 2, [NEON]: 1 } });
  r.recetaSiHay({ da: ROSA, cantidad: 2, pide: { [NEON]: 2, 'jardin:baya': 1 } });
  r.recetaSiHay({ da: CARTEL, cantidad: 1, pide: { [CHAPA]: 1, [NEON]: 1 } });
}
