import * as THREE from 'three';
import type { Registro } from '../../../motor/registro';
import { paño, piel } from '../../../render/animales';
import { bola, pieza, torno, tubo, unir, type Tres } from '../../../render/piezas';
import { rumboFrente } from '../../muebles/rumbos';
import { bandera } from '../bandera';
import { chico } from '../escarcha/modelos';

export const RAYADO = 'tinta:rayado', AGUADA = 'tinta:aguada', ESTANDARTE = 'tinta:estandarte', TINTERO = 'tinta:tintero';
type G = THREE.BufferGeometry;
const NEGRO = '#18171b', PAPEL = '#f6f3ea', GRIS = '#9b9994';

/** Una gota negra sobre papel, con dos salpicaduras. */
const estandarte = (): G => bandera(PAPEL, NEGRO, NEGRO, 0, [pieza(bola(0.15, 14), NEGRO, [0, 0.12, -0.36], [1, 1, 0.25]), pieza(new THREE.ConeGeometry(0.135, 0.36, 14), NEGRO, [0, 0.38, -0.36], [1, 1, 0.25]), pieza(bola(0.04, 8), NEGRO, [0.2, 0.02, -0.36], [1, 1, 0.3]), pieza(bola(0.025, 8), NEGRO, [-0.21, 0.3, -0.36], [1, 1, 0.3])]);
/** Un frasco de tinta con una pluma parada adentro. */
const tintero = (): G => unir(
  pieza(torno([[0, 0], [0.3, 0], [0.33, 0.05], [0.33, 0.3], [0.27, 0.38], [0.14, 0.41], [0.14, 0.5], [0.18, 0.51], [0.18, 0.56], [0.11, 0.56], [0.11, 0.44], [0, 0.44]], 8), NEGRO, [0, 0, 0]), pieza(new THREE.BoxGeometry(0.34, 0.2, 0.01), PAPEL, [0, 0.17, 0.309]), ...[0.2, 0.15, 0.1].map((y, i) => pieza(new THREE.BoxGeometry(0.24 - i * 0.06, 0.018, 0.006), NEGRO, [0, y, 0.317])),
  pieza(tubo([[0, 0.42, 0], [0.08, 0.8, 0], [0.24, 1.2, -0.02], [0.42, 1.44, -0.04]] as Tres[], 0.016, 0.3, 16, 6), GRIS, [0, 0, 0]),
  ...[-1, 1].map((k) => piel(paño(14, 5, (u, v) => { const a = u ** 0.9, w = Math.sin(Math.PI * (0.12 + u * 0.82)) * 0.13 * v * k; return [0.07 + a * 0.36 + w * 0.8, 0.76 + a * 0.7 - w * 0.55, -0.02 - v * 0.03]; }), (x, y) => (Math.sin(x * 60 + y * 45) > 0.8 ? GRIS : PAPEL), 0.05)),
);

/** Lo que se construye en Tinta: papel, tinta, y lo que hay en el medio. */
export function bloques(r: Registro): void {
  r.bloque({ id: RAYADO, nombre: 'Papel rayado', arriba: '#e4e1d8', lado: '#d2cfc6', textura: 'laminas', dureza: 0.3, detalle: 'Con renglones, para que nadie se tuerza' });
  r.bloque({ id: AGUADA, nombre: 'Aguada gris', arriba: GRIS, lado: '#8c8a86', textura: 'liso', dureza: 0.4, detalle: 'Tinta con mucha agua. Sirve de sombra' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte de la gota', arriba: PAPEL, lado: NEGRO, pisada: 'blanda', dureza: 0.2, modelo: estandarte, giro: rumboFrente, miniatura: chico(estandarte, 0.3, 0.2), detalle: 'Una gota que se le cayó a alguien. Va contra una pared' });
  r.bloque({ id: TINTERO, nombre: 'Tintero con pluma', arriba: NEGRO, lado: '#2a292e', pisada: 'cristal', dureza: 0.4, choca: true, modelo: tintero, giro: rumboFrente, miniatura: chico(tintero, 0.55, 0.6), detalle: 'De adorno. No lo vuelques' });
  r.recetaSiHay({ da: RAYADO, cantidad: 4, pide: { 'tinta:papel': 4, 'tinta:negra': 1 } });
  r.recetaSiHay({ da: AGUADA, cantidad: 4, pide: { 'tinta:papel': 2, 'tinta:negra': 2 } });
  r.recetaSiHay({ da: ESTANDARTE, cantidad: 1, pide: { 'tinta:papel': 3, 'tinta:negra': 1 } });
  r.recetaSiHay({ da: TINTERO, cantidad: 1, pide: { 'tinta:negra': 3, 'altura:pluma': 1 } });
}
