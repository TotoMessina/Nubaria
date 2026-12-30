import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, lomo, miembro, piel, type Corte, type Tono } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { aleta, enBola, enTorso, enTubo, forro, malla, placa, ribete, tabla, type Piso, type Punto } from '../../render/placas';
import { igualQue } from '../../render/materias';
import { unir } from '../../render/piezas';
import { CABEZA } from '../habitantes/persona';

/** El cuerpo que comparten los trajes: con músculos, para que lo que va encima tenga de dónde agarrarse. */
type G = THREE.BufferGeometry;
const { exp, abs, PI, sqrt, min, max } = Math;
const loma = (x: number, y: number, rx: number, ry: number) => exp(-((x / rx) ** 2) - (y / ry) ** 2);

/* ---- El torso ---- */
const TORSO: Corte[] = [[0.82, 0, 0.108, 0.088], [0.88, 0, 0.142, 0.106], [0.95, 0, 0.142, 0.1], [1.02, 0, 0.138, 0.098], [1.12, 0.002, 0.146, 0.102], [1.22, 0.004, 0.162, 0.108], [1.31, -0.002, 0.164, 0.098], [1.365, -0.008, 0.125, 0.078], [1.41, -0.008, 0.06, 0.058]];
/** Metros por radián: `s` es más o menos la distancia medida sobre la tela. */
export const RT = 0.142, VUELTA = [-PI * RT, PI * RT] as const;
/** Pectorales, abdominales y espalda. */
const musculo = (a: number, y: number): number => {
  const b = abs(a);
  if (b < 1.75) return 0.02 * loma(b - 0.46, y - 1.243, 0.36, 0.05) - 0.007 * loma(b - 0.42, y - 1.176, 0.5, 0.013) - 0.007 * loma(b, y - 1.22, 0.07, 0.08) + [1.135, 1.075, 1.012].reduce((t, h) => t + 0.0075 * loma(b - 0.185, y - h, 0.13, 0.024), 0) + 0.006 * loma(b - 0.75, y - 0.96, 0.25, 0.04) + 0.005 * loma(b - 1.05, y - 1.12, 0.22, 0.06);
  return 0.014 * loma(PI - b - 0.62, y - 1.24, 0.34, 0.07) - 0.008 * loma(PI - b, y - 1.15, 0.12, 0.2) + 0.008 * loma(PI - b - 0.35, y - 1.35, 0.4, 0.035);
};
export const TORSO_LISO: Piso = enTorso(TORSO, RT);
export const PECHO: Piso = enTorso(TORSO, RT, musculo);
/** Para lo que va por encima de los músculos sin marcarlos tanto, como una coraza. */
export const CORAZA: Piso = enTorso(TORSO, RT, (a, y) => musculo(a, y) * 0.55 + 0.004);
/** El torso de tela. El tono recibe el punto como siempre. */
export const cuerpo = (tono: Tono, clave: string, fuera = 0): G => forro(PECHO, [0.821, 1.408], VUELTA, 56, 60, fuera, tono, `traje:${clave}`);
export const cinto = (y: number, alto: number, tono: string, filo: string, grueso = 0.012): G => placa(PECHO, [[-PI * RT, y - alto / 2], [PI * RT, y - alto / 2], [PI * RT, y + alto / 2], [-PI * RT, y + alto / 2]], { tono, filo, alto: grueso, bisel: 0.005 });

/* ---- Los brazos, del lado de +x ---- */
type Tramo = readonly (readonly [number, number, number, number])[];
const BRAZO: Tramo = [[-0.05, 0.03, 0, 0.026], [-0.018, 0.024, 0, 0.05], [0.008, -0.02, 0, 0.061], [0.018, -0.07, 0, 0.056], [0.018, -0.12, 0.004, 0.0515], [0.019, -0.175, 0.005, 0.048], [0.02, -0.235, 0, 0.0405], [0.02, -0.28, 0, 0.036]];
const ANTEBRAZO: Tramo = [[0, 0.03, 0, 0.036], [0, 0, -0.003, 0.0425], [0, -0.05, 0, 0.0485], [0, -0.1, 0.002, 0.0455], [0, -0.17, 0.004, 0.035], [0, -0.22, 0.004, 0.0295], [0, -0.246, 0.004, 0.0285]];
export const RB = 0.05, ALREDEDOR = [-PI * RB, PI * RB] as const;
const gordo = (l: Tramo, k: number): Tramo => l.map(([x, y, z, r]) => [x, y, z, r * k]);
export interface Brazo { arriba: Piso; abajo: Piso; /** El hombro, para apoyar una hombrera. */ hombro: Piso; k: number }
export const brazoDe = (k: number, mas = 1): Brazo => ({ k, arriba: enTubo(gordo(BRAZO, k), RB), abajo: enTubo(gordo(ANTEBRAZO, k * mas), RB), hombro: enBola([0.008, -0.022, 0], [0.066 * k, 0.07 * k, 0.066 * k]) });
export const mangaDe = (b: Brazo, arriba: Tono, abajo: Tono, clave: string): [G, G] => [
  unir(forro(b.arriba, [-0.279, 0.028], ALREDEDOR, 26, 20, 0, arriba, `traje:${clave}-a`)),
  forro(b.abajo, [-0.245, 0.029], ALREDEDOR, 24, 20, 0, abajo, `traje:${clave}-b`),
];
/** Una hombrera redonda de esa medida, con el borde marcado. `baja`: hasta dónde llega. */
export function hombrera(b: Brazo, { tam = 1, fuera = 0.012, baja = -0.03, tono, filo, abre = 1.5, sube = 0.05 }: { tam?: number; fuera?: number; baja?: number; tono: Tono; filo?: string; abre?: number; sube?: number }): G {
  const p = enBola([0.012, -0.012, 0], [0.066 * b.k * tam, 0.07 * b.k * tam, 0.07 * b.k * tam]), r = 0.068 * b.k * tam, m = (PI / 2) * r, w = abre * r, alto = sube * b.k * tam, bajo = baja * b.k * tam;
  return placa(p, [[m - w, bajo * 0.4], [m - w * 0.55, bajo], [m, bajo * 1.25], [m + w * 0.55, bajo], [m + w, bajo * 0.4], [m + w * 0.8, alto * 0.8], [m, alto * 1.15], [m - w * 0.8, alto * 0.8]], { tono, ...(filo ? { filo } : {}), alto: fuera, bisel: 0.007, paso: 0.018 });
}

