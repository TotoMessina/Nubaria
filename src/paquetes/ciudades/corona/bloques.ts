import * as THREE from 'three';
import type { Registro } from '../../../motor/registro';
import { paño, piel } from '../../../render/animales';
import { bola, pieza, tubo, unir, type Tres } from '../../../render/piezas';
import { rumboFrente } from '../../muebles/rumbos';
import { chico } from '../escarcha/modelos';

export const SILLAR = 'corona:sillar', ENTRAMADO = 'corona:entramado', ESTANDARTE = 'corona:estandarte';
const ROJO = '#a32a34', ORO = '#e0b24a', MADERA = '#5a3f2b';

/** Paño rojo y largo con una corona dorada, terminado en dos puntas. */
const estandarte = (): THREE.BufferGeometry => unir(
  piel(paño(18, 12, (u, v) => { const x = v - 0.5; return [x * 0.74, 0.95 - u * (1.25 + Math.abs(x) * 0.9), -0.41 + Math.sin(u * 5 + v * 4) * 0.016 + u * 0.03]; }), (x, y) => (Math.abs(x) > 0.31 || y > 0.88 ? ORO : ROJO), 0.06),
  pieza(tubo([[-0.44, 0.97, -0.4], [0, 0.97, -0.4], [0.44, 0.97, -0.4]] as Tres[], 0.025), MADERA, [0, 0, 0]), ...[-0.44, 0.44].map((x) => pieza(bola(0.045, 8), ORO, [x, 0.97, -0.4])),
  pieza(new THREE.BoxGeometry(0.34, 0.08, 0.03), ORO, [0, 0.36, -0.36]), ...[-0.14, 0, 0.14].flatMap((x) => [pieza(new THREE.ConeGeometry(0.055, x ? 0.18 : 0.25, 4), ORO, [x, x ? 0.48 : 0.51, -0.36], [1, 1, 0.35]), pieza(bola(0.026, 7), '#e8f0ff', [x, x ? 0.58 : 0.65, -0.36])]),
);

/** Lo que se construye en La Corona: piedra clara, y paredes blancas con las vigas a la vista. */
export function bloques(r: Registro): void {
  r.bloque({ id: SILLAR, nombre: 'Sillar del reino', arriba: '#cfc6b2', lado: '#c0b7a3', textura: 'ladrillo', pisada: 'dura', dureza: 1.4, pide: 1, detalle: 'Piedra clara cortada a escuadra, para castillos y murallas' });
  r.bloque({ id: ENTRAMADO, nombre: 'Pared encalada con vigas', arriba: '#6b4a31', lado: '#efe3c8', textura: ['tablas', 'liso'], pisada: 'madera', dureza: 0.7, detalle: 'Barro, paja y cal. Va entre vigas de madera' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte del reino', arriba: ROJO, lado: MADERA, pisada: 'madera', dureza: 0.2, modelo: estandarte, giro: rumboFrente, miniatura: chico(estandarte, 0.3, 0.2), detalle: 'Una corona dorada sobre rojo. Va contra una pared' });
  r.recetaSiHay({ da: SILLAR, cantidad: 4, pide: { 'base:pizarra': 4 } });
  r.recetaSiHay({ da: ENTRAMADO, cantidad: 4, pide: { 'base:arcilla': 2, 'base:tabla': 1 } });
  r.recetaSiHay({ da: ESTANDARTE, cantidad: 1, pide: { 'base:nubita': 3, 'base:tabla': 1 } });
}
