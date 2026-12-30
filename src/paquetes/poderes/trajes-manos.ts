import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { lomo, piel, type Tono } from '../../render/animales';
import { estampa } from '../../render/estampa';
import type { Tela } from '../../render/brazo';
import { como } from '../../render/materias';
import { malla, placa, ribete, tabla, trabados, type Piso, type Placa, type Punto } from '../../render/placas';
import { pieza, unir, vuelta } from '../../render/piezas';
import type { Rol } from './reglas';

/** El brazo del traje como se lo ve al jugar: va de la muñeca, en el origen, hacia +z, con el dorso para arriba. */
type G = THREE.BufferGeometry;
const { PI, sin, cos, abs } = Math, R = 0.05;
const LARGO: [number, number, number, number][] = [[0.02, 0, 0.034, 0.03], [0.06, 0, 0.044, 0.039], [0.14, 0, 0.052, 0.047], [0.26, 0, 0.062, 0.057], [0.45, 0, 0.07, 0.066], [0.8, 0, 0.078, 0.076], [1.2, 0, 0.088, 0.088]];
const corte = tabla(LARGO.map(([z, y, an, al]) => [z, y, an, al]));
/** `s` da la vuelta desde el dorso y la «altura» es la distancia a la muñeca. */
const BRAZO: Piso = (s, z, f) => { const a = s / R, [, , an, al] = corte(z); return [-sin(a) * (an + f), cos(a) * (al + f), z]; };
const S = (a: number, z: number): Punto => [a * R, z];
const chapa = (l: Punto[], mas: Placa): G => placa(BRAZO, l, { paso: 0.03, bisel: 0.004, ...mas });
const manga = (tono: Tono): G => piel(malla(BRAZO, [0.024, 1.2], [-PI * R, PI * R], 60, 28), tono, 0.03);
const aro = (z: number, grueso: number, tono: string, mas = 0): G => { const [, , an, al] = corte(z); return piel(new THREE.TorusGeometry(1, grueso / an, 8, 34).scale(an + mas, al + mas, an).translate(0, 0, z), tono, 0); };
/** La caña del guante, desde la muñeca hasta `z`, terminada en punta sobre el dorso. */
const guantelete = (z: number, punta: number, mas: Placa): G => chapa([S(-PI, 0.03), S(PI, 0.03), S(PI, z), S(0.8, z), S(0, z + punta), S(-0.8, z), S(-PI, z)], { alto: 0.009, ...mas });
const rayo = (z0: number, k: number): Punto[] => ([[0.35, 0], [-0.4, 0.085], [0.05, 0.085], [-0.3, 0.17], [0.45, 0.07], [0.05, 0.07]] as const).map(([a, z]) => S(a * k, z0 + z * k));

const HILO = como('fuego', '#7ff5dd'), TINTA = como('seda', '#2a1a4a'), CEREZA = como('seda', '#e23a7e'), HUESO = como('loza', '#f6ead2');
const LAVA = como('fuego', '#ff7a1c'), ROCA = [como('mate', '#6a6f7b'), como('mate', '#868c98'), como('mate', '#474c57')];
const AZUL = como('seda', '#173a9c'), MEDIANOCHE = como('seda', '#0f1b45'), ORO = como('metal', '#f6bd3c'), RAYO = como('fuego', '#d8f8ff');
const ESMALTE = como('metal', '#1fa396'), COBRE = como('metal', '#e08a4a'), HOLLIN = como('hierro', '#262b33'), VAPOR = como('fuego', '#a6fff6');
const VERDE = como('seda', '#1d8a58'), MARFIL = como('loza', '#f5ebd2'), SOL = como('metal', '#f5bf45'), LUZ = como('fuego', '#fff0b0');
const GRAFITO = como('hierro', '#2a2f3a'), CARBON = como('seda', '#171a24'), ROJO = como('metal', '#d8283f'), PLATA = como('metal', '#dfe5ef'), CAMPO = como('fuego', '#ff6f9a');

