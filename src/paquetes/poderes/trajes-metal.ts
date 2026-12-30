import * as THREE from 'three';
import { en, miembro, par, piel } from '../../render/animales';
import { aleta, curvo, placa, ribete, simetrica, type Punto } from '../../render/placas';
import { estampa } from '../../render/estampa';
import { como } from '../../render/materias';
import { pieza, torno, unir, vuelta } from '../../render/piezas';
import { cuelga, MEDIO } from '../habitantes/talle';
import { escudo } from './objetos';
import { bordeDe, brazoDe, capa, casco, cinto, cogote, CORAZA, cuerpo, hombrera, lente, LISA, mangaDe, MASCARA, MUSLO, PECHO, piernas, RB, RC, RP, RT, TORSO_LISO } from './trajes-cuerpo';
import type { Figura } from './trajes-tela';

type G = THREE.BufferGeometry;
const { PI, abs, sin, cos, max, min, exp } = Math, FUERA = PI / 2;
const T = (a: number, y: number): Punto => [a * RT, y], C = (a: number, y: number): Punto => [a * RC, y], B = (a: number, y: number): Punto => [a * RB, y], P = (a: number, y: number): Punto => [a * RP, y];

/* ---- Armazón ---- */
const ESMALTE = como('metal', '#1fa396'), ESMALTE_OSCURO = como('metal', '#136b66'), COBRE = como('metal', '#e08a4a'), HOLLIN = como('hierro', '#3b424e'), VAPOR = como('fuego', '#a6fff6'), LLAMA = como('fuego', '#4fd2ff');
/** Una armadura de verdad: visor corrido, turbina en el pecho, puños enormes y dos propulsores prendidos. */
const armazon: Figura = {
  talle: { ...MEDIO, piernas: 1.05, tronco: 1.04, hombros: 1.4, pecho: 1.24, cintura: 0.98, cadera: 1.04, miembros: 1.3, manos: 1.6, cabeza: 1.1 },
  postura: { libre: [0.05, 0.36, -0.5, -0.05], otro: [0.05, 0.36, -0.5, -0.05], abre: 0.18, cabeza: [0.04, 0.12] },
  armar() {
    const b = brazoDe(1.24, 1.14), chapa = (l: Punto[], tono: string, alto = 0.022, base = 0.002) => placa(CORAZA, l, { tono, alto, bisel: 0.007, base });
    const visor = (k: number): Punto[] => simetrica([C(0, 0.136 + k), C(0.6, 0.137 + k), C(1.18 + k * 14, 0.146 + k), C(1.3 + k * 14, 0.13), C(1.05 + k * 10, 0.104 - k), C(0.45, 0.1 - k), C(0, 0.094 - k)]);
    const propulsor = unir(
      estampa(torno([[0, 0.2], [0.03, 0.195], [0.052, 0.16], [0.056, 0.06], [0.05, -0.04], [0.036, -0.075], [0.042, -0.1], [0.055, -0.13], [0.046, -0.13], [0.03, -0.09], [0, -0.09]], 28).translate(0.088, 1.2, -0.2), (_x, y) => (abs(y - 1.27) < 0.012 || y < 1.13 ? COBRE : ESMALTE_OSCURO), 0.02),
      piel(torno([[0, -0.4], [0.014, -0.3], [0.032, -0.18], [0.034, -0.12], [0, -0.1]], 18).translate(0.088, 1.2, -0.2), (_x, y) => (y < 0.99 ? LLAMA : VAPOR), 0), piel(miembro([[0.05, 1.3, -0.1, 0.014], [0.07, 1.33, -0.16, 0.014], [0.088, 1.33, -0.2, 0.012]], 8, 10), COBRE, 0),
    );
    return {
      tela: 'metal', manga: HOLLIN, puno: COBRE, guante: ESMALTE_OSCURO, sinCara: true,
      cabeza: [
        cogote(HOLLIN, 0.055), casco(LISA, () => -0.014, (a, y) => 0.026 + 0.01 * exp(-((a / 0.5) ** 2)) * max(0, min(1, (0.08 - y) / 0.05)), (x, y, z) => (z > 0.02 && y < 0.088 - abs(x) * 0.25 ? HOLLIN : ESMALTE), 'armazon-m', 34),
        placa(LISA, visor(0.008), { tono: COBRE, alto: 0.012, bisel: 0.004, base: 0.026, paso: 0.014 }), placa(LISA, visor(0), { tono: VAPOR, filo: VAPOR, alto: 0.008, bisel: 0.002, base: 0.031, paso: 0.014 }),
        // La rejilla de la boca y el mentón.
        ...[-2, -1, 0, 1, 2].map((k) => placa(LISA, [C(k * 0.17 - 0.05, 0.078), C(k * 0.17 + 0.05, 0.078), C(k * 0.15 + 0.04, 0.036 + abs(k) * 0.004), C(k * 0.15 - 0.04, 0.036 + abs(k) * 0.004)], { tono: COBRE, alto: 0.008, bisel: 0.002, base: 0.034, paso: 0.02 })),
        placa(LISA, simetrica([C(0, 0.026), C(0.5, 0.032), C(0.75, 0.064), C(0.95, 0.058), C(0.7, 0.0), C(0, -0.018)]), { tono: ESMALTE, alto: 0.014, bisel: 0.005, base: 0.028, paso: 0.016 }),
        aleta([[0.105, 0.165], [0.118, 0.215], [0.07, 0.285], [-0.03, 0.312], [-0.135, 0.262], [-0.125, 0.2], [-0.06, 0.255], [0.03, 0.262]], 0.02, COBRE),
        ...par(unir(pieza(new THREE.CylinderGeometry(0.034, 0.038, 0.022, 26), COBRE, [0.106, 0.112, -0.004], [1, 1, 1], [0, 0, FUERA]), pieza(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 20), VAPOR, [0.108, 0.112, -0.004], [1, 1, 1], [0, 0, FUERA]))),
      ],
      ropa: [
        cuerpo(HOLLIN, 'armazon-t', 0.002),
        // El peto en dos mitades, con la turbina en el medio.
        ...par(chapa([T(0.24, 1.335), T(0.78, 1.345), T(1.22, 1.29), T(1.3, 1.215), T(0.9, 1.16), T(0.36, 1.15), T(0.3, 1.2)], ESMALTE, 0.034)), ...par(chapa([T(0.42, 1.3), T(0.85, 1.306), T(0.98, 1.278), T(0.48, 1.272)], COBRE, 0.008, 0.034)),
        chapa(simetrica([[0, 1.352], [0.026, 1.345], [0.036, 1.25], [0.026, 1.12], [0, 1.1]]), COBRE, 0.036), ...[1.312, 1.276, 1.24, 1.204, 1.168].map((y, i) => placa(CORAZA, [[-0.02 + abs(i - 1.5) * 0.0025, y - 0.0105], [0.02 - abs(i - 1.5) * 0.0025, y - 0.0105], [0.02 - abs(i - 1.5) * 0.0025, y + 0.0105], [-0.02 + abs(i - 1.5) * 0.0025, y + 0.0105]], { tono: VAPOR, filo: VAPOR, alto: 0.006, bisel: 0.002, base: 0.036 })),
        // La panza, en fajas que se montan.
        ...[1.1, 1.05, 1.0].map((y, i) => chapa(simetrica([T(0, y - 0.03), T(0.75, y - 0.012), T(0.85 - i * 0.04, y + 0.024), T(0, y + 0.016)]), i % 2 ? COBRE : ESMALTE_OSCURO, 0.018 - i * 0.002)), ...par(chapa([T(1.0, 1.14), T(1.5, 1.17), T(1.45, 1.0), T(1.02, 0.99)], ESMALTE_OSCURO, 0.018)),
        cinto(0.94, 0.05, COBRE, COBRE, 0.02), placa(PECHO, vuelta(6, (c, s): Punto => [c * 0.034, 0.94 + s * 0.034]), { tono: VAPOR, filo: ESMALTE, alto: 0.03, bisel: 0.012, base: 0.004 }), ...par(chapa([T(0.38, 0.905), T(1.35, 0.92), T(1.3, 0.85), T(0.6, 0.832)], ESMALTE, 0.028)),
        // La espalda y los propulsores.
        chapa([T(PI - 1.2, 1.33), T(PI + 1.2, 1.33), T(PI + 0.9, 1.05), T(PI - 0.9, 1.05)], ESMALTE_OSCURO, 0.03), ...par(propulsor),
        piel(torno([[0.078, 1.375], [0.106, 1.378], [0.112, 1.4], [0.1, 1.43], [0.088, 1.432], [0.09, 1.4]], 36), COBRE, 0.02),
      ],
      brazos: (([a, d]): [G, G] => [
        unir(a, hombrera(b, { tam: 1.18, fuera: 0.022, tono: HOLLIN, filo: COBRE, baja: -0.075, abre: 1.25 }), hombrera(b, { tam: 1.4, fuera: 0.022, tono: ESMALTE, filo: COBRE, baja: -0.02, sube: 0.056, abre: 1.35 }), pieza(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 20), VAPOR, [0.145, -0.005, 0], [1, 1, 1], [0, 0, FUERA])),
        // Los puños: un tambor con sus aros y un pistón.
        unir(d, estampa(torno([[0.05, -0.236], [0.066, -0.232], [0.078, -0.2], [0.08, -0.1], [0.07, -0.06], [0.05, -0.05]], 32), (_x, y) => (y < -0.205 || abs(y + 0.09) < 0.011 ? COBRE : ESMALTE), 0.02), ...vuelta(4, (c, s) => pieza(new THREE.CylinderGeometry(0.008, 0.008, 0.085, 10), VAPOR, [c * 0.079, -0.15, s * 0.079])), pieza(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 14), COBRE, [0.052, -0.02, 0], [1, 1, 1], [0, 0, 0.12])),
      ])(mangaDe(b, HOLLIN, HOLLIN, 'armazon')),
      piernas: piernas(HOLLIN, 'armazon', { tono: ESMALTE_OSCURO, suela: VAPOR, punta: COBRE, alta: 0.14, gorda: 0.02, grande: 1.24 },
        placa(MUSLO, [P(-1.35, 0.6), P(0, 0.58), P(1.35, 0.6), P(1.6, 0.8), P(0.9, 0.83), P(-0.9, 0.8)], { tono: ESMALTE, alto: 0.022, bisel: 0.007 }), placa(MUSLO, [P(-1.0, 0.46), P(0, 0.44), P(1.0, 0.46), P(1.0, 0.53), P(0, 0.57), P(-1.0, 0.53)], { tono: COBRE, alto: 0.034, bisel: 0.011 }),
        estampa(torno([[0.05, 0.1], [0.078, 0.105], [0.086, 0.16], [0.088, 0.3], [0.078, 0.4], [0.06, 0.425], [0.05, 0.425]], 30).translate(0.093, 0, -0.004), (_x, y) => (y < 0.135 || abs(y - 0.375) < 0.011 ? COBRE : ESMALTE), 0.02), ...[0.2, 0.25, 0.3].map((y) => pieza(new THREE.BoxGeometry(0.05, 0.014, 0.012), VAPOR, [0.093, y, 0.083]))),
    };
  },
};

