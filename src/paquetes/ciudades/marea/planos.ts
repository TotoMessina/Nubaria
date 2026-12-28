import { CAMA, PUERTA, tramo } from '../partes';
import type { Pincel } from '../pincel';
import type { Azar, Paleta, Plano } from '../tipos';
import { ANCLA, ESTANDARTE, RED, TABLA } from './bloques';

const PALMA = 'palmares:tronco', HOJAS = 'palmares:hojas', ARENA = 'palmares:arena', CORAL = 'palmares:coral', DORADO = 'palmares:coral-dorado', OSCURA = 'ciudades:tablon', CLARA = 'base:tabla', VELA = 'base:nubita', HIERRO = 'ciudades:viga-hierro', ESCALON = 'formas:escalera-madera', LOSA = 'formas:losa-madera', FAROL = 'base:lampara';
const MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', ALFOMBRA = 'muebles:alfombra', COLGANTE = 'muebles:farol-colgante', BARRIL = 'vecindad:barril';
export const PALETA: Paleta = { calle: [CLARA, ARENA], muralla: PALMA, almena: PALMA, poste: PALMA, techo: 'formas:techo-madera', losa: LOSA, teja: TABLA, farol: FAROL, escalera: ESCALON, estandarte: ESTANDARTE };

/** Una casa con un casco dado vuelta de techo. Devuelve a qué altura cuelga un farol. */
function barraca(p: Pincel, W: number, D: number, muro: string, casco: string): number {
  const H = 3, R = W + 1, alto = (u: number) => (Math.abs(u) > W ? H : H + Math.round(R * Math.sqrt(1 - (Math.abs(u) / (R + 0.4)) ** 2)));
  for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) {
    const lado = Math.abs(u) === W, punta = v === 0 || v === D, t = alto(u);
    p.poner(u, 0, v, lado || punta ? PALMA : CLARA);
    for (let h = 1; h <= H; h++) p.poner(u, h, v, lado && punta ? PALMA : lado || punta ? muro : '');
    for (let h = H + 1; h <= t; h++) p.poner(u, h, v, h > alto(Math.abs(u) + 1) || h === t ? casco : punta ? muro : '');
  }
  // La quilla, y las dos puntas del casco asomadas.
  const q = alto(0) + 1;
  for (let v = -1; v <= D + 1; v++) for (let u = -(W - 1); u <= W - 1; u++) { const fuera = v < 0 || v > D; if (!u && !(fuera && p.hay(0, q, v))) p.poner(0, q, v, PALMA); if (fuera && !p.hay(u, alto(u), v)) p.poner(u, alto(u), v, casco); }
  p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, '');
  return q - 2;
}
const lados = (p: Pincel, W: number, vs: readonly number[]) => { for (const v of vs) for (const u of [-W, W]) p.poner(u, 2, v, VENTANA); };