const BRAZOS: Readonly<Record<Rol, () => G>> = {
  hilo: () => unir(manga((_x, _y, z) => (z < 0.3 ? CEREZA : TINTA)), aro(0.034, 0.005, HILO), chapa([S(-0.5, 0.045), S(0.5, 0.045), S(0.75, 0.17), S(0, 0.29), S(-0.75, 0.17)], { tono: HUESO, filo: HILO, alto: 0.01 }),
    ribete(BRAZO, Array.from({ length: 70 }, (_, i): Punto => S(i * 0.42, 0.06 + i * 0.0075)), 0.0032, HILO, 0.002), pieza(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 16), HILO, [0, 0.074, 0.13], [1, 1, 1], [PI / 2, 0, 0]), ...[0.092, 0.168].map((z) => pieza(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 18), CEREZA, [0, 0.074, z], [1, 1, 1], [PI / 2, 0, 0]))),
  coloso: () => unir(manga(LAVA), ...trabados([0.035, 0.12, 0.215, 0.32, 0.44, 0.6, 0.8], 5, 2 * PI * R, 0.011).map((l, i) => chapa(l, { tono: ROCA[(i * 7 + (i >> 2)) % 3]!, alto: 0.022, bisel: 0.009, variacion: 0.08 }))),
  centella: () => unir(manga((_x, _y, z) => (z < 0.42 ? MEDIANOCHE : AZUL)), guantelete(0.22, 0.09, { tono: ORO }), chapa(rayo(0.06, 1), { tono: RAYO, filo: RAYO, alto: 0.005, bisel: 0.0015, base: 0.01 }), aro(0.42, 0.006, ORO)),
  armazon: () => unir(manga(HOLLIN), estampa(lomo([[0.03, 0, 0.04, 0.036], [0.034, 0, 0.058, 0.053], [0.06, 0, 0.068, 0.062], [0.28, 0, 0.078, 0.072], [0.32, 0, 0.07, 0.065], [0.325, 0, 0.056, 0.052]], 34, 40), (_x, _y, z) => (z < 0.062 || abs(z - 0.25) < 0.014 ? COBRE : ESMALTE), 0.02), ...vuelta(6, (c, s) => pieza(new THREE.CylinderGeometry(0.0075, 0.0075, 0.14, 10), VAPOR, [c * 0.073, s * 0.067, 0.155], [1, 1, 1], [PI / 2, 0, 0])), aro(0.5, 0.01, COBRE)),
  baluarte: () => unir(manga(VERDE), guantelete(0.23, 0.08, { tono: MARFIL, filo: SOL }), chapa(vuelta(16, (c, s, _a, i): Punto => { const r = i % 2 ? 0.016 : 0.031; return [c * r, 0.14 + s * r * 1.15]; }), { tono: SOL, alto: 0.006, bisel: 0.002, base: 0.01 }), chapa(vuelta(12, (c, s): Punto => [c * 0.012, 0.14 + s * 0.013]), { tono: LUZ, filo: SOL, alto: 0.007, bisel: 0.002, base: 0.013 }), aro(0.42, 0.005, SOL)),
  iman: () => unir(manga((_x, _y, z) => (z < 0.36 ? GRAFITO : CARBON)), ...[0.05, 0.14, 0.23].map((z, i) => aro(z, 0.0095, i === 1 ? ROJO : PLATA, 0.012)), ...[0.095, 0.185].map((z) => aro(z, 0.0035, CAMPO, 0.007)), aro(0.36, 0.005, PLATA)),
};
/** El guantelete monta sobre la muñeca: más abajo queda fuera de la pantalla. */
const SUBE = 0.075;
const de = (rol: Rol, guante: Color, manga: string): (() => Tela & { piel: Color }) => () => ({ manga, puno: manga, costura: manga, hecha: () => BRAZOS[rol]().scale(1.06, 1.06, 1).translate(0, 0, -SUBE), piel: guante });
export const TELAS: Readonly<Record<Rol, () => Tela & { piel: Color }>> = {
  hilo: de('hilo', '#c23a72', CEREZA), coloso: de('coloso', '#777d89', ROCA[0]!), centella: de('centella', '#d9a640', ORO), armazon: de('armazon', '#1d7d76', ESMALTE), baluarte: de('baluarte', '#8a5636', VERDE), iman: de('iman', '#4a5161', GRAFITO),
};