/* ---- Baluarte ---- */
const VERDE = como('seda', '#1d8a58'), VERDE_METAL = como('metal', '#1f8f5c'), BOSQUE = como('seda', '#10402e'), MARFIL = como('loza', '#f5ebd2'), SOL = como('metal', '#f5bf45'), LUZ = como('fuego', '#fff0b0'), CUERO = como('cuero', '#7a4a2c');
/** Coraza de marfil con un sol encendido, cresta, media capa y el escudo en el brazo. Deja ver la boca. */
const baluarte: Figura = {
  talle: { ...MEDIO, piernas: 1.07, tronco: 1.03, hombros: 1.34, pecho: 1.22, cintura: 0.92, cadera: 0.98, miembros: 1.26, manos: 1.2, cabeza: 1.12 },
  postura: { libre: [0.2, 0.76, -0.1, -1.5], otro: [-0.12, 0.3, -0.72, -0.1], abre: 0.18, gira: 0.08, cabeza: [-0.02, -0.08] },
  armar() {
    const b = brazoDe(1.22), y0 = 1.232, borde = (a: number) => (a < 0.16 ? 0.076 : a < 0.24 ? 0.076 + ((a - 0.16) / 0.08) * 0.026 : a < 0.8 ? 0.102 : a < 1.0 ? 0.102 - ((a - 0.8) / 0.2) * 0.1 : -0.004);
    const sol = (r1: number, r2: number, n: number): Punto[] => Array.from({ length: n * 2 }, (_, i): Punto => { const a = (i / (n * 2)) * PI * 2 + FUERA, r = i % 2 ? r1 : r2; return [cos(a) * r * 0.84, y0 + sin(a) * r]; });
    return {
      tela: 'seda', manga: VERDE, puno: CUERO, guante: CUERO,
      cabeza: [
        casco(LISA, borde, 0.018, (_x, y) => (y > 0.158 ? VERDE_METAL : MARFIL), 'baluarte-m', 34), bordeDe(LISA, borde, 0.0032, SOL, 0.018),
        placa(LISA, simetrica([C(0, 0.134), C(0.5, 0.138), C(1.3, 0.158), C(1.45, 0.196), C(0.7, 0.168), C(0, 0.18)]), { tono: SOL, alto: 0.014, bisel: 0.005, base: 0.017, paso: 0.016 }), placa(LISA, vuelta(4, (c, s): Punto => [c * 0.013, 0.158 + s * 0.017]), { tono: LUZ, filo: LUZ, alto: 0.008, bisel: 0.004, base: 0.03, paso: 0.02 }),
        ...par(lente(LISA, curvo([[0.016, 0.11], [0.034, 0.106], [0.054, 0.114], [0.064, 0.133], [0.042, 0.128], [0.02, 0.119]], 3), LUZ, BOSQUE, 0.018, 0.004)),
        // La cresta: hojas que crecen hacia atrás.
        ...Array.from({ length: 9 }, (_, i): G => { const a = 0.62 - i * 0.29, k = 0.75 + 0.5 * sin((i / 8) * PI * 0.8 + 0.3); return aleta([[-0.024, 0], [0.026, 0], [0.012, 0.07 * k], [-0.032, 0.115 * k], [-0.03, 0.05 * k]], 0.022, i % 2 ? SOL : MARFIL).rotateX(a).translate(0, 0.13 + cos(a) * 0.128, -0.006 + sin(a) * 0.114); }),
      ],
      ropa: [
        cuerpo((_x, y) => (y < 0.93 ? BOSQUE : VERDE), 'baluarte-t'),
        placa(CORAZA, simetrica([T(0, 1.335), T(0.55, 1.352), T(1.12, 1.29), T(1.25, 1.2), T(1.0, 1.1), T(0.62, 1.03), T(0, 0.99)]), { tono: MARFIL, filo: SOL, alto: 0.02, bisel: 0.007 }), placa(CORAZA, [T(PI - 1.2, 1.33), T(PI + 1.2, 1.33), T(PI + 0.95, 1.02), T(PI - 0.95, 1.02)], { tono: MARFIL, filo: SOL, alto: 0.02, bisel: 0.007 }),
        placa(CORAZA, sol(0.046, 0.092, 12), { tono: SOL, alto: 0.011, bisel: 0.003, base: 0.02, paso: 0.018 }), placa(CORAZA, vuelta(20, (c, s): Punto => [c * 0.031, y0 + s * 0.037]), { tono: LUZ, filo: SOL, alto: 0.012, bisel: 0.006, base: 0.028, paso: 0.018 }),
        ...par(ribete(CORAZA, [T(0.1, 1.11), T(0.42, 1.075), T(0.88, 1.12)], 0.003, SOL, 0.021)), ...par(ribete(CORAZA, [T(0.08, 1.07), T(0.36, 1.04), T(0.66, 1.055)], 0.003, SOL, 0.021)),
        cinto(0.945, 0.044, CUERO, SOL, 0.014), placa(PECHO, vuelta(8, (c, s): Punto => [c * 0.034, 0.945 + s * 0.034]), { tono: SOL, alto: 0.026, bisel: 0.01, base: 0.004 }),
        // El faldón de placas.
        ...([[0, 0.2], [0.62, 0.17], [1.24, 0.15], [-0.62, 0.17], [-1.24, 0.15], [1.9, 0.16], [-1.9, 0.16], [2.55, 0.16], [-2.55, 0.16]] as const).map(([a, l], i) => cuelga(placa((s, y, f) => { const [x, , z] = PECHO(s, 0.93, f + (0.93 - y) * 0.16); return [x, y, z]; }, [T(a - 0.27, 0.925), T(a + 0.27, 0.925), T(a + 0.25, 0.925 - l * 0.7), T(a, 0.925 - l), T(a - 0.25, 0.925 - l * 0.7)], { tono: i ? VERDE_METAL : MARFIL, filo: SOL, alto: 0.012, bisel: 0.005, base: 0.008 }))),
        piel(en(new THREE.TorusGeometry(0.08, 0.016, 10, 34), [0, 1.392, -0.004], [1.12, 0.92, 1], [FUERA, 0, 0]), SOL, 0),
        // Media capa, del hombro libre.
        capa(24, 26, (u, v) => { const a = v * 1.0, ancho = 0.05 + a * (0.17 + u * 0.17), onda = cos(v * 9 + u) * 0.026 * u; return [ancho - 0.02 + u * 0.05, 1.39 - v * 0.035 - u * 1.02 + v * 0.08 * u, -0.105 - sin(min(1, u * 2) * FUERA) * 0.06 - u * 0.075 + v ** 2 * 0.075 * (1 - u * 0.5) + onda]; }, (_x, y) => (y < 0.43 ? SOL : VERDE), BOSQUE, 'baluarte-capa'),
      ],
      brazos: (([a, d]): [G, G] => [
        unir(a, ...[2, 1, 0].map((i) => hombrera(b, { tam: 1.12 + (2 - i) * 0.13, fuera: 0.014, tono: i === 1 ? MARFIL : VERDE_METAL, filo: SOL, baja: -0.075 + (2 - i) * 0.055, sube: 0.05, abre: 1.3 }))),
        unir(d, placa(b.abajo, [B(-PI, -0.225), B(PI, -0.225), B(PI, -0.07), B(FUERA, -0.005), B(-PI, -0.07)], { tono: MARFIL, filo: SOL, alto: 0.012, bisel: 0.005, base: 0.001 }), placa(b.abajo, vuelta(4, (c, s): Punto => [FUERA * RB + c * 0.018, -0.12 + s * 0.045]), { tono: SOL, alto: 0.008, bisel: 0.004, base: 0.012, paso: 0.02 })),
      ])(mangaDe(b, VERDE, BOSQUE, 'baluarte')),
      enBrazo: escudo().scale(0.62, 0.62, 0.62).rotateX(0.72).rotateY(-0.62).translate(-0.075, -0.15, 0.09),
      piernas: piernas((_x, y) => (y > 0.5 ? BOSQUE : VERDE), 'baluarte', { tono: CUERO, suela: '#3a2418', alta: 0.36 },
        placa(MUSLO, [P(-1.15, 0.14), P(1.15, 0.14), P(1.25, 0.4), P(0, 0.44), P(-1.25, 0.4)], { tono: MARFIL, filo: SOL, alto: 0.016, bisel: 0.006, base: 0.006 }), placa(MUSLO, [P(-0.85, 0.455), P(0, 0.44), P(0.85, 0.455), P(0.8, 0.53), P(0, 0.58), P(-0.8, 0.53)], { tono: VERDE_METAL, filo: SOL, alto: 0.026, bisel: 0.008 })),
    };
  },
};

