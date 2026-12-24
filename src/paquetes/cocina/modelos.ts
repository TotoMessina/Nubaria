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

const papas = (n: number, r: number, y: number, k = 1) => vuelta(n, (c, s, a, i) => { const q = 0.55 + (i % 3) * 0.22; return piel(en(new THREE.BoxGeometry(0.036, 0.024, 0.028, 2, 2, 2), [c * r * q, y + (i % 2) * 0.006, s * r * q], [k, k, k], [0.15, a * 2.3, 0.1]), (_x, h) => (h > y + 0.013 ? '#e8b95a' : '#d49a3e'), 0.14); });
const hogaza = () => piel(en(esfera(0.1, 22), [0, 0.036, 0], [1.12, 0.62, 0.8]), (x, y, z) => (y > 0.07 && Math.abs(((x + z * 0.35) * 17 + 40.5) % 1 - 0.5) < 0.13 ? '#f0d8a4' : y < 0.012 ? '#8f5a2a' : manchas(x, z, 40) > 0.35 ? '#b06c2c' : '#c98a45'), 0.13);
const papaAsada = (x: number, z: number, giro: number) => unir(
  piel(en(esfera(0.045, 14), [0, 0.032, 0], [1.4, 0.75, 1]), (a, y) => (y > 0.052 && Math.abs(a) < 0.05 ? '#f3dfa0' : manchas(a, y, 90) > 0.3 ? '#8a5c30' : '#b07c44'), 0.13),
  piel(en(new THREE.BoxGeometry(0.02, 0.01, 0.02), [0.004, 0.068, 0], [1, 1, 1], [0, 0.4, 0]), '#f6e27a', 0.03),
).rotateY(giro).translate(x, 0, z);
const fideos = () => vuelta(16, (_c, _s, a, i) => {
  const r = 0.03 + (i % 4) * 0.017, x = Math.cos(a) * 0.025, z = Math.sin(a) * 0.025, y = 0.008 + (i % 5) * 0.007;
  return piel(miembro([0, 1, 2, 3, 4].map((k) => { const b = a + k * 1.1; return [x + Math.cos(b) * r, y + Math.sin(k * 2 + i) * 0.004, z + Math.sin(b) * r, 0.0048] as [number, number, number, number]; }), 5, 12), i % 3 ? '#ecd28a' : '#e2c272', 0.07);
});

