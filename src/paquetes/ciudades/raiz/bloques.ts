import * as THREE from 'three';
import type { Registro } from '../../../motor/registro';
import { en, esfera, par, piel } from '../../../render/animales';
import { bola, pieza, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { rumboFrente } from '../../muebles/rumbos';
import { bandera } from '../bandera';
import { chico } from '../escarcha/modelos';

export const CANAS = 'selva:canas', ESTANDARTE = 'selva:estandarte', CRANEO = 'selva:craneo', NIDADA = 'selva:nidada';
type G = THREE.BufferGeometry;
const HUESO = '#e8ddc4', SOMBRA = '#3a2c22', VERDE = '#3f6b34', AMBAR = '#e0b040';

/** Una huella de tres dedos sobre verde. */
const estandarte = (): G => bandera(VERDE, AMBAR, '#5a4028', 5, [pieza(bola(0.1, 12), AMBAR, [0, 0.16, -0.36], [1, 1.1, 0.25]), ...[-1, 0, 1].map((k) => pieza(new THREE.ConeGeometry(0.05, 0.34, 6), AMBAR, [k * 0.15, 0.4 - Math.abs(k) * 0.05, -0.36], [1, 1, 0.4], [0, 0, -k * 0.5]))]);
/** El cráneo de algo enorme, visto de frente y con todos los dientes. */
const craneo = (): G => unir(
  piel(en(esfera(0.46, 22), [0, 0.62, -0.18], [1.05, 0.78, 0.7]), HUESO, 0.08), piel(en(esfera(0.3, 18), [0, 0.38, 0.2], [0.95, 0.62, 1.15]), HUESO, 0.08), ...par(pieza(bola(0.11, 12), SOMBRA, [0.24, 0.7, 0.1], [1, 1.1, 0.6])), ...par(pieza(bola(0.035, 8), SOMBRA, [0.09, 0.45, 0.5], [1, 1.3, 0.6])),
  ...par(pieza(tubo([[0.2, 0.92, -0.05], [0.3, 1.18, 0.05], [0.26, 1.38, 0.28]] as Tres[], 0.075, 0.12, 12, 9), '#cdbf9f', [0, 0, 0])), pieza(tubo([[-0.27, 0.06, -0.05], [-0.2, 0.02, 0.32], [0, 0.0, 0.46], [0.2, 0.02, 0.32], [0.27, 0.06, -0.05]] as Tres[], 0.06, 1, 18, 8), '#d8cbad', [0, 0, 0]),
  ...[-3, -2, -1, 0, 1, 2, 3].flatMap((k) => { const x = k * 0.075, z = 0.5 - Math.abs(k) * 0.045; return [pieza(new THREE.ConeGeometry(0.03, 0.15, 6), '#fffaf0', [x, 0.2, z], [1, 1, 1], [Math.PI, 0, 0]), pieza(new THREE.ConeGeometry(0.024, 0.1, 6), '#fffaf0', [x + 0.03, 0.08, z - 0.04])]; }),
);
/** Un nido de paja con tres huevos manchados. Uno está rajado. */
const nidada = (): G => unir(
  ...[0, 1, 2].map((k) => pieza(new THREE.TorusGeometry(0.36 - k * 0.02, 0.075, 7, 22), k % 2 ? '#b8954f' : '#a07f3e', [0, 0.07 + k * 0.09, 0], [1, 1, 1], [Math.PI / 2, 0, k])), ...vuelta(14, (c, s, a) => pieza(new THREE.CylinderGeometry(0.01, 0.006, 0.3, 4), '#c9a860', [c * 0.38, 0.2, s * 0.38], [1, 1, 1], [s * 0.9, a, -c * 0.9])),
  ...([[-0.13, -0.08, '#cfe0c0'], [0.15, -0.05, '#e8d8b8'], [0, 0.15, '#c8d8e0']] as const).flatMap(([x, z, c], i) => [piel(en(esfera(0.14, 14), [x, 0.3, z], [1, 1.35, 1]), (a, b) => (Math.sin(a * 60 + i) * Math.sin(b * 55) > 0.55 ? '#6a7a4a' : c), 0.05)]),
  pieza(tubo([[0.02, 0.42, 0.26], [0.05, 0.36, 0.29], [0, 0.31, 0.3], [0.04, 0.26, 0.29]] as Tres[], 0.008), SOMBRA, [0, 0, 0]),
);

/** Lo que se construye en Selva Honda: cañas atadas, y huesos que ya estaban. */
export function bloques(r: Registro): void {
  r.bloque({ id: CANAS, nombre: 'Pared de cañas', arriba: '#b8a860', lado: '#a89a52', textura: ['anillos', 'corteza'], pisada: 'madera', dureza: 0.5, detalle: 'Cañas atadas con liana. Deja pasar el aire y los chismes' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte de la huella', arriba: VERDE, lado: '#5a4028', pisada: 'madera', dureza: 0.2, modelo: estandarte, giro: rumboFrente, miniatura: chico(estandarte, 0.3, 0.2), detalle: 'Tres dedos dorados. Va contra una pared' });
  r.bloque({ id: CRANEO, nombre: 'Cráneo gigante', arriba: HUESO, lado: '#cdbf9f', pisada: 'dura', dureza: 0.7, choca: true, modelo: craneo, giro: rumboFrente, miniatura: chico(craneo, 0.45, 0.6), detalle: 'De adorno. Mira fijo a todo el mundo' });
  r.bloque({ id: NIDADA, nombre: 'Nidada', arriba: '#b8954f', lado: '#a07f3e', pisada: 'blanda', dureza: 0.3, colocable: false, suelta: { 'base:tronco': 1 }, choca: true, modelo: nidada, giro: () => 0 });
  r.recetaSiHay({ da: CANAS, cantidad: 4, pide: { 'selva:tronco': 1, 'selva:hojas': 1 } });
  r.recetaSiHay({ da: ESTANDARTE, cantidad: 1, pide: { 'base:nubita': 3, 'selva:hojas': 1 } });
  r.recetaSiHay({ da: CRANEO, cantidad: 1, pide: { 'confines:hueso': 4 } });
}
