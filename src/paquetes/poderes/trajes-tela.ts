import * as THREE from 'three';
import { en, esfera, miembro, par, piel } from '../../render/animales';
import { aleta, curvo, placa, ribete, simetrica, trabados, type Punto } from '../../render/placas';
import { como } from '../../render/materias';
import { pieza, unir, vuelta } from '../../render/piezas';
import type { Persona, Postura, Ropa } from '../habitantes/persona';
import { MEDIO, type Talle } from '../habitantes/talle';
import { bordeDe, brazoDe, capa, casco, cinto, cogote, cuerpo, hombrera, lente, LISA, mangaDe, MASCARA, MUSLO, PECHO, piernas, RB, RC, RP, RT, TORSO_LISO } from './trajes-cuerpo';

type G = THREE.BufferGeometry;
export interface Figura { talle: Talle; postura: Postura; armar(): Ropa }
const { PI, abs, sin, cos, max, min, exp } = Math;
export type { Persona };
/** Un punto dado por su ángulo en vez de su distancia. */
const g = (radio: number) => (a: number, y: number): Punto => [a * radio, y];
const T = g(RT), C = g(RC), B = g(RB), P = g(RP), FUERA = PI / 2;

/* ---- Quien hila ---- */
export const HILO = '#74e0cc';
const LUZ = como('fuego', '#7ff5dd'), TINTA = como('seda', '#2a1a4a'), CEREZA = como('seda', '#e23a7e'), NOCHE = como('seda', '#170f2b'), HUESO = como('loza', '#f6ead2');
const vuela = (lado: number, largo: number, cae: number, clave: string): G => capa(4, 26, (u, v) => {
  // Una cinta que sale de la nuca: `v` va a lo largo y `u`, a lo ancho.
  const t = v, ancho = 0.05 + 0.035 * sin(min(1, t * 1.4) * PI * 0.6), onda = sin(t * 7 + lado) * 0.05 * t;
  return [0.02 * lado + t * largo * lado + onda * 0.3, 1.41 - t * cae + onda + (0.5 - u) * ancho * 2 * (1 - 0.35 * t), -0.11 - t * 0.2 - sin(t * 4 + lado) * 0.045 - (u - 0.5) * 0.03];
}, (x, _y, z) => (Math.hypot(x, z) > Math.hypot(0.02 + largo * 0.93, 0.29) ? LUZ : CEREZA), CEREZA, `hilo-${clave}`);
/** Capucha en punta, ojos afilados que brillan, un carretel de luz en el pecho y dos cintas al viento. */
const hilandera: Figura = {
  talle: { ...MEDIO, piernas: 1.12, tronco: 1, hombros: 1.1, pecho: 1.02, cintura: 0.76, cadera: 0.92, miembros: 0.98, manos: 1.12, cabeza: 1.14 },
  postura: { libre: [0.2, 0.72, -0.1, -1.5], otro: [-0.75, 0.42, -1.45, 0.15], abre: 0.16, gira: -0.14, cabeza: [0.05, 0.16], adelanta: 0.1 },
  armar() {
    const b = brazoDe(0.98), escote = (a: number) => 1.17 + abs(a) * 0.16;
    const abre = (a: number) => (a < 0.95 ? 0.196 - 0.05 * (a / 0.95) ** 2 : 0.146 - 0.19 * min(1, (a - 0.95) / 0.4)), capucha = (a: number, y: number) => 0.024 + 0.02 * exp(-((a / 0.55) ** 2)) * max(0, min(1, (y - 0.17) / 0.04)) + 0.09 * exp(-(((PI - abs(a)) / 0.5) ** 2)) * exp(-(((y - 0.205) / 0.03) ** 2)) + 0.02 * max(0, abs(a) - 2) * max(0, min(1, (y - 0.1) / 0.1));
    // El carretel: dos tapas y el hilo cruzado en el medio.
    const y = 1.235, tapa = (k: number): Punto[] => curvo([[-0.05, y + k * 0.05], [0.05, y + k * 0.05], [0.056, y + k * 0.062], [0.048, y + k * 0.074], [-0.048, y + k * 0.074], [-0.056, y + k * 0.062]], 2);
    return {
      tela: 'seda', manga: TINTA, puno: CEREZA, guante: CEREZA, sinCara: true,
      cabeza: [
        cogote(NOCHE), casco(MASCARA, () => -0.012, 0.012, NOCHE, 'hilo-m'),
        ...par(lente(MASCARA, curvo([[0.012, 0.108], [0.03, 0.1], [0.052, 0.113], [0.068, 0.144], [0.045, 0.137], [0.02, 0.124]], 3), LUZ, CEREZA, 0.013, 0.005)),
        // La costura que baja por la frente y cierra la boca.
        ribete(MASCARA, [[0, 0.09], [0, -0.004]], 0.0018, LUZ, 0.0125), ...[0.052, 0.036, 0.02].map((h) => ribete(MASCARA, [[-0.012, h - 0.004], [0.012, h + 0.004]], 0.0018, LUZ, 0.013)),
        casco(LISA, abre, capucha, (x, h, z) => (z > 0.02 && abs(x) < 0.013 && h > 0.2 ? CEREZA : TINTA), 'hilo-c', 34), bordeDe(LISA, abre, 0.0048, CEREZA, 0.03),
      ],
      ropa: [
        cuerpo((x, h, z) => { const a = Math.atan2(x, z), c = abs(a); return h > 1.37 ? NOCHE : h > escote(min(c, 1.5)) ? CEREZA : c > 1.02 - (1.2 - h) * 0.9 && c < 1.95 ? CEREZA : TINTA; }, 'hilo-t'),
        ...par(ribete(PECHO, Array.from({ length: 12 }, (_, i): Punto => T((i / 11) * 1.32, escote((i / 11) * 1.32)) as Punto), 0.0032, LUZ, 0.001)),
        ...par(ribete(PECHO, Array.from({ length: 12 }, (_, i): Punto => T(1.02 - (1.2 - (0.96 + i * 0.0218)) * 0.9, 0.96 + i * 0.0218)), 0.0026, LUZ, 0.001)),
        ...[1, -1].map((k) => placa(PECHO, tapa(k), { tono: HUESO, alto: 0.014, bisel: 0.004, base: 0.002, paso: 0.016 })),
        placa(PECHO, curvo([[-0.036, y - 0.048], [0.036, y - 0.048], [0.041, y], [0.036, y + 0.048], [-0.036, y + 0.048], [-0.041, y]], 2), { tono: LUZ, filo: LUZ, alto: 0.018, bisel: 0.007, base: 0.002, paso: 0.016 }), ...[-0.03, -0.01, 0.01, 0.03].map((h) => ribete(PECHO, [[-0.036, y + h - 0.006], [0.036, y + h + 0.006]], 0.0018, TINTA, 0.0205)),
        // La aguja lo atraviesa en diagonal, y su hebra baja hasta el cinto.
        piel(miembro([[-0.098, 1.092, 0.15, 0.0012], [-0.05, 1.158, 0.156, 0.0052], [0.045, 1.285, 0.156, 0.0066], [0.078, 1.33, 0.146, 0.0066]], 10, 20), HUESO, 0), piel(en(new THREE.TorusGeometry(0.0105, 0.0042, 8, 20), [0.087, 1.342, 0.143], [0.8, 1.6, 1], [0, 0, -0.64]), HUESO, 0), ribete(PECHO, [[0.034, y - 0.03], [0.058, y - 0.075], [0.03, y - 0.13], [-0.012, y - 0.17], [0.004, y - 0.225], [0, 0.985]], 0.0034, LUZ, 0.004),
        cinto(0.955, 0.034, CEREZA, HUESO, 0.01), placa(PECHO, [[0, 0.99], [0.024, 0.955], [0, 0.905], [-0.024, 0.955]], { tono: LUZ, filo: HUESO, alto: 0.018, bisel: 0.006, base: 0.006 }),
        // La chalina y sus dos cintas.
        piel(en(new THREE.TorusGeometry(0.078, 0.03, 12, 32), [0, 1.402, 0], [1.16, 1.05, 0.95], [PI / 2 + 0.16, 0, 0]), CEREZA, 0.02), piel(en(new THREE.TorusGeometry(0.07, 0.024, 12, 32), [0, 1.436, -0.004], [1.12, 1, 0.9], [PI / 2 - 0.05, 0.06, 0]), CEREZA, 0.02), piel(en(esfera(0.034, 14), [0.02, 1.415, -0.1]), CEREZA, 0),
        vuela(1, 0.52, 0.16, 'v1'), vuela(1, 0.4, 0.42, 'v2'),
      ],
      brazos: (([a, d]): [G, G] => [
        unir(a, hombrera(b, { tam: 0.98, fuera: 0.008, tono: CEREZA, filo: LUZ, baja: -0.055, abre: 1.05 })),
        unir(d, ribete(b.abajo, Array.from({ length: 40 }, (_, i): Punto => B(FUERA + i * 0.42, -0.02 - i * 0.0042)), 0.0026, LUZ, 0.002),
          placa(b.abajo, [B(FUERA - 0.55, -0.215), B(FUERA + 0.55, -0.215), B(FUERA + 0.7, -0.12), B(FUERA, -0.02), B(FUERA - 0.7, -0.12)], { tono: HUESO, alto: 0.012, bisel: 0.005, base: 0.003 }),
          // Un carretel cargado en cada antebrazo.
          pieza(new THREE.CylinderGeometry(0.017, 0.017, 0.06, 16), LUZ, [0.064, -0.14, 0.004]), ...[-0.108, -0.172].map((h) => pieza(new THREE.CylinderGeometry(0.025, 0.025, 0.008, 18), CEREZA, [0.064, h, 0.004]))),
      ])(mangaDe(b, (x, h) => (h > -0.03 - abs(x) * 0.2 ? CEREZA : TINTA), (_x, h) => (h < -0.13 ? CEREZA : TINTA), 'hilo')),
      piernas: piernas((x, _h, z) => (abs(Math.atan2(x - 0.09, z) - FUERA) < 0.42 ? CEREZA : TINTA), 'hilo', { tono: CEREZA, suela: NOCHE, punta: TINTA, alta: 0.47 },
        ...[0.13, 0.19, 0.25, 0.31, 0.37].flatMap((h) => [1, -1].map((k) => ribete(MUSLO, [P(-0.42 * k, h), P(0.42 * k, h + 0.05)], 0.0028, LUZ, 0.0085))),
        placa(MUSLO, [P(-1.1, 0.46), P(0, 0.44), P(1.1, 0.46), P(0.75, 0.52), P(0, 0.6), P(-0.75, 0.52)], { tono: TINTA, filo: LUZ, alto: 0.012, bisel: 0.004, base: 0.004 })),
    };
  },
};

