import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, esfera, lomo, miembro, par, piel, type Tono } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { como, completar, materiaDe, otroComo } from '../../render/materias';
import { forro, malla, placa, ribete, type Piso, type Punto } from '../../render/placas';
import { pieza, unir } from '../../render/piezas';
import { oscurecer } from '../habitantes/persona';
import { tenida, type Estampado } from './dibujos';
import { ALREDEDOR, brazoDe, GIRO, MUSLO, PECHO, RB, RP, RT, TORSO_LISO, VUELTA, type Brazo } from '../poderes/trajes-cuerpo';

/** Lo que cubre a quien juega: mangas y pantalones con pliegues, botas armadas y el conjunto de viaje. */
type G = THREE.BufferGeometry;
const { PI, sin, cos, exp, abs, max } = Math, AFUERA = PI / 2;
const mas = (c: Color, k: number) => oscurecer(c, k);
const P = (a: number, y: number): Punto => [a * RP, y], T = (a: number, y: number): Punto => [a * RT, y];
const HEBILLA = como('metal', '#d9b25a'), CORREA = como('cuero', '#6e4527'), CORREA_CLARA = como('cuero', '#94623a'), GOMA = '#2b221d', CORDON = '#e8dcc0';
const entre = (y: number, a: number, b: number) => max(0, Math.min(1, (y - a) / (b - a)));

/* ---- Mangas ---- */
/** Arrugas en el codo y tela que se junta contra el puño. */
const arrugas = (y: number, a: number, en: number, alto: number, k: number) => k * exp(-(((y - en) / alto) ** 2)) * sin(y * 260 + sin(a) * 1.6);
/** Con estampado se cortan los bordes; lisa, alcanza con pintarla. */
const tela = (g: G, t: Tono): G => (typeof t === 'string' ? piel(g, t, 0.05) : estampa(g, t, 0.03));
const bulto = (a: number, y: number, ra: number, ry: number) => exp(-((a / ra) ** 2) - (y / ry) ** 2);
/** El brazo de quien entrenó: hombro, bíceps, tríceps y antebrazo salen más. */
function conMusculo(b: Brazo, m: number): Brazo {
  if (!m) return b;
  const { arriba, abajo } = b;
  return { ...b, arriba: (s, y, f) => { const a = s / RB, t = PI - abs(a); return arriba(s, y, f + m * (0.015 * bulto(a, y + 0.142, 0.95, 0.052) + 0.011 * bulto(t, y + 0.115, 0.9, 0.06) + 0.009 * bulto(a - AFUERA, y + 0.02, 1.1, 0.045) - 0.004 * bulto(a, y + 0.075, 1.5, 0.014))); }, abajo: (s, y, f) => abajo(s, y, f + m * (0.007 * bulto(s / RB - 0.9, y + 0.055, 1.1, 0.04) + 0.003 * bulto(s / RB, y + 0.06, 3, 0.05))) };
}
/** `corta`: el color de la piel, si la manga no llega al codo; `sin`: no hay manga y el hombro va al aire. */
export function mangas(miembros: number, c: Color, puno: Color, { corta, sin, gruesa = 0, musculo = 0, dibujo }: { corta?: Color | undefined; sin?: boolean; gruesa?: number; musculo?: number; dibujo?: Estampado | undefined } = {}): [G, G] {
  const b = conMusculo(brazoDe(miembros * 0.9), musculo), f = 0.004 + gruesa, t = tenida(c, dibujo, 'manga', RB, 0.015), t2 = tenida(c, dibujo, 'manga', RB);
  // Debajo del codo sigue el dibujo de arriba.
  const sigue: Tono = typeof t2 === 'string' || dibujo?.dibujo === 'franja' || dibujo?.dibujo === 'guarda' ? c : (x, y, z, n) => t2(x, y - 0.255, z, n);
  const codo = (): G => piel(en(esfera(0.0405 * miembros * 0.9 + 0.001, 20), [0.02, -0.255, 0]), corta!, 0.03);
  if (corta && sin) return [unir(piel(malla(b.arriba, [-0.262, 0.028], ALREDEDOR, 34, 22), corta, 0.03), codo()), piel(malla(b.abajo, [-0.245, 0.029], ALREDEDOR, 24, 20), corta, 0.03)];
  if (corta) return [
    unir(forro(b.arriba, [-0.262, -0.1], ALREDEDOR, 14, 18, 0, corta), codo(), tela(malla(b.arriba, [-0.158, 0.028], ALREDEDOR, 22, 24, (s, y) => f + 0.009 * entre(y, -0.06, -0.158) + arrugas(y, s / RB, -0.1, 0.03, 0.0014)), t),
      piel(malla(b.arriba, [-0.158, -0.138], ALREDEDOR, 3, 24, f + 0.0115), puno === c ? mas(c, 0.86) : puno, 0.03)),
    piel(malla(b.abajo, [-0.245, 0.029], ALREDEDOR, 22, 18), corta, 0.03),
  ];
  const vuelta = (y: number, alto: number, tono: Color) => piel(malla(b.abajo, [y - alto / 2, y + alto / 2], ALREDEDOR, 6, 24, (_s, h) => f + 0.0055 + 0.006 * cos(((h - y) / alto) * PI)), tono, 0.03);
  return [
    unir(tela(malla(b.arriba, [-0.262, 0.028], ALREDEDOR, 38, 24, (s, y) => f + 0.004 * entre(y, -0.05, -0.2) + arrugas(y, s / RB, -0.185, 0.032, 0.0026)), t), tela(en(esfera(0.0425 * miembros * 0.9 + f + 0.0045, 20), [0.02, -0.255, 0]), typeof sigue === 'string' ? c : t)),
    unir(tela(malla(b.abajo, [-0.215, 0.029], ALREDEDOR, 34, 24, (s, y) => f + 0.005 * entre(y, -0.05, -0.18) + arrugas(y, s / RB, -0.072, 0.026, 0.0026) + arrugas(y, s / RB, -0.17, 0.03, 0.0026)), sigue), vuelta(-0.214, 0.036, puno)),
  ];
}

