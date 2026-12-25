import { CAMA, chimenea, PUERTA } from '../partes';
import type { Pincel } from '../pincel';
import type { Azar, Plano } from '../tipos';
import * as B from './bloques';

const HOGAR = 'muebles:hogar', MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', MACETA = 'muebles:maceta', ALFOMBRA = 'muebles:alfombra', BARRIL = 'vecindad:barril', TALLO = 'hongos:tallo', LAMINA = 'hongos:laminilla';
/** Alto de las paredes. */
const H = 3;

/** Una cúpula: cáscara de color arriba y láminas abajo. `u`, `h` y `v` son el medio de su base. */
export function sombrero(p: Pincel, u: number, h: number, v: number, R: number, alto: number, color: string, libre: (u: number, h: number, v: number) => boolean = () => true): void {
  const curva = (d: number, r: number, a: number) => (d >= r ? 0 : a * Math.sqrt(1 - (d / r) ** 2)), L = Math.ceil(R);
  const pone = (a: number, k: number, b: number, id: string) => { if (libre(a, k, b)) p.poner(a, k, b, id); };
  for (let b = -L; b <= L; b++) for (let a = -L; a <= L; a++) {
    const d = Math.hypot(a, b);
    if (d > R) continue;
    const y = curva(d, R + 0.35, alto), lleno = Math.floor(y), hueco = Math.floor(curva(d, R - 1.4, alto - 1.4));
    pone(u + a, h, v + b, d > R - 1 ? color : LAMINA);
    for (let k = 1; k <= lleno; k++) if (k <= hueco) pone(u + a, h + k, v + b, ''); else pone(u + a, h + k, v + b, color);
    if (y - lleno >= 0.5) pone(u + a, h + lleno + 1, v + b, `${color}-losa`);
  }
  // Las pintas claras: puntos en los chicos y manchas en los grandes, repartidos en espiral.
  const base = p.o.num(color), mancha = R > 8 ? [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]] : [[0, 0]];
  if (R > 3) for (let i = 0, n = Math.round(R * 1.7); i < n; i++) {
    const g = i * 2.4 + R, r = Math.sqrt((i + 0.6) / n) * (R - 0.6);
    for (const [x, z] of mancha) {
      const a = Math.round(Math.cos(g) * r) + x!, b = Math.round(Math.sin(g) * r) + z!;
      for (let k = Math.ceil(alto) + 1; k >= 0; k--) { const q = p.hay(u + a, h + k, v + b); if (q === base) { p.poner(u + a, h + k, v + b, B.PINTA); break; } if (q === p.o.num(`${color}-losa`)) { p.poner(u + a, h + k, v + b, `${B.PINTA}-losa`); break; } if (q) break; }
    }
  }
}

/** ¿Esa celda es de la casa redonda? `u` y `v` van desde el medio. */
const redonda = (W: number) => (u: number, v: number): boolean => Math.abs(u) <= W && Math.abs(v) <= W && Math.abs(u) + Math.abs(v) <= W + Math.ceil(W / 2);
/** Una casa adentro de un hongo: el pie son las paredes y el sombrero, el techo. */
function seta(p: Pincel, W: number, color: string, alto: number, abierta = false): void {
  const es = redonda(W);
  for (let v = -W; v <= W; v++) for (let u = -W; u <= W; u++) {
    if (!es(u, v)) continue;
    const pared = !es(u + 1, v) || !es(u - 1, v) || !es(u, v + 1) || !es(u, v - 1), poste = pared && Math.abs(u) + Math.abs(v) === W + Math.ceil(W / 2);
    p.poner(u, 0, v + W, pared ? TALLO : B.BALDOSA);
    for (let h = 1; h <= H; h++) p.poner(u, h, v + W, !pared ? '' : poste ? TALLO : abierta ? '' : B.PARED);
  }
  sombrero(p, 0, H + 1, W, W + 2.2, alto, color);
  if (!abierta) { p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, ''); }
  for (const u of [-W, W]) p.poner(u, H, 0, B.FAROL);
}
const TINTES = Object.values(B.SOMBREROS), alguno = (azar: Azar) => TINTES[Math.floor(azar() * TINTES.length)]!;
const ventanas = (p: Pincel, W: number) => { for (const u of [-W, W]) p.poner(u, 2, W, VENTANA); };
const fuego = (p: Pincel, u: number, v: number, hasta: number) => { p.poner(u, 1, v, HOGAR); chimenea(p, u, v, hasta, 'base:ladrillo'); };

