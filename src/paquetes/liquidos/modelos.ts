import * as THREE from 'three';
import { seToma } from '../../render/brazo';
import type { Color } from '../../motor/tipos';
import { pieza, tallada, torno, tubo, unir, type Tres } from '../../render/piezas';

/** Un balde de madera con aros; `lleno` es el color de lo que lleva. */
export function balde(lleno?: Color): THREE.BufferGeometry {
  const partes = [
    pieza(torno([[0, -0.13], [0.105, -0.13], [0.14, 0.12], [0.122, 0.12], [0.092, -0.11], [0, -0.11]], 16), '#a07a4e', [0, 0, 0]),
    ...[[-0.08, 0.114], [0.07, 0.136]].map(([y, r]) => pieza(torno([[r!, y! - 0.013], [r! + 0.006, y! - 0.013], [r! + 0.008, y! + 0.013], [r!, y! + 0.013]], 16), '#55585c', [0, 0, 0])),
    pieza(tubo([[-0.135, 0.09, 0], [-0.1, 0.2, 0], [0, 0.245, 0], [0.1, 0.2, 0], [0.135, 0.09, 0]], 0.008), '#55585c', [0, 0, 0]),
  ];
  if (lleno) partes.push(pieza(torno([[0, 0.085], [0.118, 0.085]], 16), lleno, [0, 0, 0]));
  return seToma('asa', unir(...partes), 0, 0.245, 0);
}

const caja = (tam: Tres, color: Color, pos: Tres) => pieza(tallada(new THREE.BoxGeometry(...tam), 0.006), color, pos);
/** Ancho de las paredes de un canal. */
const PARED = 0.13;
/** Un canal, abierto hacia los lados que diga cada bit (los de `LADOS`, en `motor/canales.ts`). */
export function canal(lados = 0, piedra = false): THREE.BufferGeometry {
  const [fondo, pared, borde]: Color[] = piedra ? ['#5d6062', '#7b7e80', '#989b9c'] : ['#5f422b', '#8a6440', '#b58a5b'], c = 0.499 - PARED / 2, largo = 1 - PARED * 2;
  return unir(
    caja([0.998, 0.29, 0.998], fondo!, [0, 0.156, 0]),
    ...[[c, c], [c, -c], [-c, c], [-c, -c]].flatMap(([x, z]) => [caja([PARED, 0.62, PARED], pared!, [x!, 0.6, z!]), caja([PARED, 0.09, PARED], borde!, [x!, 0.954, z!])]),
    ...[[c, 0], [-c, 0], [0, c], [0, -c]].flatMap(([x, z], k) => (lados & (1 << k) ? [] : [caja([x ? PARED : largo, 0.62, x ? largo : PARED], pared!, [x!, 0.6, z!]), caja([x ? PARED : largo, 0.09, x ? largo : PARED], borde!, [x!, 0.954, z!])])),
  );
}
const chico = (g: THREE.BufferGeometry, k = 0.34) => g.scale(k, k, k).translate(0, -0.15, 0);
export const canalChico = (piedra: boolean) => chico(unir(canal(12, piedra), pieza(new THREE.BoxGeometry(0.76, 0.01, 0.99), '#3f86a0', [0, 0.72, 0])));

/** Un canal derecho sobre z con una hoja que sube y baja entre dos guías. */
export const compuerta = (abierta: boolean): THREE.BufferGeometry => {
  const y = abierta ? 0.72 : 0;
  return unir(
    canal(12), ...[-0.42, 0.42].map((x) => caja([0.12, 1.34, 0.2], '#6d4a2e', [x, 0.69, 0])), caja([0.98, 0.11, 0.17], '#6d4a2e', [0, 1.4, 0]),
    ...[-0.24, 0, 0.24].map((x, i) => caja([0.235, 0.72, 0.07], i % 2 ? '#a57c50' : '#96703f', [x, 0.66 + y * 0.72, 0])), ...[0.45, 0.85].map((h) => caja([0.72, 0.05, 0.09], '#3d3b3a', [0, h + y * 0.72, 0])),
    pieza(tubo([[0, 1 + y * 0.72, 0], [0, 1.6, 0]], 0.022), '#3d3b3a', [0, 0, 0]), pieza(new THREE.TorusGeometry(0.13, 0.02, 6, 18), '#3d3b3a', [0, 1.52, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
  );
};
export const compuertaChica = () => chico(compuerta(false), 0.28);