/* ---- Las piernas, del lado de +x ---- */
const PIERNA: Tramo = [[0.074, 0.93, 0, 0.078], [0.086, 0.82, 0.004, 0.0885], [0.09, 0.7, 0.01, 0.079], [0.091, 0.57, 0.01, 0.062], [0.092, 0.49, 0.008, 0.055], [0.092, 0.4, -0.006, 0.0585], [0.093, 0.32, -0.01, 0.0575], [0.094, 0.18, -0.008, 0.045], [0.094, 0.08, -0.008, 0.044]];
export const RP = 0.066, GIRO = [-PI * RP, PI * RP] as const;
export const MUSLO: Piso = enTubo(PIERNA, RP);
export interface Bota { tono: Tono; suela: string; punta?: string; /** Hasta dónde sube la caña y cuánto más ancha es. */ alta: number; gorda?: number; grande?: number }
/** Una pierna entera, con su bota. Lo que se sume va unido a ella: lo suelto se toma por pollera. */
export function piernas(tono: Tono, clave: string, { tono: cuero, suela, punta, alta, gorda = 0.007, grande = 1 }: Bota, ...mas: G[]): G[] {
  const pie = (y: number) => 0.012 + y * grande, g = unir(
    forro(MUSLO, [0.085, 0.925], GIRO, 40, 22, 0, tono, `traje:${clave}-p`),
    forro(MUSLO, [0.085, alta], GIRO, 18, 22, (_s, y) => gorda * (1 + 0.5 * exp(-(((y - alta) / 0.03) ** 2))), cuero, `traje:${clave}-c${alta}`),
    estampa(en(lomo([[-0.07, pie(0.04), 0.03 * grande, 0.036 * grande], [-0.045, pie(0.052), 0.046 * grande, 0.056 * grande], [0.02, pie(0.046), 0.047 * grande, 0.05 * grande], [0.08, pie(0.036), 0.052 * grande, 0.038 * grande], [0.135, pie(0.03), 0.045 * grande, 0.029 * grande], [0.165, pie(0.026), 0.02 * grande, 0.017 * grande]], 18, 22), [0.094, 0, 0]), (x, _y, z) => (punta && z > 0.095 ? punta : typeof cuero === 'string' ? cuero : cuero(x, 0.1, z, 0)), 0.03, `traje:${clave}-f${grande}`),
    // La suela, con su taco.
    piel(en(lomo([[-0.076, 0.016, 0.024 * grande, 0.016], [-0.05, 0.016, 0.043 * grande, 0.016], [0.03, 0.014, 0.043 * grande, 0.014], [0.09, 0.014, 0.05 * grande, 0.014], [0.143, 0.015, 0.041 * grande, 0.014], [0.17, 0.016, 0.014, 0.011]], 16, 18), [0.094, 0, 0]), suela, 0),
    ...mas,
  );
  const otra = g.clone().scale(-1, 1, 1);
  // El reflejo queda del revés: se da vuelta cada triángulo.
  for (const a of Object.values(otra.attributes) as THREE.BufferAttribute[]) for (let i = 0; i < a.count; i += 3) for (let e = 0; e < a.itemSize; e++) { const v = a.getComponent(i + 1, e); a.setComponent(i + 1, e, a.getComponent(i + 2, e)); a.setComponent(i + 2, e, v); }
  return [g, otra];
}