/* ---- Arriba ---- */
const casa: Plano = {
  id: 'seta', nombre: 'Casa de seta', ancho: 5, fondo: 5, cuantos: 3, lejos: 0.5,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    seta(p, 2, alguno(azar), 3.2 + azar());
    ventanas(p, 2);
    for (const u of [-1, 1]) p.cama(u, 1, 3, CAMA);
    p.poner(0, 1, 3, ESTANTE); p.poner(k, 1, 1, MESA); p.poner(-k, 1, 1, azar() < 0.5 ? MACETA : BARRIL);
    p.poner(0, 1, 2, ALFOMBRA); p.poner(0, 3, 2, B.FAROL);
  },
};
const familia: Plano = {
  id: 'seta-grande', nombre: 'Casa de familia', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.6,
  hacer(p, azar) {
    seta(p, 3, alguno(azar), 3.8 + azar());
    ventanas(p, 3);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    fuego(p, 2, 3, 9);
    p.poner(-2, 1, 3, MESA); p.poner(-2, 1, 2, SILLA); p.poner(1, 1, 1, MACETA);
    p.poner(0, 1, 3, ALFOMBRA); p.poner(0, 3, 3, B.FAROL);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'El Sombrero Viejo', ancho: 9, fondo: 9, cuantos: 1, lejos: 0.1,
  hacer(p) {
    seta(p, 4, B.SOMBREROS.rojo, 5.2);
    ventanas(p, 4);
    for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
    for (const u of [-1, 0, 1]) p.poner(u, 1, 6, MESA);
    for (const u of [-1, 1]) p.poner(u, 1, 7, BARRIL);
    p.poner(0, 1, 7, ESTANTE); p.marcar('barra', 0, 1, 6);
    fuego(p, 3, 4, 10);
    for (const [u, v] of [[-3, 4], [-2, 2], [2, 2]] as const) { p.poner(u, 1, v, MESA); p.poner(u, 1, v + 1, SILLA); }
    p.cama(3, 1, 5, CAMA);
    p.poner(0, 1, 4, ALFOMBRA); p.marcar('taberna', 0, 1, 3);
    for (const u of [-1, 1]) { p.poner(u, 3, 4, B.FAROL); p.poner(u, 3, -1, B.ESTANDARTE); }
  },
};
const tintoreria: Plano = {
  id: 'tintoreria', nombre: 'La tintorería', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.4,
  hacer(p) {
    seta(p, 3, B.SOMBREROS.violeta, 4);
    ventanas(p, 3);
    p.poner(-1, 1, 4, B.TINA); p.marcar('tina', -1, 1, 4); p.poner(-2, 1, 2, B.TINA);
    p.poner(2, 1, 3, ESTANTE); p.poner(2, 1, 2, 'base:nubita'); p.cama(1, 1, 5, CAMA);
    p.poner(0, 3, 3, B.FAROL); p.poner(1, 3, -1, B.ESTANDARTE);
  },
};
const destileria: Plano = {
  id: 'destileria', nombre: 'La casa del rocío', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.5,
  hacer(p) {
    seta(p, 3, B.SOMBREROS.verde, 4.4);
    ventanas(p, 3);
    p.poner(-1, 1, 4, B.ALAMBIQUE); p.marcar('alambique', -1, 1, 4);
    p.poner(-2, 1, 3, BARRIL); p.poner(2, 1, 3, MESA); p.poner(2, 1, 2, MACETA); p.cama(1, 1, 5, CAMA);
    p.poner(0, 3, 3, B.FAROL);
  },
};
export const ARRIBA: readonly Plano[] = [taberna, { ...casa, cuantos: 2 }, tintoreria, familia, destileria, casa];

/* ---- Abajo: cuartos cavados, de siete por seis con las paredes ---- */
export const ANCHO = 7, HONDO = 6;
/** El hueco del cuarto, con las esquinas redondeadas. */
function cuarto(p: Pincel, cerrado = false): void {
  for (let v = 0; v < HONDO; v++) for (let u = -3; u <= 3; u++) {
    const pared = Math.abs(u) === 3 || !v || v === HONDO - 1, esquina = Math.abs(u) === 2 && (v === 1 || v === HONDO - 2);
    for (let h = 0; h <= 4; h++) p.poner(u, h, v, !h ? (pared ? B.MURO : B.BALDOSA) : pared || h === 4 ? B.MURO : esquina ? (h === 3 ? B.MURO : '') : '');
  }
  for (const u of [-1, 1]) for (const h of [1, 2, 3]) p.poner(u, h, 0, TALLO);
  p.poner(0, 3, 0, TALLO);
  for (const h of [1, 2]) p.poner(0, h, 0, cerrado ? B.CERA : h === 1 ? PUERTA : '');
  if (!cerrado) p.poner(0, 3, 2, B.FAROL);
}
const respiradero: Plano = {
  id: 'respiradero', nombre: 'El respiradero', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) {
    cuarto(p, true);
    p.marcar('cera', 0, 1, 0);
    p.poner(0, 1, 3, B.SOPLO); p.marcar('soplo', 0, 1, 3);
    for (const [u, v] of [[-2, 3], [2, 2], [-1, 4], [2, 4]] as const) p.poner(u, 1, v, B.DORMIDO);
    for (const u of [-2, 2]) p.poner(u, 0, 3, 'base:pizarra');
  },
};
const archivo: Plano = {
  id: 'archivo', nombre: 'La sala del cuaderno', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) {
    cuarto(p);
    p.poner(0, 1, 3, B.CUADERNO); p.marcar('cuaderno', 0, 1, 3);
    for (const h of [1, 2]) for (const u of [-1, 0]) p.poner(u, h, 4, ESTANTE);
    p.cama(2, 1, 3, CAMA); p.poner(-2, 1, 2, ESTANTE); p.poner(-2, 1, 3, MESA); p.poner(0, 1, 1, ALFOMBRA);
  },
};
const taller: Plano = {
  id: 'taller', nombre: 'El taller de tambores', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) {
    cuarto(p);
    p.poner(0, 1, 3, B.TAMBORCITO); p.marcar('taller', 0, 1, 3); p.poner(-1, 1, 4, B.TAMBORCITO);
    p.poner(-2, 1, 2, TALLO); p.poner(-2, 1, 3, 'base:tronco'); p.cama(2, 1, 3, CAMA); p.poner(1, 1, 4, MESA);
  },
};
const criadero: Plano = {
  id: 'criadero', nombre: 'El criadero', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) {
    cuarto(p);
    for (const [u, v] of [[-2, 2], [-2, 3], [2, 2], [-1, 4], [0, 4]] as const) p.poner(u, 1, v, B.CULTIVO);
    p.marcar('cultivo', -1, 1, 4);
    p.cama(2, 1, 3, CAMA); p.poner(1, 1, 4, B.DORMIDO);
  },
};
const bodega: Plano = {
  id: 'bodega', nombre: 'La bodega', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) {
    cuarto(p);
    for (const [u, v] of [[-2, 2], [-2, 3], [-1, 4], [0, 4], [1, 4]] as const) p.poner(u, 1, v, BARRIL);
    p.poner(0, 2, 4, BARRIL); p.marcar('bodega', 0, 1, 4);
    p.cama(2, 1, 3, CAMA); p.poner(2, 1, 2, MESA);
  },
};
const dormitorio: Plano = {
  id: 'dormitorio', nombre: 'El dormitorio de abajo', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) {
    cuarto(p);
    for (const [u, v] of [[-2, 2], [2, 2], [-1, 4], [1, 4]] as const) p.cama(u, 1, v, CAMA);
    p.poner(0, 1, 4, ESTANTE); p.poner(0, 1, 2, ALFOMBRA);
  },
};
export const ABAJO: readonly Plano[] = [respiradero, archivo, criadero, taller, dormitorio, bodega, dormitorio, dormitorio];
