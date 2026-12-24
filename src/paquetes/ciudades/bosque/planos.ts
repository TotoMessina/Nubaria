import { CAMA, chimenea, PUERTA, punta } from '../partes';
import type { Pincel } from '../pincel';
import type { Plano } from '../tipos';
import * as B from './bloques';

const HOGAR = 'muebles:hogar', MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', MACETA = 'muebles:maceta', ALFOMBRA = 'muebles:alfombra', BARRIL = 'vecindad:barril', TRONCO = 'base:tronco', TABLA = 'base:tabla';
/** Alto de las paredes. */
const H = 3;

/** ¿Esa celda es de la casa redonda? `u` y `v` van desde el medio. */
const redonda = (W: number) => (u: number, v: number): boolean => Math.abs(u) <= W && Math.abs(v) <= W && Math.abs(u) + Math.abs(v) <= W + Math.ceil(W / 2);
/** Todas las celdas de adentro, y si son pared. */
function* celdas(W: number): Generator<[u: number, v: number, pared: boolean]> {
  const es = redonda(W);
  for (let v = -W; v <= W; v++) for (let u = -W; u <= W; u++) if (es(u, v)) yield [u, v, !es(u + 1, v) || !es(u - 1, v) || !es(u, v + 1) || !es(u, v - 1)];
}
interface Forma { muro?: string; /** Sin paredes, sólo postes. */ abierta?: true; /** Un segundo techo más chico encima, con aire entre los dos. */ doble?: true; techo?: string; teja?: string; remate?: string }

/** Casa redonda sobre su tablado, con el techo en punta. Devuelve la altura de la punta. */
function nido(p: Pincel, W: number, f: Forma = {}): number {
  const { muro = B.TABLILLA, techo = B.TECHO, teja = B.TEJA, remate } = f;
  for (const [u, v, pared] of celdas(W)) for (let h = 1; h <= H; h++) {
    const poste = pared && Math.abs(u) + Math.abs(v) === W + Math.ceil(W / 2) && Math.abs(u) >= W - 1 && Math.abs(v) >= Math.floor(W / 2);
    p.poner(u, h, v + W, !pared ? '' : poste ? TRONCO : f.abierta ? '' : h === 1 ? TABLA : muro);
  }
  // Las esquinas de afuera sostienen el alero.
  punta(p, W + 1, H + 1, W, techo, teja, remate);
  let alta = H + W + 2;
  if (f.doble) {
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) for (let h = alta - 1; h <= alta + 1; h++) p.poner(u, h, W + v, u && v ? TRONCO : u || v ? (h === alta + 1 ? muro : VENTANA) : teja);
    punta(p, 2, alta + 2, W, techo, teja, remate);
    alta += 4;
  }
  if (!f.abierta) { p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, ''); }
  for (const u of [-W, W]) p.poner(u, H, -1, B.FAROL);
  return alta;
}
const ventanas = (p: Pincel, W: number) => { for (const u of [-W, W]) p.poner(u, 2, W, VENTANA); };
/** Fuego contra una pared, con el caño que sale por el techo. */
const fuego = (p: Pincel, u: number, v: number, W: number) => { p.poner(u, 1, v, HOGAR); chimenea(p, u, v, H + 1 + W, 'base:ladrillo'); };
const MIEL = { techo: 'formas:techo-madera', teja: TABLA, remate: 'formas:losa-madera' } as const;

