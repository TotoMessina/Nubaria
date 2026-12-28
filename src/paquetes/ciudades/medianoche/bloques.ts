import * as THREE from 'three';
import type { Registro } from '../../../motor/registro';
import { bola, pieza, torno, unir, vuelta } from '../../../render/piezas';
import { rumboFrente } from '../../muebles/rumbos';
import { bandera, caja } from '../bandera';
import { chico } from '../escarcha/modelos';

export const MADERA = 'noche:madera', VITRAL = 'noche:vitral', ESTANDARTE = 'noche:estandarte', LAPIDA = 'noche:lapida';
type G = THREE.BufferGeometry;
const VIOLETA = '#3c2650', PLATA = '#c9c6dc', PIEDRA = '#5f5c70', OSCURA = '#454254';

/** Una luna menguante de plata y tres estrellas, sobre violeta. */
const estandarte = (): G => bandera(VIOLETA, PLATA, '#221c2c', 3, [
  ...Array.from({ length: 11 }, (_, i) => { const a = -1.9 + (i / 10) * 3.8, g = 0.03 + Math.cos(a * 0.8) * 0.035; return pieza(bola(Math.max(0.018, g), 9), PLATA, [0.05 - Math.cos(a) * 0.17, 0.4 + Math.sin(a) * 0.18, -0.36], [1, 1, 0.4]); }),
  ...([[0.12, 0.42], [0.2, 0.26], [0, 0.05]] as const).map(([x, y]) => pieza(new THREE.OctahedronGeometry(0.035), PLATA, [x, y, -0.36], [1, 1.4, 0.4])),
]);
/** Una lápida de punta, un poco torcida, con flores que alguien cambia todos los días. */
const lapida = (): G => unir(
  caja([0.8, 0.12, 0.34], OSCURA, [0, 0.06, -0.12]), caja([0.6, 0.7, 0.16], PIEDRA, [0, 0.44, -0.12], [0, 0, 0.04]), pieza(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 3, 1), PIEDRA, [-0.028, 0.93, -0.12], [1, 1, 1], [Math.PI / 2, Math.PI, 0.04]),
  pieza(new THREE.TorusGeometry(0.09, 0.018, 6, 20, 4.4), PLATA, [-0.02, 0.72, -0.03], [1, 1, 0.5], [0, 0, 0.9]), ...[0.5, 0.42, 0.34].map((y, i) => caja([0.34 - i * 0.07, 0.025, 0.01], OSCURA, [-0.005, y, -0.036], [0, 0, 0.04])),
  pieza(torno([[0, 0], [0.06, 0], [0.075, 0.1], [0.05, 0.14], [0, 0.14]], 12), '#8a5a48', [0.24, 0.12, 0.14]), ...vuelta(5, (c, s, _a, i) => pieza(bola(0.035, 7), i % 2 ? '#c23a5a' : '#e8dff5', [0.24 + c * 0.05, 0.3 + (i % 2) * 0.04, 0.14 + s * 0.05])),
);

/** Lo que se construye en Noche Larga: tablas del color de la ciruela y ventanas que alumbran solas. */
export function bloques(r: Registro): void {
  r.bloque({ id: MADERA, nombre: 'Tabla ciruela', arriba: '#6a5278', lado: '#5d466c', textura: 'tablas', pisada: 'madera', dureza: 0.6, detalle: 'Madera de árbol seco, pintada de un color que no se decide' });
  r.bloque({ id: VITRAL, nombre: 'Vitral de medianoche', arriba: '#b86ad8', lado: '#c46ae0', textura: 'cristal', pisada: 'cristal', dureza: 0.4, brillo: 0.75, luz: { color: [0.3, 0.14, 0.4], radio: 6 }, detalle: 'Vidrio de colores. Alumbra de violeta aunque afuera no haya sol' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte de la luna', arriba: VIOLETA, lado: '#221c2c', pisada: 'madera', dureza: 0.2, modelo: estandarte, giro: rumboFrente, miniatura: chico(estandarte, 0.3, 0.2), detalle: 'Una luna de plata sobre violeta. Va contra una pared' });
  r.bloque({ id: LAPIDA, nombre: 'Lápida con flores', arriba: PIEDRA, lado: OSCURA, pisada: 'dura', dureza: 0.8, choca: true, modelo: lapida, giro: rumboFrente, miniatura: chico(lapida, 0.55, 0.5), detalle: 'De adorno. Las flores siempre están frescas' });
  r.recetaSiHay({ da: MADERA, cantidad: 4, pide: { 'noche:tronco': 1, 'jardin:baya': 1 } });
  r.recetaSiHay({ da: VITRAL, cantidad: 2, pide: { 'base:lampara': 1, 'prisma:cristal': 1, 'noche:tronco': 1 } });
  r.recetaSiHay({ da: ESTANDARTE, cantidad: 1, pide: { 'base:nubita': 3, 'noche:tronco': 1 } });
  r.recetaSiHay({ da: LAPIDA, cantidad: 1, pide: { 'base:pizarra': 3, 'jardin:soplo': 1 } });
}
