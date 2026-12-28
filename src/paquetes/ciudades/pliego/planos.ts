import { CAMA, PUERTA, tramo } from '../partes';
import type { Pincel } from '../pincel';
import type { Azar, Paleta, Plano } from '../tipos';
import { AGUADA, ESTANDARTE, RAYADO, TINTERO } from './bloques';

const PAPEL = 'tinta:papel', NEGRA = 'tinta:negra', ESCALON = 'ciudades:escalera-cal', FAROL = 'base:lampara';
const MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', COLGANTE = 'muebles:farol-colgante', BARRIL = 'vecindad:barril';
export const PALETA: Paleta = { calle: [PAPEL, RAYADO], muralla: PAPEL, almena: NEGRA, poste: NEGRA, techo: '', teja: PAPEL, farol: FAROL, escalera: ESCALON, estandarte: ESTANDARTE };

/** Una caja de papel con todos los filos repasados en tinta. */
function caja(p: Pincel, u0: number, u1: number, h0: number, h1: number, v0: number, v1: number, muro: string, hueca = true): void {
  for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) for (let h = h0; h <= h1; h++) {
    const n = Number(u === u0 || u === u1) + Number(v === v0 || v === v1) + Number(h === h0 || h === h1);
    p.poner(u, h, v, n > 1 ? NEGRA : n || !hueca ? muro : '');
  }
}
/** Una casa sin una sola pendiente: el techo son escalones. */
function dibujo(p: Pincel, W: number, D: number, muro: string, sube: number): void {
  caja(p, -W, W, 0, 4, 0, D, muro);
  for (let k = 1; k <= sube; k++) p.caja(-W + k, W - k, 4 + k, 4 + k, k, D - k, k % 2 ? RAYADO : W - k ? PAPEL : NEGRA);
  p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, ''); p.poner(0, 3, 0, NEGRA); for (const u of [-1, 1]) for (const h of [1, 2, 3]) p.poner(u, h, 0, h === 3 ? NEGRA : muro);
}
const lados = (p: Pincel, W: number, vs: readonly number[]) => { for (const v of vs) for (const u of [-W, W]) p.poner(u, 2, v, VENTANA); };