const casa: Plano = {
  id: 'nido', nombre: 'Nido', ancho: 5, fondo: 5, cuantos: 8, lejos: 0.7,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1, estilo = azar();
    nido(p, 2, estilo < 0.3 ? MIEL : estilo < 0.55 ? { muro: 'base:tronco' } : {});
    ventanas(p, 2);
    for (const u of [-1, 1]) p.cama(u, 1, 3, CAMA);
    p.poner(0, 1, 3, ESTANTE); p.poner(k, 1, 1, MESA); p.poner(-k, 1, 1, azar() < 0.5 ? MACETA : BARRIL);
    p.poner(0, 1, 2, ALFOMBRA); p.poner(0, 3, 2, B.FAROL);
  },
};
const familia: Plano = {
  id: 'nido-grande', nombre: 'Nido de familia', ancho: 7, fondo: 7, cuantos: 3, lejos: 0.6,
  hacer(p, azar) {
    nido(p, 3, azar() < 0.4 ? MIEL : {});
    ventanas(p, 3);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    fuego(p, 2, 3, 3);
    p.poner(-2, 1, 3, MESA); p.poner(-2, 1, 2, SILLA); p.poner(1, 1, 1, MACETA);
    p.poner(0, 1, 3, ALFOMBRA); p.poner(0, 3, 3, B.FAROL);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'La Bellota Tibia', ancho: 9, fondo: 9, cuantos: 1, lejos: 0.1, alto: 15,
  hacer(p) {
    nido(p, 4, { ...MIEL, doble: true });
    ventanas(p, 4);
    for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
    for (const u of [-1, 0, 1]) p.poner(u, 1, 6, MESA);
    for (const u of [-1, 1]) p.poner(u, 1, 7, BARRIL);
    p.poner(0, 1, 7, ESTANTE); p.marcar('barra', 0, 1, 6);
    fuego(p, 3, 4, 4);
    for (const [u, v] of [[-3, 4], [-2, 2], [2, 2]] as const) { p.poner(u, 1, v, MESA); p.poner(u, 1, v + 1, SILLA); }
    p.cama(3, 1, 5, CAMA);
    p.poner(0, 1, 4, ALFOMBRA); p.marcar('taberna', 0, 1, 3);
    for (const u of [-1, 1]) p.poner(u, 3, 4, B.FAROL);
    for (const u of [-1, 1]) p.poner(u, 3, -1, B.ESTANDARTE);
  },
};
const consejo: Plano = {
  id: 'consejo', nombre: 'La Ronda', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.2, alto: 14,
  hacer(p) {
    nido(p, 3, { abierta: true, doble: true });
    p.poner(0, 1, 3, 'vecindad:brasero'); p.marcar('consejo', 0, 1, 3);
    for (const [u, v] of [[-2, 2], [-2, 4], [2, 2], [2, 4], [0, 5]] as const) p.poner(u, 1, v, SILLA);
    for (const u of [-1, 1]) p.poner(u, 3, 4, B.FAROL);
  },
};
const memoria: Plano = {
  id: 'anillos', nombre: 'Casa de los Anillos', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.3, alto: 14,
  hacer(p) {
    nido(p, 3, { doble: true });
    ventanas(p, 3);
    p.poner(0, 1, 3, B.ANILLOS); p.marcar('anillos', 0, 1, 3);
    for (const u of [-1, 0]) for (const h of [1, 2]) p.poner(u, h, 5, ESTANTE);
    p.poner(-2, 1, 3, ESTANTE); p.cama(1, 1, 5, CAMA);
    for (const u of [-1, 1]) p.poner(u, 3, 3, B.FAROL);
    p.poner(1, 3, -1, B.ESTANDARTE);
  },
};
const botica: Plano = {
  id: 'botica', nombre: 'La botica', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.3,
  hacer(p) {
    nido(p, 3);
    ventanas(p, 3);
    p.poner(0, 1, 4, B.HIERBAS); p.marcar('hierbas', 0, 1, 4);
    p.poner(-1, 1, 5, ESTANTE); p.cama(1, 1, 5, CAMA);
    for (const [u, v] of [[-2, 2], [-2, 3], [2, 2]] as const) p.poner(u, 1, v, MACETA);
    p.poner(2, 1, 3, MESA);
    for (const u of [-2, 2]) p.poner(u, 3, 3, B.LIANA);
    p.poner(0, 3, 2, B.FAROL);
  },
};
const taller: Plano = {
  id: 'taller', nombre: 'El taller de arcos', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.4,
  hacer(p) {
    nido(p, 3, { ...MIEL, muro: 'base:tronco' });
    // El frente abierto: las virutas tienen que volar.
    for (const u of [-1, 0, 1]) for (const h of [1, 2]) p.poner(u, h, 0, '');
    p.poner(0, 1, 3, B.TALLA); p.marcar('talla', 0, 1, 3);
    p.poner(-2, 1, 2, TRONCO); p.poner(-2, 1, 3, TRONCO); p.poner(2, 1, 3, BARRIL);
    p.cama(1, 1, 5, CAMA); p.poner(-1, 1, 5, MESA);
    p.poner(0, 3, 3, B.FAROL);
  },
};
const telar: Plano = {
  id: 'telar', nombre: 'El telar de sogas', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.5,
  hacer(p) {
    nido(p, 3);
    ventanas(p, 3);
    p.poner(-1, 1, 5, 'ciudades:telar'); p.marcar('telar', -1, 1, 5);
    p.cama(1, 1, 5, CAMA);
    p.poner(2, 1, 3, B.PANO); p.poner(2, 1, 2, 'base:nubita'); p.poner(-2, 1, 3, BARRIL);
    p.poner(0, 3, 3, B.FAROL); p.poner(1, 3, -1, B.ESTANDARTE);
  },
};
const panales: Plano = {
  id: 'panales', nombre: 'Los panales', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.8,
  hacer(p) {
    nido(p, 2, { ...MIEL, abierta: true });
    for (const u of [-1, 1]) p.poner(u, 1, 3, B.PANAL);
    p.poner(0, 1, 3, B.PANAL); p.marcar('panal', 0, 1, 3);
    p.poner(0, 3, 2, B.LIANA);
  },
};
const vivero: Plano = {
  id: 'vivero', nombre: 'El vivero', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.6,
  hacer(p) {
    nido(p, 3, { abierta: true });
    for (const v of [2, 3, 4]) for (const u of [-2, 2]) p.poner(u, 1, v, MACETA);
    for (const u of [-1, 0, 1]) p.poner(u, 1, 5, 'base:musgo');
    p.poner(0, 1, 3, 'vecindad:barril'); p.marcar('vivero', 0, 1, 3);
    for (const u of [-1, 1]) p.poner(u, 3, 3, B.LIANA);
  },
};
export const PLANOS: readonly Plano[] = [memoria, taberna, consejo, botica, { ...casa, cuantos: 2 }, taller, { ...familia, cuantos: 1 }, vivero, telar, panales];
/** Lo que se agrega mientras quede lugar. */
export const RELLENO: readonly Plano[] = [casa, familia];
