import * as THREE from 'three';
import { en, esfera, miembro, paño, piel } from '../../render/animales';
import { torno, unir, vuelta } from '../../render/piezas';

type G = THREE.BufferGeometry;
/* Las comidas van apoyadas en y = 0 y miden unos 0,2: sirven igual en la sartén que en el plato. */
const disco = (r: number, alto: number, lados = 26) => torno([[0, 0], [r * 0.94, 0], [r, alto * 0.45], [r * 0.93, alto], [0, alto]], lados);
const manchas = (x: number, z: number, k = 60) => Math.sin(x * k + 1) * Math.sin(z * k * 0.9 + 2);

const clara = (x: number, z: number) => paño(6, 30, (u, v) => {
  const a = v * Math.PI * 2, r = u * (0.075 + Math.sin(a * 3 + x * 40) * 0.009 + Math.sin(a * 5) * 0.005);
  return [x + Math.cos(a) * r, 0.013 * (1 - u ** 3), z + Math.sin(a) * r];
});
const huevoFrito = () => unir(
  piel(clara(0, 0), (x, _y, z) => (Math.hypot(x, z) > 0.068 ? '#d8b27a' : '#f7f2e6'), 0.04),
  piel(en(esfera(0.03, 14), [0.008, 0.014, 0.004], [1, 0.6, 1]), '#f2a21f', 0.04),
);
const pez = (z = 0, giro = 0) => {
  const cuerpo = unir(
    piel(miembro([[-0.1, 0.022, 0, 0.012], [-0.07, 0.025, 0, 0.027], [-0.02, 0.026, 0, 0.034], [0.04, 0.025, 0, 0.026], [0.085, 0.022, 0, 0.01]], 12, 20), (x, y) => (Math.abs(((x * 26 + 40) % 1) - 0.5) < 0.13 && x > -0.06 && y > 0.025 ? '#4e2f1a' : y > 0.03 ? '#b9783c' : '#d6a268'), 0.12),
    piel(paño(3, 6, (u, v) => [0.08 + u * 0.05, 0.022, (v - 0.5) * (0.015 + u * 0.075)]), '#7a4a26', 0.1),
    piel(en(esfera(0.005, 6), [-0.082, 0.038, 0.012]), '#f1ead8', 0),
  );
  return cuerpo.scale(1, 0.9, 1.15).rotateY(giro).translate(0, 0, z);
};
const zanahoria = (x: number, z: number, giro: number, k = 1) =>
  piel(miembro([[-0.075, 0.016, 0, 0.018], [-0.03, 0.017, 0, 0.0165], [0.04, 0.012, 0, 0.01], [0.085, 0.008, 0, 0.003]], 9, 14), (q, y) => (y > 0.026 || Math.abs(((q * 34 + 40) % 1) - 0.5) < 0.1 ? '#8a4a1c' : '#e0762a'), 0.1).scale(k, k, k).rotateY(giro).translate(x, 0, z);
