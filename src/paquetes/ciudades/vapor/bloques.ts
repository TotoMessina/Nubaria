import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import type { Registro } from '../../../motor/registro';
import { bola, pieza, torno, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { vidriar } from '../../../render/vidrio';
import { rumboFrente } from '../../muebles/rumbos';
import { chico } from '../escarcha/modelos';
import { rueda } from '../volcan/modelos';

export const TABLON = 'vapor:tablon', CARTEL = 'vapor:cartel', CALDERA = 'vapor:caldera';
type G = THREE.BufferGeometry;
const MADERA = '#8a5c38', OSCURA = '#4a3222', COBRE = '#b8693f', BRONCE = '#d0a052', HIERRO = '#4c4e54', CLARO = '#efe0bf';
const caja = (tam: Tres, c: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(new THREE.BoxGeometry(...tam), c, pos, [1, 1, 1], giro);

/** Cartel de madera colgado de una vara, con un engranaje de bronce y dos renglones pintados. */
const cartel = (): G => unir(
  caja([1.3, 0.72, 0.07], MADERA, [0, 0.42, -0.4]), ...[0.8, 0.04].map((y) => caja([1.38, 0.07, 0.1], OSCURA, [0, y, -0.4])), ...[-0.66, 0.66].map((x) => caja([0.07, 0.8, 0.1], OSCURA, [x, 0.42, -0.4])),
  rueda(0.2, 10, BRONCE, 0.05).translate(-0.38, 0.42, -0.34), ...[0.55, 0.4, 0.27].flatMap((y, f) => Array.from({ length: 5 - (f === 2 ? 2 : 0) }, (_, i) => caja([0.06 + ((i * 5 + f) % 3) * 0.018, f ? 0.045 : 0.085, 0.012], CLARO, [-0.06 + i * 0.13, y, -0.36]))),
);
/** Una caldera parada, con remaches, un reloj de presión y un caño que da la vuelta. */
const caldera = (): G => unir(
  pieza(torno([[0, 0], [0.4, 0], [0.4, 0.08], [0.34, 0.1], [0.34, 0.95], [0.3, 1.08], [0.16, 1.2], [0, 1.24]], 24), COBRE, [0, 0, 0]), ...[0.14, 0.5, 0.92].map((y) => pieza(new THREE.TorusGeometry(0.345, 0.022, 6, 32), BRONCE, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
  ...vuelta(12, (c, s) => pieza(bola(0.016, 6), OSCURA, [c * 0.35, 0.86, s * 0.35])), pieza(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 20), BRONCE, [0, 0.72, 0.35], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.CylinderGeometry(0.074, 0.074, 0.056, 20), CLARO, [0, 0.72, 0.352], [1, 1, 1], [Math.PI / 2, 0, 0]), caja([0.01, 0.06, 0.01], '#b8322a', [0.014, 0.735, 0.384], [0, 0, -0.6]),
  caja([0.26, 0.2, 0.06], HIERRO, [0, 0.29, 0.33]), pieza(tubo([[0, 1.2, 0], [0, 1.42, 0], [0.16, 1.5, 0], [0.42, 1.42, 0], [0.44, 0.9, 0], [0.4, 0.4, 0]] as Tres[], 0.045, 1, 24, 9), BRONCE, [0, 0, 0]), pieza(new THREE.TorusGeometry(0.07, 0.014, 6, 16), '#b8322a', [0.44, 0.95, 0.07]),
);
const fuego = (): G => unir(...[-0.08, -0.03, 0.03, 0.08].map((x) => vidriar(new THREE.BoxGeometry(0.026, 0.13, 0.02).translate(x, 0.29, 0.362), '#ff9a3c', 0.95, 2)));

/** Lo propio de la gente del vapor. Lo demás es cobre, hierro y engranajes, como en la fragua. */
export function bloques(r: Registro): void {
  r.bloque({ id: TABLON, nombre: 'Tablón pintado', arriba: '#b98a58', lado: '#c69a66', textura: 'tablas', pisada: 'madera', dureza: 0.6, detalle: 'Madera clara, curtida por el sol y la arena' });
  r.bloque({ id: CARTEL, nombre: 'Cartel del oeste', arriba: MADERA, lado: OSCURA, pisada: 'madera', dureza: 0.2, modelo: cartel, giro: rumboFrente, miniatura: chico(cartel, 0.5, 0.4), detalle: 'Con un engranaje de bronce. Va contra una pared' });
  r.bloque({ id: CALDERA, nombre: 'Caldera', arriba: COBRE, lado: HIERRO, pisada: 'dura', dureza: 0.8, choca: true, luz: { color: [0.85, 0.42, 0.15], radio: 7 }, modelo: caldera, vidrio: fuego, giro: rumboFrente, miniatura: chico(caldera, 0.5, 0.65), detalle: 'Siempre hirviendo. Da calor y algo de luz' });
  r.recetaSiHay({ da: TABLON, cantidad: 4, pide: { 'base:tabla': 3, 'canon:arena': 1 } });
  r.recetaSiHay({ da: CARTEL, cantidad: 1, pide: { [TABLON]: 3 } });
  r.recetaSiHay({ da: CALDERA, cantidad: 1, pide: { 'ciudades:chapa-cobre': 4, 'ciudades:viga-hierro': 1 } });
}