/* ---- Coloso ---- */
const LAVA = como('fuego', '#ff5f14'), LAVA_CLARA = como('fuego', '#ffc65a'), ROCA = como('mate', '#6a6f7b'), ROCA_CLARA = como('mate', '#868c98'), ROCA_OSCURA = como('mate', '#4d525e'), BASALTO = como('mate', '#2f333c');
const roca = (i: number): string => [ROCA, ROCA_CLARA, ROCA, ROCA_OSCURA][(i * 7 + (i >> 2)) % 4]!;
/** Un manojo de cristales encendidos. */
const cristales = (x: number, y: number, z: number, tam: number, l: readonly (readonly [number, number, number])[]): G[] => l.flatMap(([gx, gz, k]) => {
  const h = 0.13 * tam * k, r = 0.024 * tam * (0.7 + k * 0.3);
  return [piel(en(new THREE.CylinderGeometry(r * 0.75, r, h, 6).translate(0, h / 2, 0), [x, y, z], [1, 1, 1], [gx, 0, gz]).toNonIndexed(), (_x, q) => (q > y + h * 0.45 ? LAVA_CLARA : LAVA), 0), piel(en(new THREE.ConeGeometry(r * 0.75, h * 0.45, 6).translate(0, h * 1.225, 0), [x, y, z], [1, 1, 1], [gx, 0, gz]).toNonIndexed(), LAVA_CLARA, 0)];
});
/** Roca partida sobre fuego: cada grieta es luz de adentro. */
const coloso: Figura = {
  talle: { ...MEDIO, piernas: 0.98, tronco: 1.05, hombros: 1.5, pecho: 1.36, cintura: 1.06, cadera: 1.1, miembros: 1.6, manos: 1.95, cabeza: 1.12, encorva: 0.35 },
  postura: { libre: [-0.12, 0.42, -0.62, -0.12], otro: [-0.12, 0.42, -0.62, -0.12], abre: 0.2, inclina: 0.05, cabeza: [0.06, 0] },
  armar() {
    const b = brazoDe(1.55, 1.12), V = 2 * PI, losas = (piso: typeof PECHO, alturas: number[], n: number, ancho: number, alto: number, hueco: number, cual: (s: number, y: number) => boolean = () => true) => trabados(alturas, n, ancho, hueco, 0.95).filter((l) => cual(l.reduce((t, q) => t + q[0], 0) / l.length, l.reduce((t, q) => t + q[1], 0) / l.length)).map((l, i) => placa(piso, l, { tono: roca(i), filo: ROCA_CLARA, alto: alto * (0.8 + ((i * 5) % 4) * 0.14), bisel: alto * 0.42, paso: 0.034, variacion: 0.08 }));
    const costado = (s: number) => { const a = abs(((s / RT + PI * 3) % V) - PI); return a; };
    return {
      tela: 'mate', manga: ROCA_OSCURA, puno: ROCA, guante: ROCA, sinCara: true,
      cabeza: [
        cogote(LAVA, 0.06), casco(MASCARA, () => -0.012, 0.012, ROCA_OSCURA, 'coloso-m'),
        // El cráneo, la frente, los pómulos y una mandíbula que parece un yunque.
        ...trabados([0.158, 0.2, 0.243], 7, V * RC, 0.006).map((l, i) => placa(LISA, l, { tono: roca(i), alto: 0.022, bisel: 0.008, paso: 0.02, base: 0.004, variacion: 0.08 })), piel(en(new THREE.IcosahedronGeometry(0.045, 1), [0, 0.262, -0.012], [1.2, 0.5, 1.3]), ROCA, 0.08),
        ...trabados([-0.01, 0.05, 0.104, 0.155], 6, V * RC, 0.006).filter((l) => abs(l.reduce((t, q) => t + q[0], 0) / 6 / RC) > 1.25).map((l, i) => placa(LISA, l, { tono: roca(i + 2), alto: 0.02, bisel: 0.007, paso: 0.02, base: 0.004, variacion: 0.08 })),
        placa(LISA, simetrica([C(0, 0.143), C(0.35, 0.138), C(0.8, 0.15), C(1.05, 0.165), C(0.6, 0.178), C(0, 0.166)]), { tono: ROCA_CLARA, alto: 0.036, bisel: 0.012, base: 0.004, paso: 0.018, variacion: 0.08 }),
        ...par(placa(LISA, [C(0.2, 0.092), C(0.75, 0.098), C(1.2, 0.128), C(1.2, 0.06), C(0.62, 0.048)], { tono: ROCA, alto: 0.022, bisel: 0.008, base: 0.004, paso: 0.018, variacion: 0.08 })),
        placa(LISA, [C(-0.12, 0.13), C(0.12, 0.13), C(0.2, 0.074), C(-0.2, 0.074)], { tono: ROCA, alto: 0.03, bisel: 0.008, base: 0.004, paso: 0.016 }),
        placa(LISA, simetrica([C(0, 0.048), C(0.75, 0.04), C(1.3, 0.06), C(1.15, 0), C(0.55, -0.028), C(0, -0.03)]), { tono: ROCA_OSCURA, alto: 0.034, bisel: 0.012, base: 0.004, paso: 0.018, variacion: 0.08 }),
        ...par(placa(LISA, [C(0.2, 0.108), C(0.72, 0.114), C(0.7, 0.13), C(0.22, 0.124)], { tono: LAVA_CLARA, filo: LAVA_CLARA, alto: 0.006, bisel: 0.002, base: 0.008, paso: 0.012 })),
        ...cristales(0, 0.245, -0.045, 0.8, [[-0.5, 0, 1.1], [-0.55, 0.42, 0.8], [-0.55, -0.42, 0.85], [-1.05, 0.15, 0.7]]),
      ],
      ropa: [
        cuerpo(LAVA, 'coloso-t'),
        // Dos pectorales enteros, y alrededor el resto de la roca.
        ...par(placa(PECHO, [T(0.07, 1.17), T(0.5, 1.158), T(1.0, 1.19), T(1.18, 1.27), T(0.95, 1.33), T(0.28, 1.332), T(0.36, 1.27), T(0.14, 1.205)], { tono: ROCA_CLARA, alto: 0.03, bisel: 0.013, variacion: 0.08 })),
        ...losas(PECHO, [0.955, 1.055, 1.152], 7, V * RT, 0.024, 0.008), ...losas(PECHO, [0.825, 0.948], 6, V * RT, 0.026, 0.008),
        ...losas(PECHO, [1.158, 1.24, 1.33], 7, V * RT, 0.026, 0.008, (s) => costado(s) > 1.42), ...losas(TORSO_LISO, [1.335, 1.4], 6, V * RT, 0.03, 0.007),
        placa(PECHO, simetrica([[0, 1.33], [0.03, 1.33], [0.022, 1.29], [0, 1.28]]), { tono: ROCA_OSCURA, alto: 0.026, bisel: 0.009 }), placa(PECHO, simetrica([[0, 1.22], [0.016, 1.215], [0.012, 1.17], [0, 1.16]]), { tono: ROCA_OSCURA, alto: 0.024, bisel: 0.007 }),
        // El corazón.
        placa(PECHO, vuelta(6, (c, s): Punto => [c * 0.044, 1.265 + s * 0.05]), { tono: BASALTO, alto: 0.03, bisel: 0.012, base: 0.004 }), pieza(new THREE.OctahedronGeometry(0.036, 1), LAVA_CLARA, [0, 1.265, 0.148], [1, 1.15, 0.7]),
        ...par(unir(piel(en(new THREE.IcosahedronGeometry(0.075, 1), [0.115, 1.365, -0.02], [1.25, 0.72, 1.05], [0, 0, -0.35]), ROCA, 0.1), ...cristales(0.12, 1.39, -0.045, 1, [[-0.35, -0.5, 1], [-0.65, -0.15, 1.25], [-0.75, -0.75, 0.75]]))),
      ],
      brazos: (([a, d]): [G, G] => [
        unir(a, piel(en(new THREE.IcosahedronGeometry(0.108, 2), [0.02, 0.012, 0], [1.02, 0.86, 1.05]), (x, y, z) => (sin(x * 40 + z * 23) + sin(y * 37 - z * 31) > 1.1 ? ROCA_CLARA : ROCA), 0.08), ...losas(b.arriba, [-0.25, -0.155, -0.05], 4, V * RB, 0.02, 0.007)),
        unir(d, ...losas(b.abajo, [-0.245, -0.13, 0.0], 4, V * RB, 0.03, 0.007)),
      ])(mangaDe(b, LAVA, LAVA, 'coloso')),
      piernas: piernas(LAVA, 'coloso', { tono: ROCA_OSCURA, suela: BASALTO, alta: 0.13, gorda: 0.012, grande: 1.2 },
        ...losas(MUSLO, [0.55, 0.69, 0.85], 5, V * RP, 0.022, 0.007), ...losas(MUSLO, [0.11, 0.26, 0.42], 4, V * RP, 0.032, 0.007), ...losas(MUSLO, [0.42, 0.555], 4, V * RP, 0.016, 0.007),
        placa(MUSLO, [P(-0.9, 0.45), P(0, 0.435), P(0.9, 0.45), P(0.95, 0.53), P(0, 0.575), P(-0.95, 0.53)], { tono: ROCA_CLARA, alto: 0.04, bisel: 0.014, variacion: 0.08 }), ...[-0.03, 0.005, 0.04].map((x) => piel(en(new THREE.IcosahedronGeometry(0.026, 1), [0.094 + x, 0.036, 0.165], [0.8, 0.9, 1.3]), ROCA, 0.08))),
    };
  },
};

