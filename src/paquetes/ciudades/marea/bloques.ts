import * as THREE from 'three';
import type { Registro } from '../../../motor/registro';
import { bola, pieza, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { rumboFrente } from '../../muebles/rumbos';
import { bandera, caja } from '../bandera';
import { chico } from '../escarcha/modelos';

export const TABLA = 'palmares:tabla', ESTANDARTE = 'palmares:estandarte', ANCLA = 'palmares:ancla', RED = 'palmares:red';
type G = THREE.BufferGeometry;
const ROJO = '#b8323a', CREMA = '#f1e6cc', HIERRO = '#4a5560', SOGA = '#c9a86a';

/** Un cangrejo crema sobre rojo, con las pinzas en alto. */
const estandarte = (): G => bandera(ROJO, CREMA, '#8a6a42', 2, [
  pieza(bola(0.13, 14), CREMA, [0, 0.22, -0.36], [1.35, 0.85, 0.3]), ...[-1, 1].flatMap((k) => [
    pieza(tubo([[k * 0.14, 0.26, -0.36], [k * 0.26, 0.36, -0.35], [k * 0.2, 0.5, -0.35]] as Tres[], 0.024), CREMA, [0, 0, 0]), pieza(new THREE.TorusGeometry(0.055, 0.024, 6, 14, 4.6), CREMA, [k * 0.18, 0.57, -0.35], [1, 1, 0.6], [0, 0, 2.4]),
    ...[0, 1, 2].map((i) => pieza(tubo([[k * 0.13, 0.2 - i * 0.03, -0.36], [k * 0.25, 0.17 - i * 0.05, -0.35], [k * 0.28, 0.06 - i * 0.05, -0.35]] as Tres[], 0.013), CREMA, [0, 0, 0])), pieza(bola(0.022, 8), ROJO, [k * 0.045, 0.27, -0.31]),
  ]),
]);
/** Un ancla clavada de punta, con un pedazo de soga en la argolla. */
const ancla = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 10), HIERRO, [0, 0.72, 0]), pieza(new THREE.TorusGeometry(0.12, 0.032, 8, 20), HIERRO, [0, 1.36, 0]), caja([0.72, 0.09, 0.09], '#7a5a3a', [0, 1.1, 0]), ...[-1, 1].map((k) => pieza(bola(0.06, 8), HIERRO, [k * 0.37, 1.1, 0])),
  pieza(tubo([[-0.48, 0.5, 0], [-0.4, 0.26, 0], [0, 0.12, 0], [0.4, 0.26, 0], [0.48, 0.5, 0]] as Tres[], 0.055, 0.75, 22, 9), HIERRO, [0, 0, 0]), ...[-1, 1].map((k) => pieza(new THREE.ConeGeometry(0.11, 0.24, 4), HIERRO, [k * 0.46, 0.54, 0], [1, 1, 0.4], [0, 0, k * 0.35])),
  pieza(tubo([[0.1, 1.36, 0], [0.24, 1.1, 0.12], [0.12, 0.7, 0.14], [0.26, 0.3, 0.2], [0.1, 0.05, 0.36], [-0.2, 0.04, 0.32]] as Tres[], 0.026, 1, 34, 7), SOGA, [0, 0, 0]),
);
/** Una red doblada en un montón, con sus corchos. */
const red = (): G => unir(
  ...[0, 1, 2, 3].map((k) => pieza(new THREE.TorusGeometry(0.34 - k * 0.06, 0.07, 7, 20), k % 2 ? '#8fb0a8' : '#a4c2b8', [(k % 2) * 0.03, 0.07 + k * 0.1, 0], [1, 1, 1], [Math.PI / 2, 0, k])), ...vuelta(7, (c, s, _a, i) => pieza(bola(0.055, 8), i % 2 ? '#e07a3a' : CREMA, [c * 0.36, 0.14 + (i % 3) * 0.07, s * 0.36])),
  ...vuelta(12, (c, s, a) => pieza(new THREE.CylinderGeometry(0.007, 0.007, 0.5, 4), '#6f958c', [c * 0.25, 0.26, s * 0.25], [1, 1, 1], [s * 0.7, a, -c * 0.7])),
);

/** Lo que se construye en los Palmares: lo que trajo el mar, pintado del color del mar. */
export function bloques(r: Registro): void {
  r.bloque({ id: TABLA, nombre: 'Tabla turquesa', arriba: '#55b3b0', lado: '#48a3a2', textura: 'tablas', pisada: 'madera', dureza: 0.6, detalle: 'Madera de barco, repintada mil veces' });
  r.bloque({ id: ESTANDARTE, nombre: 'Bandera del cangrejo', arriba: ROJO, lado: '#8a6a42', pisada: 'madera', dureza: 0.2, modelo: estandarte, giro: rumboFrente, miniatura: chico(estandarte, 0.3, 0.2), detalle: 'Un cangrejo con las pinzas en alto. Va contra una pared' });
  r.bloque({ id: ANCLA, nombre: 'Ancla vieja', arriba: HIERRO, lado: '#3d4750', pisada: 'dura', dureza: 0.8, choca: true, modelo: ancla, giro: rumboFrente, miniatura: chico(ancla, 0.5, 0.7), detalle: 'De adorno. Nadie sabe de qué barco' });
  r.bloque({ id: RED, nombre: 'Red doblada', arriba: '#a4c2b8', lado: '#8fb0a8', pisada: 'blanda', dureza: 0.2, choca: true, modelo: red, giro: () => 0, miniatura: chico(red, 0.75, 0.25), detalle: 'De adorno. Todavía huele a mar' });
  r.recetaSiHay({ da: TABLA, cantidad: 4, pide: { 'palmares:tronco': 1, 'palmares:coral': 1 } });
  r.recetaSiHay({ da: ESTANDARTE, cantidad: 1, pide: { 'base:nubita': 3, 'palmares:coral': 1 } });
  r.recetaSiHay({ da: ANCLA, cantidad: 1, pide: { 'maquinas:lingote-hierro': 2, 'palmares:tronco': 1 } });
  r.recetaSiHay({ da: RED, cantidad: 1, pide: { 'base:nubita': 2, 'palmares:hojas': 2 } });
}