/* ---- La cabeza ---- */
export const RC = 0.082;
const TOPE = 0.252, craneo = tabla(CABEZA);
/** Alrededor de la cabeza; arriba se cierra. */
const enCabeza = (relieve: (a: number, y: number) => number): Piso => (s, y, f) => {
  const a = s / RC, h = min(TOPE, max(-0.012, y)), [, z, an, fo] = craneo(h), g = f + relieve(a, h), q = sqrt(min(1, max(0, TOPE - h) / 0.04));
  return [Math.sin(a) * (an + g * q), y + g * max(0, min(1, (h - 0.13) / 0.1)), z + Math.cos(a) * (fo + g * q)];
};
/** Una cara de máscara: ceño, nariz, pómulos y mentón apenas marcados. */
const facciones = (a: number, y: number): number => 0.014 * loma(a, y - 0.092, 0.13, 0.024) + 0.006 * loma(a, y - 0.142, 0.8, 0.012) - 0.005 * loma(abs(a) - 0.42, y - 0.117, 0.2, 0.012) + 0.005 * loma(abs(a) - 0.62, y - 0.082, 0.25, 0.018) + 0.006 * loma(a, y - 0.008, 0.35, 0.016);
export const LISA: Piso = enCabeza(() => 0), MASCARA: Piso = enCabeza(facciones);
/** Cubre la cabeza hasta `borde(ángulo)`, con 0 adelante y π en la nuca. */
export function casco(piso: Piso, borde: (a: number) => number, fuera: number | ((a: number, y: number) => number), tono: Tono, clave: string, filas = 30): G {
  const f = typeof fuera === 'number' ? () => fuera : fuera, alto = (s: number, u: number) => { const b = borde(abs(s / RC)); return b + (TOPE - b) * (1 - max(0, 1 - u) ** 1.25); };
  return estampa(malla((s, u) => { const y = alto(s, u); return piso(s, y, f(s / RC, y)); }, [0, 1], [-PI * RC, PI * RC], filas, 48), tono, 0.02, `traje:${clave}`);
}
/** El borde de abajo de ese casco, repasado con un cordón. */
export const bordeDe = (piso: Piso, borde: (a: number) => number, r: number, tono: string, fuera: number, desde = -PI, hasta = PI): G => ribete(piso, Array.from({ length: 49 }, (_, i): Punto => { const a = desde + ((hasta - desde) * i) / 48; return [a * RC, borde(abs(a))]; }), r, tono, fuera);
/** El cuello, para los trajes que tapan todo. */
export const cogote = (tono: string, r = 0.052): G => piel(miembro([[0, -0.12, -0.012, r * 1.2], [0, -0.05, -0.005, r], [0, 0.03, 0.006, r]], 18, 10), tono, 0);
/** Un ojo recortado sobre la máscara, con su marco oscuro. Del lado de +x. */
export function lente(piso: Piso, forma: readonly Punto[], luz: string, marco: string, base: number, ancho = 0.006): G {
  const c = forma.reduce<[number, number]>((t, [s, y]) => [t[0] + s / forma.length, t[1] + y / forma.length], [0, 0]);
  const grande = forma.map(([s, y]): Punto => { const d = Math.hypot(s - c[0], y - c[1]) || 1; return [s + ((s - c[0]) / d) * ancho, y + ((y - c[1]) / d) * ancho]; });
  return unir(placa(piso, grande, { tono: marco, alto: 0.005, bisel: 0.002, base, paso: 0.012 }), placa(piso, forma, { tono: luz, filo: luz, alto: 0.0045, bisel: 0.002, base: base + 0.0035, paso: 0.012 }));
}

/* ---- Capas ---- */
/** Una capa con forro. `hace(u, v)`: u baja de los hombros al ruedo y v va de un lado al otro. */
export function capa(filas: number, columnas: number, hace: (u: number, v: number) => [number, number, number], tono: Tono, forroDe: Tono, clave: string, grueso = 0.006): G {
  const p: Piso = (v, u, f) => { const forma = (a: number, b: number) => hace(max(0, min(1, a)), b), q = forma(1 - u, v + 0.5), a = forma(1 - u, v + 0.502), b = forma(1 - u, v + 0.498), c = forma(1 - u - 0.004, v + 0.5), d = forma(1 - u + 0.004, v + 0.5), x = a.map((n, e) => n - b[e]!), w = c.map((n, e) => n - d[e]!), n = [x[1]! * w[2]! - x[2]! * w[1]!, x[2]! * w[0]! - x[0]! * w[2]!, x[0]! * w[1]! - x[1]! * w[0]!], l = Math.hypot(...n) || 1; return [q[0] + (n[0]! / l) * f, q[1] + (n[1]! / l) * f, q[2] + (n[2]! / l) * f]; };
  // El lado de afuera es el que mira lejos del cuerpo.
  const m = p(0, 0.5, 0), q = p(0, 0.5, 0.01), alReves = (q[0] - m[0]) * m[0] + (q[2] - m[2]) * m[2] < 0;
  const afuera = malla(p, [0, 1], [-0.5, 0.5], filas, columnas, grueso), adentro = malla((s, y, f) => p(-s, y, -f), [0, 1], [-0.5, 0.5], filas, columnas, grueso);
  return unir(estampa(afuera, alReves ? forroDe : tono, 0.02, `traje:${clave}-1`), estampa(adentro, alReves ? tono : forroDe, 0.02, `traje:${clave}-2`));
}
export const mas = (c: Color, k: number): Color => igualQue(c, `#${new THREE.Color(c).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#000000'), abs(k)).getHexString()}`);
export { aleta };