const tomates = (n: number, r: number, y: number, k = 1) => vuelta(n, (c, s, _a, i) => piel(en(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 12), [c * r, y + (i % 2) * 0.003, s * r], [k, 1, k]), (x, _y, z) => (Math.hypot(x - c * r, z - s * r) > 0.02 * k ? '#b8301f' : '#e0604a'), 0.08));
const masa = () => piel(disco(0.12, 0.018), (x, y, z) => (Math.hypot(x, z) > 0.1 ? '#b97a3a' : y > 0.015 ? '#c4452a' : '#d9a862'), 0.12);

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
  'cocina:pan': hogaza,
  'cocina:pan-campo': () => unir(...[0, 1, 2].map((i) => piel(en(esfera(0.05, 16), [-0.065 + i * 0.065, 0.034, (i % 2) * 0.012], [0.85, 0.72, 1.5], [0, 0.15, 0]), (x, y, z) => (y > 0.058 && Math.abs(z) < 0.045 ? '#f6e8c4' : y < 0.012 ? '#9a6430' : manchas(x, z, 50) > 0.4 ? '#c48a44' : '#d9ab68'), 0.12))),
  'cocina:medialunas': () => unir(...[[-0.05, -0.045, 0.3], [0.05, -0.01, 2.4], [-0.03, 0.06, -0.6]].map(([x, z, g]) => piel(miembro([0, 1, 2, 3, 4, 5, 6].map((k) => { const a = (k / 6) * 3.5; return [Math.cos(a) * 0.045, 0.02, Math.sin(a) * 0.045, 0.006 + Math.sin((k / 6) * Math.PI) * 0.017] as [number, number, number, number]; }), 9, 22), (q, y, w) => (y > 0.03 && Math.sin(Math.atan2(w, q) * 11) > 0.3 ? '#a8621e' : y < 0.008 ? '#8a5220' : '#d9943a'), 0.12).rotateY(g!).translate(x!, 0, z!))),
  'cocina:empanadas': () => unir(...[[-0.045, -0.05, 0.2], [0.05, 0, 2.2], [-0.04, 0.055, -0.4]].map(([x, z, g]) => unir(
    piel(new THREE.SphereGeometry(0.056, 18, 10, 0, Math.PI, 0, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.62, 1.05), (a, y, b) => (manchas(a, b, 80) > 0.45 ? '#a8642a' : y > 0.026 ? '#cf9040' : '#e2b468'), 0.12),
    ...vuelta(16, (c, s, _a, i) => (s < -0.05 ? [] : [piel(en(esfera(0.0085, 6), [c * 0.058, 0.006 + (i % 2) * 0.002, -s * 0.06]), '#e6bb72', 0.08)])).flat(),
  ).rotateY(g!).translate(x!, 0, z!))),
  'cocina:noquis': () => unir(piel(disco(0.1, 0.01), '#b8442a', 0.12), ...vuelta(17, (c, s, a, i) => { const q = 0.25 + (i % 4) * 0.25; return piel(en(esfera(0.018, 9), [c * 0.085 * q, 0.02 + (i % 4 ? 0 : 0.012), s * 0.085 * q], [1.35, 0.85, 0.95], [0, a * 3, 0]), (x) => (Math.sin(x * 420) > 0.55 ? '#d9bb78' : '#f1dfae'), 0.08); }), ...hojitas(5, 0.05, 0.04)),
  'cocina:pastafrola': () => unir(
    piel(disco(0.115, 0.028), (x, y, z) => (Math.hypot(x, z) > 0.098 || y < 0.02 ? '#cf9448' : '#54468f'), 0.1),
    ...[0, 1].flatMap((g) => [-0.06, -0.02, 0.02, 0.06].map((x) => piel(en(new THREE.BoxGeometry(0.013, 0.007, 2 * Math.sqrt(0.103 ** 2 - x * x), 1, 1, 6), [x, 0.031 + g * 0.003, 0]), '#dfab5e', 0.1).rotateY(0.4 + (g * Math.PI) / 2))),
  ),
  'cocina:papa-asada': () => unir(papaAsada(-0.035, -0.045, 0.4), papaAsada(0.045, 0.03, 2), papaAsada(-0.05, 0.055, -0.5)),
  'cocina:fideos': () => unir(...fideos(), piel(en(disco(0.035, 0.012), [0, 0.036, 0]), '#b8442a', 0.12), ...hojitas(5, 0.03, 0.052)),
  'cocina:tortilla-papas': () => unir(
    piel(new THREE.CylinderGeometry(0.1, 0.102, 0.05, 28, 3, false, 0, Math.PI * 1.7).translate(0, 0.025, 0), (x, y, z) => (y > 0.046 ? (manchas(x, z) > 0.2 ? '#b0702a' : '#e2b04a') : manchas(x + y, z, 80) > 0.3 ? '#f3e2ac' : '#e6bf5e'), 0.1),
    ...papas(5, 0.06, 0.045, 0.6),
  ),
  'cocina:guiso-verduras': () => unir(caldo('#c06a2a'), ...papas(7, 0.08, 0.024, 0.85), ...rodajas(6, 0.075, 0.026), ...hojitas(7, 0.08, 0.036)),
  'cocina:pescado-papas': () => unir(pez(-0.035, 0.12), ...papas(8, 0.06, 0.013).map((g) => g.translate(0, 0, 0.055)), ...hojitas(4, 0.05, 0.034).map((g) => g.translate(0, 0, 0.05))),
  'cocina:torta': () => unir(
    ...[0, 1].map((i) => piel(new THREE.CylinderGeometry(0.095, 0.097, 0.034, 28, 2, false, 0, Math.PI * 1.72).translate(0, 0.017 + i * 0.045, 0), (x, _y, z) => (manchas(x, z, 90) > 0.4 ? '#d09a4c' : '#e6c078'), 0.08)),
    piel(new THREE.CylinderGeometry(0.092, 0.092, 0.012, 28, 1, false, 0, Math.PI * 1.72).translate(0, 0.0395, 0), '#5a4c94', 0.05),
    piel(new THREE.CylinderGeometry(0.098, 0.096, 0.012, 28, 1, false, 0, Math.PI * 1.72).translate(0, 0.084, 0), '#f6efe4', 0.04), ...arandanos(9, 0.072, 0.098),
  ),
};
Object.assign(COMIDAS, {
  'cocina:tomate-asado': () => unir(...[[-0.045, -0.03], [0.045, -0.02], [0, 0.05]].map(([x, z]) => piel(en(esfera(0.042, 14), [x!, 0.028, z!], [1, 0.75, 1]), (a, y, b) => (manchas(a, b, 90) > 0.5 ? '#7a2a1a' : y > 0.05 ? '#d9573c' : '#c23a26'), 0.1)), ...hojitas(5, 0.06, 0.06)),
  'cocina:calabaza-asada': () => unir(...[-0.055, 0, 0.055].map((z, i) => piel(miembro([[-0.075, 0.03, z, 0.008], [-0.04, 0.016, z, 0.022], [0.04, 0.016, z, 0.022], [0.075, 0.03, z, 0.008]], 10, 14), (x, y) => (y < 0.008 ? '#a85a1c' : Math.abs(((x * 30 + i + 40) % 1) - 0.5) < 0.12 ? '#8a4a18' : '#e58f35'), 0.1))),
  'cocina:choclo-asado': () => unir(...[-0.035, 0.035].map((z) => piel(miembro([[-0.09, 0.028, z, 0.012], [-0.05, 0.028, z, 0.027], [0.04, 0.028, z, 0.026], [0.09, 0.028, z, 0.01]], 12, 20), (x, y) => (Math.sin(x * 260) * Math.sin(y * 260 + z * 260) > 0.75 ? '#8a5520' : '#eec246'), 0.14))),
  'cocina:leche-tibia': () => caldo('#f6efdd'),
  'cocina:provoleta': () => unir(piel(disco(0.095, 0.022), (x, y, z) => (Math.hypot(x, z) > 0.082 ? '#b9782c' : manchas(x, z) > 0.35 && y > 0.018 ? '#c98a34' : '#f0c862'), 0.1), ...hojitas(8, 0.06, 0.026)),
  'cocina:sopa-calabaza': () => unir(caldo('#e2923a'), piel(paño(2, 20, (u, v) => { const g = v * 9, q = 0.012 + v * 0.05; return [Math.cos(g) * (q + u * 0.007), 0.026, Math.sin(g) * (q + u * 0.007)]; }), '#fbf2df', 0.03), ...hojitas(4, 0.05, 0.029)),
  'cocina:humita': () => unir(caldo('#e8c65c', 100), ...vuelta(12, (c, s, _a, i) => piel(en(esfera(0.009, 6), [c * 0.085 * (0.3 + (i % 3) * 0.33), 0.026, s * 0.085 * (0.3 + (i % 3) * 0.33)]), '#f4d765', 0.06)), ...hojitas(5, 0.08, 0.029)),
  'cocina:pan-tomate': () => unir(tostada(), ...tomates(4, 0.04, 0.032), ...hojitas(6, 0.05, 0.041)),
  'cocina:pizza': () => unir(masa(), ...vuelta(9, (c, s, a, i) => piel(en(disco(0.026, 0.006, 12), [c * 0.07 * (i % 3 ? 1 : 0.3), 0.017, s * 0.07 * (i % 3 ? 1 : 0.3)], [1.2, 1, 0.9], [0, a, 0]), '#f3dc9a', 0.08)), ...tomates(4, 0.055, 0.024, 0.8), ...hojitas(6, 0.08, 0.034)),
} satisfies Record<string, () => G>);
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