/* ---- Centella ---- */
const AZUL = como('seda', '#173a9c'), MEDIANOCHE = como('seda', '#0f1b45'), ORO = como('metal', '#f6bd3c'), RAYO = como('fuego', '#d8f8ff'), DORADO = como('seda', '#d99a2b');
const ZIGZAG: Punto[] = [[0.125, 1.352], [0.01, 1.2], [0.062, 1.2], [-0.03, 1.075], [0.018, 1.078], [-0.078, 0.9], [-0.052, 1.03], [-0.1, 1.028], [-0.03, 1.15], [-0.082, 1.148], [0.05, 1.352]];
const capaza = (): G => capa(26, 44, (u, v) => {
  const a = (v - 0.5) * 2, ancho = 0.165 + 0.27 * u ** 0.8, onda = cos(a * 10.5 + u * 1.2) * 0.034 * u ** 0.7, viento = u ** 1.6 * 0.2;
  return [a * ancho + viento * 0.8, 1.392 - u * 1.2 + abs(a) * 0.01 - viento * 0.2 * a, -0.098 - sin(min(1, u * 2) * PI * 0.5) * 0.075 - u * 0.12 + abs(a) ** 3 * 0.085 * (1 - u * 0.4) + onda];
}, AZUL, DORADO, 'centella-capa');
/** Un rayo que le cruza el pecho, casco con aletas y una capa de verdad. Deja ver la boca. */
const centella: Figura = {
  talle: { ...MEDIO, piernas: 1.12, tronco: 1.03, hombros: 1.3, pecho: 1.17, cintura: 0.84, cadera: 0.94, miembros: 1.2, manos: 1.16, cabeza: 1.12 },
  postura: { libre: [0.2, 0.76, -0.1, -1.55], otro: [0.2, 0.76, -0.1, -1.55], abre: 0.17, cabeza: [-0.05, 0], inclina: -0.03 },
  armar() {
    const b = brazoDe(1.18), borde = (a: number) => (a < 0.28 ? 0.102 + 0.006 * cos(a * 9) : a < 1.05 ? 0.1 - (a - 0.28) * 0.02 : a < 1.45 ? 0.085 - ((a - 1.05) / 0.4) * 0.09 : -0.006);
    const ala: Punto[] = [[0.045, 0.118], [-0.02, 0.112], [-0.14, 0.168], [-0.1, 0.172], [-0.235, 0.252], [-0.11, 0.222], [-0.15, 0.272], [-0.02, 0.188]];
    return {
      tela: 'seda', manga: AZUL, puno: ORO, guante: ORO,
      cabeza: [
        casco(LISA, borde, 0.0165, (_x, y) => (y > 0.24 ? AZUL : MEDIANOCHE), 'centella-m', 32), bordeDe(LISA, borde, 0.003, ORO, 0.0165),
        ...par(lente(LISA, curvo([[0.014, 0.112], [0.03, 0.107], [0.05, 0.115], [0.062, 0.137], [0.04, 0.134], [0.018, 0.123]], 3), RAYO, ORO, 0.0165, 0.004)),
        // El rayo de la frente y las aletas, que salen hacia atrás.
        placa(LISA, [[0.018, 0.232], [-0.013, 0.186], [0.004, 0.186], [-0.01, 0.148], [0.021, 0.196], [0.005, 0.196], [0.03, 0.232]], { tono: ORO, alto: 0.008, bisel: 0.003, base: 0.0165, paso: 0.015 }),
        ...par(aleta(ala, 0.014, ORO).rotateY(-0.16).translate(0.096, 0, -0.004)),
      ],
      ropa: [
        cuerpo((x, y, z) => { const a = abs(Math.atan2(x, z)); return a > 0.98 + (y - 1.1) * 0.9 && a < 2.1 ? MEDIANOCHE : AZUL; }, 'centella-t'),
        ...par(ribete(PECHO, Array.from({ length: 14 }, (_, i): Punto => T(0.98 + (0.97 + i * 0.024 - 1.1) * 0.9, 0.97 + i * 0.024)), 0.0032, ORO, 0.001)),
        placa(PECHO, ZIGZAG.map(([s, y]): Punto => [s * 1.0, y]), { tono: ORO, alto: 0.014, bisel: 0.004, base: 0.001 }), placa(PECHO, [[0.108, 1.342], [0.0, 1.21], [0.047, 1.209], [-0.04, 1.085], [0.0, 1.087], [-0.062, 0.955], [-0.04, 1.04], [-0.083, 1.038], [-0.015, 1.14], [-0.063, 1.138], [0.056, 1.342]], { tono: RAYO, filo: RAYO, alto: 0.012, bisel: 0.003, base: 0.009 }),
        cinto(0.945, 0.04, ORO, ORO, 0.012), placa(PECHO, vuelta(6, (c, s): Punto => [c * 0.036, 0.945 + s * 0.032]), { tono: MEDIANOCHE, filo: ORO, alto: 0.022, bisel: 0.008, base: 0.004 }), placa(PECHO, [[0.01, 0.968], [-0.01, 0.943], [0, 0.943], [-0.006, 0.922], [0.012, 0.95], [0.002, 0.95]], { tono: RAYO, filo: RAYO, alto: 0.004, bisel: 0.001, base: 0.026, paso: 0.02 }),
        // El cuello alto y los broches de la capa.
        piel(en(new THREE.CylinderGeometry(0.082, 0.07, 0.06, 36, 1, true, 0.55, PI * 2 - 1.1), [0, 1.415, -0.006], [1.1, 1, 0.95]), ORO, 0), ...par(placa(TORSO_LISO, vuelta(8, (c, s): Punto => [0.098 + c * 0.03, 1.345 + s * 0.026]), { tono: ORO, alto: 0.026, bisel: 0.01 })), capaza(),
      ],
      brazos: (([a, d]): [G, G] => [
        unir(a, hombrera(b, { tam: 1.12, fuera: 0.014, tono: ORO, baja: -0.045, abre: 1.35 }), hombrera(b, { tam: 1.32, fuera: 0.012, tono: AZUL, filo: ORO, baja: 0.12, sube: 0.062, abre: 1.05 })),
        unir(d, placa(b.abajo, [B(-PI, -0.225), B(PI, -0.225), B(PI, -0.07), B(FUERA + 0.7, -0.06), B(FUERA, 0.0), B(FUERA - 0.7, -0.06), B(-PI, -0.07)], { tono: ORO, alto: 0.012, bisel: 0.005, base: 0.001 }),
          placa(b.abajo, [B(FUERA + 0.35, -0.04), B(FUERA - 0.32, -0.125), B(FUERA + 0.05, -0.125), B(FUERA - 0.22, -0.205), B(FUERA + 0.4, -0.11), B(FUERA + 0.05, -0.11)], { tono: RAYO, filo: RAYO, alto: 0.005, bisel: 0.0015, base: 0.013, paso: 0.02 })),
      ])(mangaDe(b, AZUL, MEDIANOCHE, 'centella')),
      piernas: piernas((x, _y, z) => (abs(Math.atan2(x - 0.09, z) - FUERA) < 0.5 ? MEDIANOCHE : AZUL), 'centella', { tono: ORO, suela: MEDIANOCHE, alta: 0.4 },
        placa(MUSLO, [P(-0.95, 0.385), P(0, 0.36), P(0.95, 0.385), P(0.7, 0.45), P(0, 0.555), P(-0.7, 0.45)], { tono: ORO, alto: 0.016, bisel: 0.006, base: 0.004 }),
        placa(MUSLO, [P(FUERA + 0.3, 0.37), P(FUERA - 0.35, 0.24), P(FUERA + 0.05, 0.24), P(FUERA - 0.2, 0.13), P(FUERA + 0.45, 0.265), P(FUERA + 0.05, 0.265)], { tono: RAYO, filo: RAYO, alto: 0.006, bisel: 0.0015, base: 0.008 })),
    };
  },
};
export const DE_TELA = { hilo: hilandera, coloso, centella };