const rodajas = (n: number, r: number, y: number) => vuelta(n, (c, s, a, i) => piel(en(new THREE.CylinderGeometry(0.018, 0.018, 0.009, 12), [c * r * (0.7 + (i % 3) * 0.2), y + (i % 2) * 0.004, s * r * (0.7 + (i % 3) * 0.2)], [1, 1, 1], [Math.sin(a * 3) * 0.35, 0, Math.cos(a * 2) * 0.35]), '#ee8230', 0.08));
const arandanos = (n: number, r: number, y: number) => vuelta(n, (c, s, _a, i) => { const k = i % 3 ? 1 : 0.35; return piel(en(esfera(0.0125, 8), [c * r * k, y + (k < 1 ? 0.006 : 0), s * r * k]), i % 2 ? '#454a8c' : '#59549e', 0.12); });
const hojitas = (n: number, r: number, y: number) => vuelta(n, (c, s, a, i) => { const k = 0.4 + (i % 3) * 0.3; return piel(en(new THREE.BoxGeometry(0.014, 0.003, 0.007), [c * r * k, y, s * r * k], [1, 1, 1], [0, a * 2, 0.2]), '#5c8a3a', 0.15); });
const tostada = () => piel(en(new THREE.BoxGeometry(0.17, 0.028, 0.14, 10, 2, 10), [0, 0.014, 0]), (x, y, z) => (Math.abs(x) > 0.078 || Math.abs(z) > 0.063 || y < 0.02 ? '#9a6230' : '#dcae6c'), 0.14);
const revuelto = () => vuelta(13, (c, s, a, i) => piel(en(esfera(0.026, 9), [c * 0.06 * (0.3 + (i % 3) * 0.4), 0.014 + (i % 3 ? 0 : 0.012), s * 0.06 * (0.3 + (i % 3) * 0.4)], [1.2, 0.65, 1], [0, a, 0]), i % 2 ? '#f0c650' : '#e6b23c', 0.14));
const caldo = (tono: string, k = 60) => piel(disco(0.112, 0.024), (x, y, z) => (y > 0.02 && manchas(x, z, k) > 0.55 ? '#f0b060' : tono), 0.1);

/** Lo que se ve en la sartén, y en el plato si no es de otro paquete. */
export const COMIDAS: Readonly<Record<string, () => G>> = {
  'cocina:huevo-frito': huevoFrito,
  'cocina:pescado-asado': () => pez(0, 0.35),
  'cocina:zanahoria-asada': () => unir(zanahoria(0, -0.045, 0.15), zanahoria(0.005, 0, 3.3), zanahoria(-0.005, 0.045, 0.1)),
  'cocina:mermelada': () => unir(tostada(), piel(en(disco(0.06, 0.012), [0, 0.027, 0], [1.1, 1, 0.9]), (x, _y, z) => (manchas(x, z, 90) > 0.4 ? '#7d6fc0' : '#473f86'), 0.12)),
  'fauna:tortilla': () => piel(disco(0.115, 0.045), (x, y, z) => (y < 0.03 ? '#d9a441' : manchas(x, z) > 0.3 ? '#a8682a' : '#e0b04e'), 0.12),
  'cocina:panqueques': () => unir(...[0, 1, 2].map((i) => piel(en(disco(0.096 - i * 0.004, 0.02), [i % 2 ? 0.005 : -0.004, i * 0.02, (i - 1) * 0.004]), (_x, y) => (y > 0.012 + i * 0.02 ? '#b9783a' : '#efd193'), 0.12)), ...arandanos(9, 0.045, 0.07)),
  'cocina:revuelto': () => unir(...revuelto(), ...rodajas(6, 0.07, 0.032), ...hojitas(6, 0.07, 0.045)),
  'cocina:pescado-verduras': () => unir(pez(-0.03, 0.12), ...rodajas(5, 0.05, 0.007).map((g) => g.translate(0, 0, 0.055)), ...hojitas(4, 0.05, 0.02).map((g) => g.translate(0, 0, 0.05))),
  'pesca:guiso': () => unir(caldo('#c47a3c'), ...arandanos(6, 0.07, 0.026), ...hojitas(6, 0.08, 0.028)),
  'jardin:compota': () => unir(caldo('#a8485a', 80), ...rodajas(4, 0.06, 0.024), ...arandanos(6, 0.08, 0.026)),
  'cocina:caramelos': () => unir(...vuelta(7, (c, s, a, i) => piel(en(new THREE.IcosahedronGeometry(0.021, 1), [i ? c * 0.055 : 0, 0.016, i ? s * 0.055 : 0], [1.2, 0.8, 1], [0, a, 0]), i % 2 ? '#e8a028' : '#d08416', 0.1))),
  'cocina:zanahorias-miel': () => unir(piel(disco(0.1, 0.007), '#e0a02c', 0.06), zanahoria(0, -0.045, 0.15), zanahoria(0.005, 0, 3.3), zanahoria(-0.005, 0.045, 0.1), ...vuelta(5, (c, s) => piel(en(esfera(0.013, 8), [c * 0.05, 0.03, s * 0.04], [1.5, 0.5, 1]), '#f3bd4a', 0.04)), ...hojitas(5, 0.06, 0.036)),
  'cocina:bizcochuelo': () => unir(
    piel(new THREE.CylinderGeometry(0.1, 0.105, 0.075, 28, 3, false, 0, Math.PI * 1.75).translate(0, 0.0375, 0), (x, y, z) => (y > 0.07 ? '#c07a30' : manchas(x + y, z, 90) > 0.4 ? '#d9a552' : '#efc97a'), 0.08),
    piel(en(disco(0.075, 0.009), [0, 0.075, 0]), '#e8a02a', 0.05), ...vuelta(6, (c, s, _a, i) => piel(en(esfera(0.012, 7), [c * 0.088, 0.062 - (i % 3) * 0.008, s * 0.092], [0.8, 1.7, 0.8]), '#e8a02a', 0.05)),
  ),
  'cocina:cazuela': () => unir(caldo('#b3502a'), pez(-0.02, 0.4).scale(0.7, 0.9, 0.7).translate(0, 0.012, 0), ...rodajas(5, 0.08, 0.026), piel(en(esfera(0.022, 12), [0.05, 0.028, 0.05], [1, 0.6, 1]), '#f7f2e6', 0.04), piel(en(esfera(0.012, 10), [0.05, 0.04, 0.05], [1, 0.5, 1]), '#f2a21f', 0.03), ...hojitas(6, 0.07, 0.036)),
};
export const quemado = (): G => unir(...vuelta(7, (c, s, a, i) => { const k = i ? 0.05 : 0; return piel(en(new THREE.IcosahedronGeometry(0.034, 1), [c * k, 0.02 + (i % 2) * 0.008, s * k], [1.2, 0.75, 1], [a, a * 2, 0]), (x, _y, z) => (manchas(x, z, 90) > 0.5 ? '#4a3a30' : '#211c1a'), 0.25); }));

