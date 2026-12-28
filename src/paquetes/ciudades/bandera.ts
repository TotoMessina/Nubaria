import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { paño, piel } from '../../render/animales';
import { bola, pieza, tubo, unir, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
export const caja = (tam: Tres, c: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), c, pos, [1, 1, 1], giro);
/** Un paño colgado de una vara contra la pared, terminado en `puntas` picos. El dibujo va encima, cerca de z = −0.36. */
export const bandera = (tela: Color, filo: Color, vara: Color, puntas: number, dibujo: readonly G[]): G => unir(
  piel(paño(18, 24, (u, v) => { const x = v - 0.5, pico = puntas ? Math.abs(((v * puntas) % 1) - 0.5) * 0.5 : 0; return [x * 0.76, 0.95 - u * (1.45 - pico), -0.41 + Math.sin(u * 5 + v * 4) * 0.014 + u * 0.03]; }), (x, y) => (Math.abs(x) > 0.33 || y > 0.88 ? filo : tela), 0.06),
  pieza(tubo([[-0.46, 0.97, -0.4], [0, 0.97, -0.4], [0.46, 0.97, -0.4]] as Tres[], 0.026), vara, [0, 0, 0]), ...[-0.46, 0.46].map((x) => pieza(bola(0.045, 8), filo, [x, 0.97, -0.4])), ...dibujo,
);