/* ---- Imán ---- */
const GRAFITO = como('hierro', '#525c70'), CARBON = como('seda', '#1f2433'), CARMIN = como('seda', '#c2203f'), ROJO = como('metal', '#d8283f'), PLATA = como('metal', '#dfe5ef'), CAMPO = como('fuego', '#ff6f9a');
const media = (k: number): G => capa(26, 24, (u, v) => {
  const a = (v - 0.04) * 1.0, ancho = 0.012 + a * (0.165 + u * 0.2), onda = cos(v * 10 + u * 1.5 + k) * 0.028 * u;
  return [k * (ancho + u * 0.05), 1.385 - u * 1.24 - v * 0.02 + v * 0.16 * u * u, -0.1 - sin(min(1, u * 2.2) * FUERA) * 0.07 - u * 0.12 + v ** 3 * 0.09 * (1 - u * 0.5) + onda];
}, k > 0 ? CARMIN : CARMIN, CARBON, `iman-capa${k}`);
/** Casco con cuernos de imán, un campo rosado entre polos y esquirlas que le flotan alrededor. */
const iman: Figura = {
  talle: { ...MEDIO, piernas: 1.14, tronco: 1.03, hombros: 1.22, pecho: 1.08, cintura: 0.82, cadera: 0.92, miembros: 1.06, manos: 1.14, cabeza: 1.12 },
  postura: { libre: [-0.95, 0.5, -1.15, 0.1], otro: [0.05, 0.4, -0.35, 0], abre: 0.09, cabeza: [0.04, -0.06], adelanta: 0.12, inclina: -0.03 },
  armar() {
    const b = brazoDe(1.06), cuerno = (de: number, a: number, r: number, tono: string) => piel(miembro(Array.from({ length: 12 }, (_, i): [number, number, number, number] => { const t = de + ((a - de) * i) / 11, w = -0.35 + t * 1.75; return [0.066 + 0.062 * sin(w * 1.05 + 0.25), 0.17 + 0.155 * t + 0.02 * t * t, -0.012 + 0.012 * t, r * (1 - 0.12 * t)]; }), 16, 22), tono, 0);
    const herradura = (r: number, g: number, de: number, a: number): Punto[] => { const l = Array.from({ length: 15 }, (_, i) => de + ((a - de) * i) / 14); return [...l.map((w): Punto => [cos(w) * (r + g), 1.225 + sin(w) * (r + g) * 1.12]), ...l.reverse().map((w): Punto => [cos(w) * (r - g), 1.225 + sin(w) * (r - g) * 1.12])]; };
    const esquirla = (x: number, y: number, z: number, k: number, gira: number, i: number) => unir(piel(en(new THREE.OctahedronGeometry(0.05 * k), [x, y, z], [0.5, 1.75, 0.36], [0.2, 0.3, gira]), i % 3 ? GRAFITO : PLATA, 0.04), piel(en(new THREE.OctahedronGeometry(0.02 * k), [x * 0.985, y, z + 0.014], [0.6, 1.9, 0.6], [0.2, 0.3, gira]), CAMPO, 0));
    return {
      tela: 'seda', manga: CARBON, puno: PLATA, guante: GRAFITO, sinCara: true,
      cabeza: [
        cogote(CARBON), casco(MASCARA, () => -0.013, 0.016, GRAFITO, 'iman-m', 34),
        // Una sola placa de plata, partida por la mirada.
        placa(MASCARA, simetrica([C(0, 0.096), C(0.22, 0.102), C(0.95, 0.118), C(0.98, 0.066), C(0.55, 0.012), C(0.16, -0.008), C(0, -0.014)]), { tono: PLATA, alto: 0.01, bisel: 0.004, base: 0.015, paso: 0.014 }), ribete(MASCARA, [C(0, 0.09), C(0, -0.01)], 0.0022, GRAFITO, 0.0255),
        ...[0.05, 0.036, 0.022].flatMap((y) => par(ribete(MASCARA, [C(0.24, y), C(0.6, y + 0.012)], 0.0018, GRAFITO, 0.0255))),
        ...par(lente(MASCARA, [C(0.14, 0.108), C(0.8, 0.128), C(0.86, 0.146), C(0.5, 0.138), C(0.16, 0.121)], CAMPO, CARBON, 0.016, 0.003)),
        placa(MASCARA, simetrica([C(0, 0.122), C(0.2, 0.136), C(1.0, 0.162), C(1.15, 0.19), C(0.4, 0.176), C(0, 0.23)]), { tono: ROJO, alto: 0.014, bisel: 0.005, base: 0.014, paso: 0.016 }),
        ...par(unir(cuerno(0, 0.72, 0.0225, ROJO), cuerno(0.7, 1, 0.0232, PLATA))),
        // El arco que salta de un polo al otro.
        ...[0, 1].map((k) => piel(miembro(Array.from({ length: 11 }, (_, i): [number, number, number, number] => { const t = i / 10; return [(t - 0.5) * 0.25, 0.352 + sin(t * PI) * (0.012 + k * 0.03) + (i % 2 ? 0.009 : -0.009) * (i > 0 && i < 10 ? 1 : 0), -0.004 + k * 0.006, 0.0026]; }), 6, 40), CAMPO, 0)),
      ],
      ropa: [
        cuerpo((x, y, z) => { const a = abs(Math.atan2(x, z)); return a > 0.82 + (y - 1.0) * 0.8 && a < 2.2 ? CARBON : GRAFITO; }, 'iman-t'),
        ...par(placa(CORAZA, [T(0.05, 1.345), T(0.62, 1.352), T(1.15, 1.3), T(1.24, 1.21), T(0.72, 1.135), T(0.05, 1.1)], { tono: GRAFITO, filo: PLATA, alto: 0.016, bisel: 0.005 })),
        placa(CORAZA, herradura(0.058, 0.019, -0.45, PI + 0.45), { tono: ROJO, alto: 0.018, bisel: 0.006, base: 0.014, paso: 0.016 }), ...par(placa(CORAZA, herradura(0.058, 0.02, -0.92, -0.42), { tono: PLATA, alto: 0.018, bisel: 0.006, base: 0.014, paso: 0.016 })),
        placa(CORAZA, vuelta(4, (c, s): Punto => [c * 0.017, 1.185 + s * 0.036]), { tono: CAMPO, filo: CAMPO, alto: 0.02, bisel: 0.008, base: 0.014, paso: 0.02 }), ...[0, 1].map((k) => ribete(CORAZA, Array.from({ length: 9 }, (_, i): Punto => { const t = i / 8; return [(t - 0.5) * 0.07, 1.158 - sin(t * PI) * (0.014 + k * 0.022) + (i % 2 ? 0.004 : -0.004)]; }), 0.0024, CAMPO, 0.018)),
        ...[1.055, 1.01].map((y, i) => placa(PECHO, simetrica([T(0, y - 0.03), T(0.55 - i * 0.05, y - 0.004), T(0.6 - i * 0.05, y + 0.02), T(0, y - 0.006)]), { tono: PLATA, alto: 0.012, bisel: 0.004 })),
        cinto(0.945, 0.036, GRAFITO, PLATA, 0.012), placa(PECHO, [[0, 0.985], [0.03, 0.945], [0, 0.89], [-0.03, 0.945]], { tono: ROJO, filo: PLATA, alto: 0.022, bisel: 0.007, base: 0.004 }),
        // El cuello alto y la capa partida en dos.
        ...[1, -1].map((k) => capa(8, 12, (u, v) => { const a = k * (0.75 + v * 2.3), r = 0.078 + (1 - u) * 0.045; return [sin(a) * r * 1.15, 1.375 + (1 - u) * (0.06 + v * 0.055), cos(a) * r * 0.95 - 0.012]; }, k > 0 ? CARMIN : CARBON, k > 0 ? CARBON : CARMIN, `iman-cuello${k}`)), ...par(placa(TORSO_LISO, vuelta(6, (c, s): Punto => [0.1 + c * 0.026, 1.345 + s * 0.024]), { tono: PLATA, alto: 0.024, bisel: 0.009 })), media(1), media(-1),
        // Las esquirlas, en un arco detrás de los hombros.
        ...Array.from({ length: 9 }, (_, i) => { const a = -1.28 + i * 0.32, r = 0.43 + (i % 2) * 0.045; return esquirla(sin(a) * r * 0.86, 1.27 + cos(a) * r * 1.02, -0.2, 0.95 + (i % 2) * 0.35, -a, i); }),
      ],
      brazos: (([a, d]): [G, G] => [
        unir(a, hombrera(b, { tam: 1.2, fuera: 0.016, tono: ROJO, filo: PLATA, baja: -0.02, sube: 0.06, abre: 1.2 }), hombrera(b, { tam: 1.08, fuera: 0.01, tono: GRAFITO, filo: PLATA, baja: -0.075, abre: 1.1 })),
        unir(d, ...[-0.05, -0.115, -0.18].map((y, i) => piel(en(new THREE.TorusGeometry(0.066 - i * 0.007, 0.0085, 10, 34), [0, y, 0.002], [1, 1, 1], [FUERA, 0, 0]), i === 1 ? ROJO : PLATA, 0)), ...[-0.083, -0.148].map((y, i) => piel(en(new THREE.TorusGeometry(0.057 - i * 0.006, 0.0032, 6, 30), [0, y, 0.002], [1, 1, 1], [FUERA, 0, 0]), CAMPO, 0))),
      ])(mangaDe(b, CARBON, GRAFITO, 'iman')),
      piernas: piernas((x, _y, z) => (abs(Math.atan2(x - 0.09, z) - FUERA) < 0.45 ? CARMIN : CARBON), 'iman', { tono: GRAFITO, suela: ROJO, punta: PLATA, alta: 0.45 },
        placa(MUSLO, [P(-0.5, 0.13), P(0.5, 0.13), P(0.85, 0.36), P(0.55, 0.46), P(0, 0.6), P(-0.55, 0.46), P(-0.85, 0.36)], { tono: PLATA, alto: 0.015, bisel: 0.006, base: 0.006 }), placa(MUSLO, [P(0, 0.19), P(0.22, 0.34), P(0, 0.5), P(-0.22, 0.34)], { tono: ROJO, alto: 0.008, bisel: 0.004, base: 0.02 })),
    };
  },
};
export const DE_METAL = { armazon, baluarte, iman };