const chica: Plano = {
  id: 'barraca', nombre: 'Barraca', ancho: 5, fondo: 5, cuantos: 9, lejos: 0.7,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1, claro = azar() < 0.5, h = barraca(p, 2, 4, claro ? CLARA : TABLA, claro ? TABLA : OSCURA);
    lados(p, 2, [2]); p.cama(-k, 1, 3, CAMA); p.poner(k, 1, 3, azar() < 0.5 ? BARRIL : ESTANTE); p.poner(k, 1, 1, RED); p.poner(0, 1, 2, ALFOMBRA); p.poner(0, h, 2, COLGANTE);
  },
};
const larga: Plano = {
  id: 'barraca-larga', nombre: 'Barraca de familia', ancho: 5, fondo: 7, cuantos: 4, lejos: 0.55,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1, claro = azar() < 0.5, h = barraca(p, 2, 6, claro ? CLARA : TABLA, claro ? TABLA : OSCURA);
    lados(p, 2, [2, 4]); for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    p.poner(k, 1, 2, MESA); p.poner(k, 1, 1, SILLA); p.poner(-k, 1, 1, BARRIL); p.poner(0, 1, 3, ALFOMBRA); p.poner(0, h, 3, COLGANTE);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'El Loro Ausente', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.05,
  hacer(p) {
    const h = barraca(p, 3, 6, TABLA, OSCURA);
    lados(p, 3, [2, 4]); for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA); p.poner(0, 4, -1, ESTANDARTE);
    for (const u of [-2, -1, 0]) p.poner(u, 1, 4, MESA); p.marcar('barra', 0, 1, 4);
    for (const u of [-2, -1]) p.poner(u, 1, 5, BARRIL); p.poner(0, 1, 5, ESTANTE); p.poner(2, 1, 5, 'muebles:globo');
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); }
    p.poner(0, 1, 2, ALFOMBRA); p.marcar('taberna', 0, 1, 2); for (const v of [2, 4]) p.poner(0, h, v, COLGANTE);
  },
};
const redes: Plano = {
  id: 'redes', nombre: 'La casa de las redes', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.4,
  hacer(p) {
    const h = barraca(p, 2, 4, CLARA, OSCURA);
    lados(p, 2, [2]); p.poner(1, 1, 3, 'ciudades:telar'); p.marcar('redes', 1, 1, 3); p.cama(-1, 1, 3, CAMA); p.poner(1, 1, 1, RED); p.poner(-1, 1, 1, RED); p.poner(0, h, 2, COLGANTE);
  },
};
const perlas: Plano = {
  id: 'perlas', nombre: 'La casa del coral', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.35,
  hacer(p) {
    const h = barraca(p, 2, 4, CORAL, TABLA);
    lados(p, 2, [2]); p.poner(1, 1, 3, MESA); p.marcar('perlas', 1, 1, 3); p.cama(-1, 1, 3, CAMA); p.poner(1, 1, 1, DORADO); p.poner(-1, 1, 1, ESTANTE); p.poner(0, h, 2, COLGANTE);
  },
};
/** Un galpón abierto con un bote a medio hacer: las costillas y la quilla. */
const astillero: Plano = {
  id: 'astillero', nombre: 'El astillero', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.5, alto: 7,
  hacer(p) {
    for (let v = 0; v <= 6; v++) for (let u = -3; u <= 3; u++) { p.poner(u, 0, v, (u + v) % 3 ? ARENA : CLARA); for (let h = 1; h <= 5; h++) p.poner(u, h, v, Math.abs(u) === 3 && v % 3 === 0 ? PALMA : ''); p.poner(u, 6, v, v % 3 === 0 || Math.abs(u) === 3 ? PALMA : HOJAS); }
    for (let v = 2; v <= 5; v++) p.poner(0, 1, v, PALMA);
    for (const v of [2, 4]) for (const s of [-1, 1]) { p.poner(s, 1, v, OSCURA); p.poner(s * 2, 2, v, OSCURA); p.poner(s * 2, 3, v, OSCURA); }
    for (const h of [2, 3]) p.poner(0, h, 5, PALMA);
    p.poner(-2, 1, 0, 'ciudades:talla'); p.marcar('astillero', -2, 1, 0); p.poner(2, 1, 0, BARRIL); p.poner(2, 1, 6, RED); p.poner(0, 5, 3, COLGANTE);
  },
};
/** Cuatro palmeras derechas con una canasta de vigía arriba y un farol. */
const torre: Plano = {
  id: 'torre', nombre: 'La torre del vigía', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.75, alto: 15,
  hacer(p) {
    for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) { const e = Math.abs(u) === 2 && v % 4 === 0, borde = Math.abs(u) === 2 || v % 4 === 0; p.poner(u, 0, v, e ? PALMA : ARENA); for (let h = 1; h <= 8; h++) p.poner(u, h, v, e || (borde && h === 5) ? PALMA : ''); p.poner(u, 9, v, CLARA); if (borde) p.poner(u, 10, v, e ? PALMA : TABLA); if (e) for (const h of [11, 12]) p.poner(u, h, v, PALMA); p.poner(u, 13, v, HOJAS); if (!borde) p.poner(u, 14, v, HOJAS); }
    p.poner(0, 15, 2, PALMA); p.poner(0, 10, 2, FAROL); for (let h = 5; h <= 8; h++) p.poner(0, h, 2, PALMA);
    p.poner(0, 7, 1, ESTANDARTE); p.poner(-1, 1, 3, BARRIL); p.poner(1, 1, 3, MESA); p.marcar('torre', 1, 1, 3);
  },
};