const chica: Plano = {
  id: 'cuadrito', nombre: 'Cuadrito', ancho: 5, fondo: 5, cuantos: 9, lejos: 0.7,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    dibujo(p, 2, 4, azar() < 0.4 ? RAYADO : PAPEL, 1 + Math.floor(azar() * 2)); lados(p, 2, [2]);
    // Una chimenea con el humo dibujado.
    if (azar() < 0.5) { p.poner(k, 6, 3, NEGRA); p.poner(k, 7, 3, NEGRA); p.poner(k, 9, 3, AGUADA); }
    p.cama(-k, 1, 3, CAMA); p.poner(k, 1, 3, azar() < 0.5 ? ESTANTE : BARRIL); p.poner(k, 1, 1, MESA); p.poner(0, 3, 2, COLGANTE);
  },
};
const tira: Plano = {
  id: 'tira', nombre: 'Tira de familia', ancho: 5, fondo: 7, cuantos: 4, lejos: 0.55,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    dibujo(p, 2, 6, azar() < 0.5 ? RAYADO : PAPEL, 2); lados(p, 2, [2, 4]); for (const u of [-2, 2]) for (const h of [1, 2, 3]) p.poner(u, h, 3, NEGRA);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA); p.poner(k, 1, 2, MESA); p.poner(k, 1, 1, SILLA); p.poner(-k, 1, 1, ESTANTE); p.poner(0, 3, 3, COLGANTE);
  },
};
/** Arriba lleva un globo de historieta con tres puntos. */
const taberna: Plano = {
  id: 'taberna', nombre: 'El Globo Vacío', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.05, alto: 14,
  hacer(p) {
    dibujo(p, 3, 6, PAPEL, 1); lados(p, 3, [2, 4]); for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
    for (let h = 8; h <= 12; h++) for (let u = -4; u <= 4; u++) { const e = Math.abs(u) === 4, b = h === 8 || h === 12; if (e && b) continue; p.poner(u, h, 2, e || b ? NEGRA : h === 10 && u % 2 === 0 && Math.abs(u) < 3 ? NEGRA : PAPEL); }
    p.poner(-1, 7, 2, NEGRA); p.poner(-2, 7, 2, NEGRA); p.poner(-2, 6, 2, NEGRA);
    for (const u of [-2, -1, 0]) p.poner(u, 1, 4, MESA); p.marcar('barra', 0, 1, 4);
    for (const u of [-2, -1]) p.poner(u, 1, 5, BARRIL); p.poner(0, 1, 5, ESTANTE); p.poner(2, 1, 5, TINTERO);
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); }
    p.marcar('taberna', 0, 1, 2); for (const v of [2, 4]) p.poner(0, 3, v, COLGANTE);
  },
};
const imprenta: Plano = {
  id: 'imprenta', nombre: 'La imprenta', ancho: 7, fondo: 5, cuantos: 1, lejos: 0.3,
  hacer(p) {
    dibujo(p, 3, 4, RAYADO, 2); lados(p, 3, [2]); for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
    // Pilas de diarios, y dos rodillos que se tocan.
    p.poner(-1, 1, 3, MESA); p.marcar('imprenta', -1, 1, 3); p.poner(-2, 1, 3, NEGRA); p.poner(-2, 2, 3, AGUADA); p.poner(0, 1, 3, RAYADO); p.poner(-2, 1, 1, PAPEL); p.cama(2, 1, 3, CAMA); p.poner(2, 1, 1, ESTANTE); p.poner(0, 3, 2, COLGANTE); p.poner(0, 4, -1, ESTANDARTE);
  },
};
const goma: Plano = {
  id: 'correccion', nombre: 'La corrección', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.4,
  hacer(p) {
    dibujo(p, 2, 4, PAPEL, 1); lados(p, 2, [2]);
    p.poner(1, 1, 3, MESA); p.marcar('goma', 1, 1, 3); p.cama(-1, 1, 3, CAMA); for (const h of [1, 2]) p.poner(1, h, 1, ESTANTE); p.poner(-1, 1, 1, TINTERO); p.poner(0, 3, 2, COLGANTE);
    // Una esquina está a medio borrar.
    for (const [u, h, v] of [[2, 4, 4], [2, 4, 3], [2, 3, 4], [1, 4, 4]] as const) p.poner(u, h, v, AGUADA);
  },
};
const tinta: Plano = {
  id: 'tintero', nombre: 'La casa de la tinta', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.45,
  hacer(p) {
    dibujo(p, 2, 4, AGUADA, 2); lados(p, 2, [2]);
    p.poner(1, 1, 3, TINTERO); p.marcar('tinta', 1, 1, 3); p.cama(-1, 1, 3, CAMA); p.poner(1, 1, 1, BARRIL); p.poner(-1, 1, 1, NEGRA); p.poner(0, 3, 2, COLGANTE);
    // Se le volcó un frasco en la fachada.
    for (const [u, h] of [[-2, 3], [-2, 2], [-1, 3], [2, 3]] as const) p.poner(u, h, 0, NEGRA);
  },
};
/** Un lápiz parado. `r` es el medio ancho. */
function lapiz(p: Pincel, u: number, v: number, h0: number, h1: number, hueco: boolean): void {
  for (let h = h0; h <= h1; h++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) p.poner(u + a, h, v + b, a && b ? NEGRA : !a && !b && hueco ? '' : h > h1 - 2 ? AGUADA : (h - h0) % 6 === 5 ? NEGRA : PAPEL);
  // La madera afilada y la mina.
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(a) + Math.abs(b) < 2) for (const h of [1, 2]) p.poner(u + a, h1 + h, v + b, RAYADO);
  p.poner(u, h1 + 3, v, RAYADO); p.poner(u, h1 + 4, v, NEGRA); p.poner(u, h1 + 5, v, NEGRA);
}
const torre: Plano = {
  id: 'lapiz', nombre: 'El lápiz', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.75, alto: 20,
  hacer(p) {
    for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) { p.poner(u, 0, v, Math.abs(u) === 2 || v % 4 === 0 ? NEGRA : PAPEL); for (let h = 1; h <= 15; h++) p.poner(u, h, v, ''); }
    lapiz(p, 0, 2, 1, 14, false); p.poner(-2, 1, 0, TINTERO); p.poner(2, 1, 0, FAROL); p.marcar('lapiz', 0, 1, 0);
  },
};