/* ---- Piernas ---- */
export type Calzado = 'botas' | 'zapatillas' | 'altas' | 'zapatos' | 'sandalias' | 'alpargatas' | 'borcegos';
const cuero = (c: Color) => (materiaDe(c) ? c : otroComo('cuero', c));
/** El pie de cada calzado, con suela, puntera y cordones. Del lado de +x. */
function pie(id: Calzado, c: Color, segundo: Color | undefined, tez: Color): G[] {
  if (id === 'sandalias') { const t = cuero(c), alto = (z: number) => 0.106 - (z + 0.05) * 0.29; return [
    piel(en(lomo([[-0.068, 0.048, 0.024, 0.03], [-0.045, 0.056, 0.036, 0.046], [0.015, 0.052, 0.038, 0.044], [0.075, 0.04, 0.045, 0.03], [0.125, 0.034, 0.041, 0.021], [0.152, 0.031, 0.02, 0.013]], 20, 22), [0.094, 0, 0]), tez, 0.03),
    piel(en(lomo([[-0.078, 0.012, 0.024, 0.012], [-0.05, 0.012, 0.044, 0.012], [0.02, 0.011, 0.042, 0.011], [0.085, 0.012, 0.053, 0.012], [0.135, 0.012, 0.047, 0.012], [0.166, 0.013, 0.018, 0.01]], 18, 20), [0.094, 0, 0]), t, 0),
    ...[[0.09, 0.052, 0.013], [0.035, 0.046, 0.011]].map(([z, w, r]) => piel(miembro([[0.094 - w!, 0.016, z!, r!], [0.094 - w! * 0.82, alto(z!) * 0.72, z! - 0.004, r!], [0.094, alto(z!) + 0.001, z! - 0.006, r!], [0.094 + w! * 0.82, alto(z!) * 0.72, z! - 0.004, r!], [0.094 + w!, 0.016, z!, r!]], 8, 24), t, 0)),
    piel(en(new THREE.TorusGeometry(0.044, 0.0075, 8, 28), [0.094, 0.094, -0.012], [0.98, 1.12, 1], [AFUERA + 0.2, 0, 0]), t, 0), placa(MUSLO, [P(AFUERA - 0.2, 0.088), P(AFUERA + 0.2, 0.088), P(AFUERA + 0.2, 0.108), P(AFUERA - 0.2, 0.108)], { tono: HEBILLA, alto: 0.005, bisel: 0.002, base: 0.008 }),
  ]; }
  // De lona, con la suela de soga y sin cordones.
  if (id === 'alpargatas') return [
    estampa(en(lomo([[-0.07, 0.05, 0.026, 0.03], [-0.046, 0.058, 0.041, 0.046], [0.015, 0.05, 0.043, 0.042], [0.075, 0.042, 0.049, 0.032], [0.13, 0.036, 0.044, 0.024], [0.163, 0.032, 0.018, 0.015]], 20, 26), [0.094, 0, 0]), (_x, y, z) => (y > 0.074 && z > -0.042 && z < 0.03 ? tez : z > -0.042 && z < 0.034 && y > 0.068 ? mas(c, 0.7) : c), 0.03),
    ...[0.009, 0.021].map((y) => piel(en(lomo([[-0.077, y, 0.026, 0.0075], [-0.05, y, 0.046, 0.0075], [0.02, y, 0.0435, 0.0075], [0.085, y, 0.053, 0.0075], [0.14, y, 0.046, 0.0075], [0.171, y, 0.016, 0.006]], 18, 20), [0.094, 0, 0]), '#d9c79a', 0.1)),
  ];
  const lona = id === 'zapatillas', fino = id === 'zapatos', t = lona ? c : cuero(c), otro = segundo ?? (lona ? '#f4efe4' : mas(t, 0.72)), suela = lona ? otro : GOMA, an = fino ? 0.9 : 1.06, alto = fino ? 0.92 : 1.08, s = lona ? 0.02 : 0.017;
  const punta = (_x: number, y: number, z: number) => (z > (lona ? 0.118 : 0.102) || (!fino && z < -0.052 && y < 0.075) ? otro : t), empeine = (z: number) => 0.012 + s + (0.088 - (z + 0.05) * 0.29) * alto;
  return [
    estampa(en(lomo([[-0.072, s + 0.034, 0.026 * an, 0.032 * alto], [-0.048, s + 0.044 * alto, 0.041 * an, 0.052 * alto], [0.015, s + 0.04 * alto, 0.043 * an, 0.05 * alto], [0.075, s + 0.03, 0.05 * an, 0.036 * alto], [0.132, s + 0.026, 0.045 * an, 0.028 * alto], [0.168, s + 0.022, 0.018 * an, 0.017 * alto]], 20, 26), [0.094, 0, 0]), punta, 0.03),
    piel(en(lomo([[-0.08, s, 0.026 * an, s], [-0.05, s, 0.046 * an, s], [0.02, s * 0.95, 0.043 * an, s * 0.95], [0.085, s, 0.054 * an, s], [0.14, s, 0.047 * an, s], [0.174, s + 0.002, 0.016 * an, s * 0.8]], 18, 20), [0.094, 0, 0]), suela, 0),
    // Los cordones cruzan el empeine.
    ...(fino ? [0.045, 0.062] : [0.03, 0.05, 0.07]).map((z) => piel(miembro([[0.074, empeine(z) - 0.007, z, 0.0032], [0.094, empeine(z) + 0.001, z, 0.0034], [0.114, empeine(z) - 0.007, z, 0.0032]], 6, 8), fino ? mas(t, 0.5) : CORDON, 0)),
  ];
}
const ALTA: Record<Calzado, number> = { botas: 0.235, zapatillas: 0.1, altas: 0.41, zapatos: 0.085, sandalias: 0.06, alpargatas: 0.06, borcegos: 0.31 };
/** Las dos piernas, calzadas. `id` es la prenda de abajo. */
export function piernas(id: string, c: Color, tez: Color, calzado: Calzado, cc: Color, dibujo?: Estampado, segundo?: Color): G[] {
  const alta = ALTA[calzado], bota = calzado === 'botas' || calzado === 'altas' || calzado === 'borcegos', desnuda = id === 'pollera' || id === 'larga' || id === 'vestido', pescador = id === 'pescador', corto = id === 'corto' || pescador, calzas = id === 'calzas', ancho = calzas ? 0.0015 : id === 'vestir' ? 0.005 : id === 'jean' ? 0.004 : 0.008, t = cuero(cc), pinta = tenida(c, dibujo, 'pierna', RP, 0.094);
  const ruedo = pescador ? Math.max(0.29, bota ? alta - 0.03 : 0) : corto ? 0.51 : bota ? alta - 0.03 : 0.092, l: G[] = [];
  if (desnuda || corto) l.push(piel(malla(MUSLO, [0.08, 0.7], GIRO, 34, 22), tez, 0.03));
  if (desnuda) l.push(piel(malla(MUSLO, [0.62, 0.925], GIRO, 10, 18, 0.001), c, 0.03));
  else {
    // La tela se afloja en la rodilla y se amontona sobre el calzado.
    const cae = calzas ? () => ancho : id === 'babucha' ? (s: number, y: number) => 0.008 + (0.034 - 0.006 * cos(s / RP * 9)) * sin(PI * entre(y, 0.86, ruedo + 0.012) ** 0.8) + arrugas(y, s / RP, ruedo + 0.06, 0.06, 0.004) : (s: number, y: number) => ancho + 0.012 * entre(y, corto ? 0.72 : 0.5, ruedo) + arrugas(y, s / RP, 0.5, 0.05, 0.0026) + (corto ? 0 : arrugas(y, s / RP, ruedo + 0.045, 0.05, bota ? 0.0045 : 0.0034)) + arrugas(y, s / RP, 0.85, 0.04, 0.0014);
    l.push(tela(malla(MUSLO, [ruedo, 0.925], GIRO, 58, 24, cae), pinta));
    if (!bota || corto) l.push(piel(malla(MUSLO, [ruedo, ruedo + 0.022], GIRO, 4, 28, (s, y) => cae(s, y) + 0.003), mas(c, id === 'jean' ? 1.35 : 0.84), 0.03));
    // Costura al costado, bolsillo y, en el de trabajo, un refuerzo cosido en la rodilla.
    if (id === 'jean') l.push(ribete(MUSLO, Array.from({ length: 12 }, (_, i): Punto => P(AFUERA, ruedo + 0.02 + i * ((0.86 - ruedo) / 11))), 0.0018, '#d9a45a', 0.01));
    if (id === 'vestir') l.push(ribete(MUSLO, Array.from({ length: 12 }, (_, i): Punto => P(0, ruedo + 0.02 + i * ((0.84 - ruedo) / 11))), 0.0022, mas(c, 1.25), ancho + 0.002));
    if (id === 'pantalon' || id === 'bolsillos') l.push(
      ...(id === 'pantalon' ? [placa(MUSLO, [P(-0.75, 0.455), P(0.75, 0.455), P(0.8, 0.56), P(-0.8, 0.56)], { tono: mas(c, 0.86), filo: mas(c, 0.68), alto: 0.006, bisel: 0.003, base: 0.01, paso: 0.02 })]
        // Otro par de bolsillos más abajo, y uno chico adelante.
        : [placa(MUSLO, [P(AFUERA - 0.6, 0.4), P(AFUERA + 0.6, 0.4), P(AFUERA + 0.64, 0.5), P(AFUERA - 0.64, 0.5)], { tono: mas(c, 0.92), filo: mas(c, 0.78), alto: 0.015, bisel: 0.005, base: 0.008, paso: 0.02 }), placa(MUSLO, [P(AFUERA - 0.68, 0.478), P(AFUERA + 0.68, 0.478), P(AFUERA + 0.68, 0.512), P(AFUERA - 0.68, 0.512)], { tono: mas(c, 0.84), filo: mas(c, 0.7), alto: 0.006, bisel: 0.003, base: 0.022, paso: 0.02 }), placa(MUSLO, [P(-0.4, 0.66), P(0.45, 0.66), P(0.45, 0.75), P(-0.4, 0.75)], { tono: mas(c, 0.92), filo: mas(c, 0.76), alto: 0.009, bisel: 0.004, base: 0.008, paso: 0.02 })]),
      placa(MUSLO, [P(AFUERA - 0.62, 0.62), P(AFUERA + 0.62, 0.62), P(AFUERA + 0.66, 0.735), P(AFUERA - 0.66, 0.735)], { tono: mas(c, 0.92), filo: mas(c, 0.78), alto: 0.013, bisel: 0.005, base: 0.006, paso: 0.02 }), placa(MUSLO, [P(AFUERA - 0.7, 0.712), P(AFUERA, 0.692), P(AFUERA + 0.7, 0.712), P(AFUERA + 0.7, 0.75), P(AFUERA - 0.7, 0.75)], { tono: mas(c, 0.84), filo: mas(c, 0.7), alto: 0.006, bisel: 0.003, base: 0.018, paso: 0.02 }));
  }
  l.push(...pie(calzado, cc, segundo, tez));
  if (bota) {
    const cana = (s: number, y: number) => 0.012 + 0.004 * entre(y, 0.12, alta) + arrugas(y, s / RP, 0.13, 0.035, 0.0024), otro = mas(t, 0.74);
    l.push(piel(malla(MUSLO, [0.07, alta], GIRO, 30, 26, cana), t, 0.05));
    // La vuelta de arriba, una correa con hebilla y los cordones al frente.
    l.push(piel(malla(MUSLO, [alta - 0.04, alta + 0.008], GIRO, 6, 26, (_s, y) => 0.02 + 0.006 * sin(((y - alta + 0.04) / 0.048) * PI)), otro, 0.03));
    const y = calzado === 'altas' ? 0.3 : 0.118, borcego = calzado === 'borcegos', lazo = borcego && segundo ? segundo : CORDON;
    if (!borcego) l.push(piel(malla(MUSLO, [y - 0.011, y + 0.011], GIRO, 4, 26, 0.0205), otro, 0), placa(MUSLO, [P(AFUERA - 0.24, y - 0.016), P(AFUERA + 0.24, y - 0.016), P(AFUERA + 0.24, y + 0.016), P(AFUERA - 0.24, y + 0.016)], { tono: HEBILLA, alto: 0.006, bisel: 0.002, base: 0.02 }));
    for (let h = calzado === 'altas' || borcego ? 0.13 : 0.145; h < (calzado === 'altas' ? 0.36 : borcego ? 0.27 : 0.19); h += 0.026) if (borcego || abs(h - y) > 0.018) l.push(...[1, -1].map((k) => ribete(MUSLO, [P(-0.36 * k, h), P(0.36 * k, h + 0.022)], borcego ? 0.0034 : 0.0026, lazo, 0.0185)));
  }
  return par(unir(...l));
}

