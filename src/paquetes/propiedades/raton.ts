import * as THREE from 'three';
import { en, esfera, par, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { torno, tubo, unir } from '../../render/piezas';

const GRIS = '#8a7f78', PANZA = '#c9beb4', ROSA = '#d99a94';
let hecho: THREE.BufferGeometry | null = null;
/** Mira hacia +z y mide menos de medio bloque con la cola. */
export const raton = (): THREE.BufferGeometry => (hecho ??= unir(
  piel(en(esfera(0.5, 16), [0, 0.085, 0], [0.15, 0.14, 0.24]), (_x, _y, _z, arriba) => (arriba < -0.4 ? PANZA : GRIS)),
  piel(en(esfera(0.5, 14), [0, 0.1, 0.13], [0.1, 0.095, 0.13]), GRIS), piel(en(esfera(0.5, 8), [0, 0.095, 0.195], [0.022, 0.02, 0.02]), ROSA),
  ...par(en(esfera(0.5, 10), [0.04, 0.15, 0.1], [0.062, 0.066, 0.018], [0, 0.3, 0])).map((g) => piel(g, ROSA)),
  ...par(en(esfera(0.5, 8), [0.031, 0.118, 0.168], [0.017, 0.02, 0.017])).map((g) => piel(g, '#151010', 0)),
  ...[0.075, -0.07].flatMap((z) => par(en(esfera(0.5, 8), [0.045, 0.014, z], [0.03, 0.028, 0.055])).map((g) => piel(g, ROSA))),
  piel(tubo([[0, 0.07, -0.11], [0.03, 0.03, -0.2], [-0.03, 0.025, -0.28], [0.03, 0.04, -0.36]], 0.012, 0.3), ROSA),
));
/** La bolsa del ladrón, al hombro, tan llena que asoman monedas. */
const bolsa = (): THREE.BufferGeometry => unir(
  piel(torno([[0, -0.27], [0.17, -0.25], [0.26, -0.12], [0.24, 0.04], [0.12, 0.17], [0.05, 0.21], [0.09, 0.29], [0.06, 0.3], [0, 0.24]], 20), (_x, y) => (y > 0.18 && y < 0.225 ? '#6b4a2c' : '#cbb489')),
  ...[[0.05, 0.28, 0.03, 0.4], [-0.04, 0.29, -0.02, -0.5], [0, 0.31, 0.03, 1.2]].map(([x, y, z, g]) => piel(en(new THREE.CylinderGeometry(0.055, 0.055, 0.016, 14), [x!, y!, z!], [1, 1, 1], [1.2, 0, g!]), '#f0c65a')),
);
const material = materialModelo({ vertexColors: true }, 0.8);
export const mallaRaton = (): THREE.Mesh => { const m = new THREE.Mesh(raton(), material); m.scale.setScalar(1.35); m.castShadow = true; return m; };
export const mallaBolsa = (): THREE.Mesh => { const m = new THREE.Mesh(bolsa(), material.clone()); m.castShadow = true; m.position.set(-0.16, 1.2, -0.3); m.rotation.set(-0.35, 0, 0.25); return m; };