/** Un galeón varado de costado. Se entra por el agujero del casco, y por adentro se sube a la cubierta. */
const galeon = (ancho: number): Plano => ({
  id: 'galeon', nombre: 'La Desvelada', ancho, fondo: 9, cuantos: 1, lejos: 0, alto: 21,
  hacer(p) {
    const W = (ancho - 1) / 2, D = 8, M = 4, PISO = 6, proa = W > 5 ? [1, 2, 3, 3] : [1, 2, 3];
    const medio = (u: number) => (u < -W || u > W ? -1 : proa[u + W] ?? M);
    const casco = (h: number) => (h < 1 ? HIERRO : h < 3 ? OSCURA : h === 3 ? TABLA : h === PISO ? PALMA : CLARA);
    for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) {
      const d = Math.abs(v - M), borde = d === medio(u) || d > medio(u - 1) || u === W;
      if (d > medio(u)) { p.poner(u, 0, v, ARENA); for (let h = 1; h <= PISO + 5; h++) p.poner(u, h, v, ''); continue; }
      for (let h = 0; h <= PISO; h++) p.poner(u, h, v, borde ? casco(h) : h && h < PISO ? '' : CLARA);
      if (borde) p.poner(u, PISO + 1, v, (u + v) & 1 ? PALMA : LOSA);
    }
    for (let u = -W + 4; u < W; u += 2) for (const v of [0, D]) if (Math.abs(u) > 1) p.poner(u, 4, v, VENTANA);
    // El castillo de popa, con el camarote y su propia baranda.
    const C = W - 3, TECHO = PISO + 4;
    for (let v = 0; v <= D; v++) for (let u = C; u <= W; u++) { const borde = u === C || u === W || v === 0 || v === D; for (let h = PISO + 1; h < TECHO; h++) p.poner(u, h, v, borde ? (h === PISO + 2 && u > C && (u + v) % 2 === 0 ? VENTANA : h === PISO + 1 ? TABLA : CLARA) : ''); p.poner(u, TECHO, v, borde ? PALMA : CLARA); if (borde) p.poner(u, TECHO + 1, v, (u + v) & 1 ? PALMA : LOSA); }
    for (const h of [PISO + 1, PISO + 2]) p.poner(C, h, M, '');
    p.poner(W - 1, TECHO + 1, M, FAROL); p.poner(W - 1, PISO + 3, M, COLGANTE);
    // El agujero del casco, con los bordes rotos.
    p.caja(-1, 1, 1, 3, 0, 0, ''); p.poner(0, 4, 0, ''); p.poner(1, 3, 0, OSCURA);
    // Adentro: el sillón, la mesa de los mapas y las cuchetas.
    p.poner(1, 1, 5, 'ciudades:trono'); p.marcar('timonel', 1, 1, 5); p.marcar('sala', 0, 1, 2);
    p.poner(-2, 1, 2, 'muebles:globo'); p.poner(3, 1, 2, MESA); p.poner(3, 1, 1, SILLA); p.poner(-2, 1, 5, BARRIL); p.poner(-3, 1, 4, RED);
    for (const v of [3, 5]) p.cama(W - 1, 1, v, CAMA); for (const u of [-2, 2]) p.poner(u, PISO - 1, 3, COLGANTE);
    tramo(p, -2, 0, D - 1, PISO, ESCALON, OSCURA); p.marcar('mirador', 1, PISO + 1, 3);
    // El palo mayor, con dos velas, y el de popa con una de tres puntas.
    for (let h = 1; h <= 20; h++) p.poner(-1, h, M, PALMA);
    for (const [h0, h1, a] of [[10, 14, 3], [16, 18, 2]] as const) { for (let u = -a; u <= a; u++) { p.poner(u - 1, h1 + 1, M, PALMA); for (let h = h0; h <= h1; h++) p.poner(u - 1, h, M - 1, h === h0 + 2 ? CORAL : VELA); } }
    p.poner(-1, 21, M, CORAL); p.poner(0, 20, M, CORAL); p.poner(1, 20, M, CORAL);
    for (let h = TECHO + 1; h <= 17; h++) p.poner(W - 2, h, M, PALMA); for (let k = 0; k < 4; k++) for (let h = TECHO + 3; h <= 16 - k; h++) if (W - 1 + k <= W + 1) p.poner(W - 1 + k, h, M, VELA);
    for (const u of [-W + 4, W - 1]) p.poner(u, 5, -1, ESTANDARTE);
  },
});
export const SALONES = [galeon(13), galeon(11)];
export const PLANOS = [taberna, perlas, redes, astillero, torre, { ...larga, cuantos: 1 }, { ...chica, cuantos: 2 }, { ...larga, cuantos: 3 }, chica];

const palmera = (p: Pincel, u: number, v: number, alto: number): void => {
  for (let h = 1; h <= alto; h++) p.poner(u, h, v, PALMA);
  p.poner(u, alto + 1, v, HOJAS);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { p.poner(u + a, alto + 1, v + b, HOJAS); p.poner(u + a * 2, alto + 1, v + b * 2, HOJAS); p.poner(u + a * 3, alto, v + b * 3, HOJAS); }
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) p.poner(u + a, alto, v + b, HOJAS);
};
/** Un ancla más alta que cualquier casa: del barco no se supo nada. */
export function plaza(p: Pincel): void {
  for (let v = -2; v <= 2; v++) for (let u = -3; u <= 3; u++) if (Math.abs(u) + Math.abs(v) < 5) p.poner(u, 0, v, ARENA);
  for (let h = 1; h <= 8; h++) p.poner(0, h, 0, HIERRO);
  for (const s of [-1, 1]) { for (const k of [1, 2]) p.poner(s * k, 1, 0, HIERRO); p.poner(s * 3, 2, 0, HIERRO); p.poner(s * 4, 3, 0, HIERRO); p.poner(s * 3, 3, 0, HIERRO); for (const k of [1, 2]) p.poner(s * k, 7, 0, PALMA); p.poner(s, 9, 0, HIERRO); p.poner(s, 10, 0, HIERRO); }
  p.poner(0, 11, 0, HIERRO); p.poner(0, 8, 0, HIERRO); p.poner(2, 2, 0, CORAL); p.poner(-1, 2, 0, DORADO);
  p.marcar('corazon', 0, 1, 2);
  for (const s of [-1, 1]) p.poner(s * 4, 1, -4, s < 0 ? BARRIL : RED);
  for (const v of [0, 2]) p.poner(5, 1, v, 'vecindad:banco');
}
/** Una palmera, y en el primero un ancla de las comunes. */
export function patio(p: Pincel, azar: Azar): void {
  p.marcar('patio', 0, 1, 0);
  if ((p.o.lugares.patio?.length ?? 0) < 2) { p.poner(0, 1, 0, ANCLA); p.poner(1, 1, 1, CORAL); return; }
  palmera(p, 0, 0, 5 + Math.floor(azar() * 3));
}