const plato = () => piel(torno([[0, -0.012], [0.08, -0.012], [0.15, 0.012], [0.152, 0.018], [0.09, 0], [0, 0]], 30), (x, _y, z) => (Math.abs(Math.hypot(x, z) - 0.137) < 0.006 ? '#5c7c94' : '#c9c2b2'), 0.04);
const cuenco = () => piel(torno([[0, -0.045], [0.06, -0.045], [0.065, -0.035], [0.115, 0], [0.132, 0.034], [0.124, 0.034], [0.11, 0.004], [0, 0]], 28), (_x, y) => (y > 0.02 ? '#c48a5c' : '#9a5f3c'), 0.1);
/** Servida, para la mano y la mochila. */
export const servida = (id: string): G => unir(id === 'cocina:cazuela' ? cuenco() : plato(), COMIDAS[id]!());
export const quemadoServido = () => unir(plato(), quemado());

/** Sartén de hierro sobre un trípode, con el mango hacia +z. El fondo queda en y = 0. */
export const sarten = (): G => unir(
  piel(torno([[0, -0.014], [0.125, -0.014], [0.15, 0.036], [0.143, 0.038], [0.12, 0], [0, 0]], 28), '#35363a', 0.14),
  piel(miembro([[0, 0.028, 0.143, 0.011], [0, 0.05, 0.22, 0.0095], [0, 0.056, 0.31, 0.012], [0, 0.052, 0.35, 0.007]], 8, 14), (_x, _y, z) => (z > 0.24 ? '#6d4a2e' : '#35363a'), 0.1),
  ...vuelta(3, (c, s) => piel(miembro([[c * 0.12, -0.014, s * 0.12, 0.008], [c * 0.155, -0.33, s * 0.12, 0.007]], 6, 4), '#2b2c2f', 0.1)),
);
/** Una bocanada de vapor o de humo. */
export const bocanada = (): G => new THREE.IcosahedronGeometry(0.05, 2);