/* ---- El torso ---- */
/** La cadera, del color de lo de abajo. */
export const cadera = (c: Color, dibujo?: Estampado): G => unir(tela(malla(TORSO_LISO, [0.821, 0.95], VUELTA, 18, 40, (_s, y) => 0.001 - 0.07 * entre(y, 0.885, 0.815) ** 2), tenida(c, dibujo, 'pierna', RT)), ribete(TORSO_LISO, [[0.004, 0.94], [0.004, 0.9], [-0.002, 0.872]], 0.0018, mas(c, 0.72), 0.001));
/** El hombro de la prenda: une el cuello con la manga, para que el brazo no parezca encastrado. */
export function hombros(miembros: number, c: Color, gruesa = 0, dibujo?: Estampado, ancho = 1): G[] {
  // El molde lo va a estirar para el costado: en un cuerpo ancho sale más finito, así no parece una hombrera.
  const r = (0.061 * miembros * 0.9 + gruesa + 0.0045) / Math.max(1, ancho) ** 0.55, punta = 0.16 + 0.022 / Math.max(1, ancho) ** 2, t = tenida(c, dibujo, 'torso', RT);
  return par(miembro([[0.03, 1.372, -0.01, 0.034], [0.085, 1.36, -0.009, 0.043], [0.135, 1.336, -0.005, r * 0.96], [punta - 0.014, 1.312, -0.001, r], [punta, 1.296, 0, r * 0.8]], 22, 26)).map((g) => tela(g, t));
}
/** Sin mangas y con breteles: deja ver los hombros, y el pecho si está entrenado. */
export function musculosa(c: Color, tez: Color, miembros: number, musculo: number, dibujo?: Estampado, ancho = 1): G[] {
  const piso: Piso = (s, y, f) => { const a = PECHO(s, y, f), b = TORSO_LISO(s, y, f), k = 0.25 + 0.75 * musculo; return [b[0] + (a[0] - b[0]) * k, y, b[2] + (a[2] - b[2]) * k]; }, pinta = tenida(c, dibujo, 'torso', RT);
  /** Hasta dónde sube la tela en cada lugar: escote redondo adelante y atrás, y la sisa. */
  const tapa = (x: number, y: number, z: number) => y < (abs(x) < 0.052 ? (z > 0 ? 1.265 : 1.315) + 0.05 * (abs(x) / 0.052) ** 3 : 9) && abs(x) < 0.158 - 0.075 * entre(y, 1.16, 1.27);
  const l = [forro(piso, [0.895, 1.404], VUELTA, 46, 56, 0.004, (x, y, z, n) => (!tapa(x, y, z) ? tez : y < 0.91 || !tapa(x * 0.93, y + 0.009, z) || !tapa(x * 1.05, y, z) ? mas(c, 0.8) : typeof pinta === 'string' ? c : pinta(x, y, z, n)), `yo:musculosa${dibujo?.dibujo ?? ''}${musculo ? musculo.toFixed(2) : ''}`)];
  return [...l.map((g) => completar(g, 'algodon')), ...hombros(miembros, tez, -0.0035, undefined, ancho).map((g) => completar(g, 'piel'))];
}
/** Una mochila de lona, con sus correas adelante. */
export function mochila(c: Color, afuera: number): G[] {
  const lado = (k: number, y: number, z: number, r: [number, number, number], t: Color) => piel(en(esfera(1, 18), [k, y, z], r), t, 0.04), z = -0.115 - afuera;
  return [
    lado(0, 1.16, z - 0.052, [0.118, 0.165, 0.07], c), lado(0, 1.27, z - 0.05, [0.121, 0.07, 0.078], mas(c, 0.82)), lado(0, 1.08, z - 0.108, [0.078, 0.066, 0.036], mas(c, 0.9)), ...[-1, 1].map((k) => lado(k * 0.108, 1.07, z - 0.05, [0.03, 0.062, 0.044], mas(c, 0.86))),
    // La manta enrollada arriba.
    piel(miembro([[-0.125, 1.375, z - 0.045, 0.03], [-0.12, 1.375, z - 0.045, 0.036], [0.12, 1.375, z - 0.045, 0.036], [0.125, 1.375, z - 0.045, 0.03]], 14, 10), '#c9a878', 0.08),
    ...par(piel(miembro([[0.075, 1.34, z + 0.01, 0.009], [0.088, 1.405, -0.03 - afuera, 0.0095], [0.092, 1.392 + afuera, 0.04, 0.0095], [0.098, 1.31, 0.092 + afuera, 0.0095], [0.118, 1.2, 0.088 + afuera, 0.0095], [0.158 + afuera, 1.1, 0.02, 0.009], [0.11, 1.05, z, 0.009]], 8, 34), CORREA, 0)),
  ];
}
/** Un moño, justo debajo del cuello. */
export const mono = (c: Color, z: number): G[] => [
  ...par(piel(en(esfera(1, 16), [0.024, 1.362, z + 0.008], [0.026, 0.0175, 0.0095], [0, 0.2, 0.12]), c, 0.03)), piel(en(esfera(0.0095, 12), [0, 1.361, z + 0.014]), mas(c, 0.75), 0),
];
/** Corta esa prenda a la altura del ruedo y la despega un poco: antes seguía hacia abajo, entre las piernas. */
export function conRuedo(g: G, alto = 0.888): G {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = 1 + 0.075 * entre(y, 0.97, alto);
    p.setXYZ(i, p.getX(i) * k, max(y, alto), p.getZ(i) * k);
  }
  return g;
}
const TELA: Piso = (s, y, f) => { const a = PECHO(s, y, f), b = TORSO_LISO(s, y, f); return [b[0] + (a[0] - b[0]) * 0.45, y, b[2] + (a[2] - b[2]) * 0.45]; };
/** La camisa de viaje: cuello abierto, tapeta, bolsillo y vuelo sobre el cinto. */
export function camisa(c: Color, dibujo?: Estampado): G[] {
  const bolsa = (s: number, y: number) => 0.007 + 0.012 * exp(-(((y - 0.985) / 0.03) ** 2)) + arrugas(y, s / RT, 1.0, 0.035, 0.002) * (0.6 + 0.4 * sin(s * 60)), claro = mas(c, 1.12), oscuro = mas(c, 0.8);
  // Entre solapa y solapa se ve lo de abajo.
  const pinta = tenida(c, dibujo, 'torso', RT), escote: Tono = (x, y, z, n) => (z > 0 && y > 1.3 && abs(x) < (y - 1.3) * 0.5 ? '#efe6d4' : typeof pinta === 'string' ? c : pinta(x, y, z, n));
  const cuello = (): G => placa(TELA, [[0.006, 1.292], [0.05, 1.31], [0.086, 1.352], [0.07, 1.392], [0.04, 1.375]], { tono: claro, filo: mas(c, 0.92), alto: 0.008, bisel: 0.003, base: 0.012, paso: 0.016 });
  return [
    completar(forro(TELA, [0.93, 1.404], VUELTA, 44, 44, bolsa, escote, `yo:camisa${dibujo?.dibujo ?? ''}`), 'lino'), ...par(completar(cuello(), 'lino')),
    piel(en(new THREE.TorusGeometry(0.068, 0.013, 10, 30, PI * 1.45), [0, 1.398, -0.006], [1.08, 0.95, 1], [AFUERA + 0.1, 0, PI * 0.775]), claro, 0),
    placa(TELA, [[-0.012, 0.965], [0.012, 0.965], [0.012, 1.292], [-0.012, 1.292]], { tono: mas(c, 0.95), filo: mas(c, 0.84), alto: 0.0035, bisel: 0.0015, base: 0.009 }), ...[1.03, 1.1, 1.17, 1.24].map((y) => { const [x, , z] = TELA(0, y, 0.0135); return pieza(new THREE.CylinderGeometry(0.0062, 0.0062, 0.004, 14), '#6b4a2f', [x, y, z], [1, 1, 1], [AFUERA, 0, 0]); }),
    placa(TELA, [[-0.092, 1.185], [-0.04, 1.185], [-0.04, 1.25], [-0.092, 1.25]], { tono: mas(c, 0.95), filo: oscuro, alto: 0.005, bisel: 0.002, base: 0.007, paso: 0.018 }), placa(TELA, [[-0.095, 1.238], [-0.066, 1.226], [-0.037, 1.238], [-0.037, 1.258], [-0.095, 1.258]], { tono: mas(c, 0.87), filo: oscuro, alto: 0.004, bisel: 0.0015, base: 0.011, paso: 0.018 }),
  ].map((g) => completar(g, 'lino'));
}
/** Una correa con la hebilla y una carterita: se lleva con la ropa de viaje. */
export function equipo(): G[] {
  const cruza = (k: 1 | -1): Punto[] => Array.from({ length: 16 }, (_, i): Punto => { const t = i / 15; return k > 0 ? T(0.62 - t * 1.75, 1.372 - t * 0.41) : T(PI * 2 - 1.13 - t * 1.4, 0.962 + t * 0.41); }), faja = (l: Punto[], w: number): Punto[] => { const n = l.map(([s, y], i) => { const [a, b] = l[Math.max(0, i - 1)]!, [c, d] = l[Math.min(l.length - 1, i + 1)]!, h = Math.hypot(c - a, d - b); return [s, y, (-(d - b) / h) * w, ((c - a) / h) * w] as const; }); return [...n.map(([s, y, a, b]): Punto => [s + a, y + b]), ...[...n].reverse().map(([s, y, a, b]): Punto => [s - a, y - b])]; };
  const rect = (s: number, y: number, w: number, h: number): Punto[] => [[s - w, y - h], [s + w, y - h], [s + w, y + h], [s - w, y + h]], cinto = (s: number, w: number, y: number, h: number, tono: Color, alto: number, base: number) => placa(TORSO_LISO, rect(s, y, w, h), { tono, alto, bisel: 0.004, base, paso: 0.026 });
  return [
    placa(TELA, faja(cruza(1), 0.013), { tono: CORREA, alto: 0.007, bisel: 0.003, base: 0.015, paso: 0.018 }), placa(TELA, faja(cruza(-1), 0.013), { tono: CORREA, alto: 0.007, bisel: 0.003, base: 0.015, paso: 0.018 }),
    placa(TELA, [[-0.035, 1.158], [-0.003, 1.186], [-0.021, 1.212], [-0.053, 1.184]], { tono: HEBILLA, alto: 0.006, bisel: 0.003, base: 0.021, paso: 0.018 }),
    cinto(0, PI * RT, 0.945, 0.0165, CORREA, 0.01, 0.006), cinto(0, 0.024, 0.945, 0.022, HEBILLA, 0.007, 0.014), cinto(0, 0.013, 0.945, 0.011, CORREA, 0.003, 0.02),
    // La carterita, colgada de la cadera.
    cinto(1.32 * RT, 0.038, 0.918, 0.042, CORREA_CLARA, 0.034, 0.008), placa(TORSO_LISO, [[1.32 * RT - 0.042, 0.905], [1.32 * RT, 0.892], [1.32 * RT + 0.042, 0.905], [1.32 * RT + 0.042, 0.966], [1.32 * RT - 0.042, 0.966]], { tono: CORREA, alto: 0.008, bisel: 0.003, base: 0.04, paso: 0.02 }), cinto(1.32 * RT, 0.007, 0.9, 0.009, HEBILLA, 0.005, 0.046),
    ...[-0.95, -1.35].map((a) => cinto(a * RT, 0.017, 0.928, 0.026, CORREA_CLARA, 0.018, 0.012)),
  ].map((g) => completar(g, 'cuero'));
}
/** El pañuelo del cuello, con el nudo a un costado y las dos puntas. */
export function panuelo(c: Color): G[] {
  const punta = (gira: number, l: number) => placa((s, y, f) => { const [x, h, z] = TELA(0.02 + s * cos(gira) - (y - 1.36) * sin(gira), 1.36 + s * sin(gira) + (y - 1.36) * cos(gira), f); return [x, h, z]; }, [[-0.007, 1.36], [0.007, 1.36], [0.0165, 1.36 - l * 0.72], [0.001, 1.36 - l], [-0.0145, 1.36 - l * 0.72]], { tono: c, filo: mas(c, 0.86), alto: 0.006, bisel: 0.0025, base: 0.027, paso: 0.01 });
  return [
    piel(en(new THREE.TorusGeometry(0.066, 0.0175, 10, 34), [0, 1.398, 0.004], [1.14, 1.02, 1], [AFUERA + 0.2, 0, 0]), c, 0.03), piel(en(new THREE.TorusGeometry(0.064, 0.013, 10, 34), [0, 1.418, 0], [1.1, 0.96, 1], [AFUERA + 0.08, 0.05, 0]), mas(c, 0.9), 0.03),
    piel(en(new THREE.SphereGeometry(0.0165, 14, 10), TELA(0.02, 1.366, 0.032), [1.1, 0.95, 0.8]), mas(c, 0.92), 0), punta(0.12, 0.1), punta(-0.62, 0.084),
  ].map((g) => completar(g, 'algodon'));
}