/** El castillo que se dibujó en una tarde: dos lápices de torre y un libro abierto de techo. */
const castillo = (ancho: number): Plano => ({
  id: 'castillo', nombre: 'El castillo de memoria', ancho, fondo: 9, cuantos: 1, lejos: 0, alto: 21,
  hacer(p) {
    const W = (ancho - 1) / 2, D = 8, PISO = 6;
    caja(p, -W, W, 0, PISO, 0, D, PAPEL);
    for (let v = 1; v < D; v++) for (let u = -W + 1; u < W; u++) p.poner(u, 0, v, (u + v) & 1 ? RAYADO : PAPEL);
    // La fachada, partida en cuadros como una página.
    for (const u of [-2, 2]) for (let h = 1; h < PISO; h++) p.poner(u, h, 0, NEGRA); for (let u = -2; u <= 2; u++) p.poner(u, 4, 0, NEGRA);
    p.caja(-1, 1, 1, 3, 0, 0, ''); p.poner(0, 5, 0, FAROL); p.poner(0, PISO, -1, ESTANDARTE);
    for (const v of [2, 4, 6]) for (const u of [-W, W]) for (const h of [3, 4]) p.poner(u, h, v, h === 3 ? VENTANA : NEGRA);
    // El libro: las hojas suben desde el lomo y se aplanan. Por la escalera se sale del lado izquierdo del lomo.
    for (let v = 1; v < D - 1; v++) for (let u = -W + 1; u < W; u++) { const a = Math.abs(u), h = a > W - 3 ? 2 : 0; for (let k = 1; k <= h; k++) p.poner(u, PISO + k, v, k === h ? (v % 2 ? PAPEL : RAYADO) : PAPEL); if (a === W - 1) p.poner(u, PISO + 3, v, NEGRA); }
    for (let v = 1; v < D; v++) p.poner(0, PISO, v, NEGRA);
    for (let u = -W + 4; u < W - 3; u++) { p.poner(u, PISO + 1, 0, NEGRA); p.poner(u, PISO + 1, D, NEGRA); }
    // Los dos lápices del frente. El izquierdo salió un poco más corto.
    for (const s of [-1, 1]) { lapiz(p, s * (W - 1), 1, 0, s < 0 ? 13 : 15, false); }
    for (let u = -3; u <= 3; u++) if (Math.abs(u) % 2) p.poner(u, PISO + 2, 0, NEGRA);
    // Adentro.
    p.poner(0, 1, 5, 'ciudades:trono'); p.marcar('tablero', 0, 1, 5); p.marcar('sala', 0, 1, 2); for (const u of [-1, 1]) p.poner(u, 1, 5, u < 0 ? TINTERO : MESA);
    for (const h of [1, 2, 3]) for (const u of [-3, 3]) p.poner(u, h, 3, h < 3 ? ESTANTE : FAROL);
    for (const v of [3, 5]) p.poner(0, PISO - 1, v, COLGANTE);
    p.cama(-(W - 1), 1, 4, CAMA); p.cama(W - 1, 1, 4, CAMA);
    tramo(p, -4, 0, D - 1, PISO, ESCALON, PAPEL); p.poner(2, PISO + 1, D - 1, ''); p.poner(2, PISO + 2, D - 1, ''); p.marcar('mirador', 1, PISO + 1, 4);
  },
});
export const SALONES = [castillo(13), castillo(11)];
export const PLANOS = [taberna, imprenta, goma, tinta, torre, { ...tira, cuantos: 1 }, { ...chica, cuantos: 2 }, { ...tira, cuantos: 3 }, chica];

/** Un tintero gigante, con una pluma que quedó apoyada a mitad de una palabra. */
export function plaza(p: Pincel): void {
  for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const d = Math.hypot(u, v); if (d < 4.4) p.poner(u, 0, v, d > 3.4 ? NEGRA : PAPEL); }
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { p.poner(u, 1, v, NEGRA); p.poner(u, 2, v, u || v !== -1 ? NEGRA : PAPEL); p.poner(u, 3, v, u && v ? '' : NEGRA); if (u || v) p.poner(u, 4, v, u && v ? '' : AGUADA); }
  // La pluma: el cañón gris y las barbas de papel, con cortes.
  for (let k = 0; k <= 8; k++) { const u = k >> 1, h = 4 + k; p.poner(u, h, 0, AGUADA); if (k > 2) { p.poner(u + 1, h, 0, k === 5 ? NEGRA : PAPEL); if (k < 8) p.poner(u - 1, h, 0, k === 6 ? NEGRA : PAPEL); if (k > 3 && k < 7) p.poner(u + 2, h, 0, NEGRA); } }
  p.poner(5, 13, 0, NEGRA); p.poner(4, 13, 0, PAPEL);
  p.marcar('corazon', 0, 1, 3);
  for (const s of [-1, 1]) p.poner(s * 4, 1, -4, s < 0 ? BARRIL : TINTERO);
  for (const v of [0, 2]) p.poner(5, 1, v, 'vecindad:banco');
}
/** Un árbol de dibujo, y en el primero un tintero. */
export function patio(p: Pincel, azar: Azar): void {
  p.marcar('patio', 0, 1, 0);
  if ((p.o.lugares.patio?.length ?? 0) < 2) { p.poner(0, 1, 0, TINTERO); return; }
  const alto = 3 + Math.floor(azar() * 3);
  for (let h = 1; h <= alto; h++) p.poner(0, h, 0, NEGRA);
  // La copa es una bola de papel con sólo las puntas marcadas.
  p.caja(-1, 1, alto + 1, alto + 3, -1, 1, PAPEL); for (const h of [alto + 1, alto + 3]) for (const u of [-1, 1]) for (const v of [-1, 1]) p.poner(u, h, v, h > alto + 1 ? '' : NEGRA);
  p.poner(0, alto + 2, -1, AGUADA);
}
