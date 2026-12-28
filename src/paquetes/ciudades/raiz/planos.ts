import { CAMA, cuerpo, type Cuerpo } from '../partes';
import { FONDO, type Pincel } from '../pincel';
import type { Azar, Paleta, Plano } from '../tipos';
import { CANAS, CRANEO, ESTANDARTE, NIDADA } from './bloques';

const TRONCO = 'selva:tronco', HOJAS = 'selva:hojas', MUSGO = 'selva:musgosa', PASTO = 'selva:pasto', HELECHO = 'selva:helecho', LIANA = 'ciudades:liana', HUESO = 'confines:hueso', SAVIA = 'ciudades:madera-savia', TECHO = 'ciudades:techo-hoja', TEJA = 'ciudades:teja-hoja', ESCALON = 'formas:escalera-madera', SUBE = 'formas:escalera-piedra';
const MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', FLOR = 'ciudades:farol-flor', BARRIL = 'vecindad:barril', ALFOMBRA = 'muebles:alfombra';
export const PALETA: Paleta = { calle: ['base:arcilla', MUSGO], muralla: TRONCO, almena: TRONCO, poste: TRONCO, techo: TECHO, teja: TEJA, farol: SAVIA, escalera: ESCALON, estandarte: ESTANDARTE };
const CHOZA = { alto: 3, muro: CANAS, zocalo: TRONCO, poste: TRONCO, piso: 'base:tabla', techo: TECHO, teja: TEJA, ventana: VENTANA } as const;
const choza = (p: Pincel, ancho: number, fondo: number, mas: Partial<Cuerpo> = {}) => cuerpo(p, { ...CHOZA, ancho, fondo, ...mas });

const chica: Plano = {
  id: 'choza', nombre: 'Choza', ancho: 5, fondo: 5, cuantos: 9, lejos: 0.7,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    choza(p, 5, 5); for (const u of [-2, 2]) p.poner(u, 2, 2, VENTANA);
    p.cama(-k, 1, 3, CAMA); p.poner(k, 1, 3, azar() < 0.5 ? BARRIL : ESTANTE); p.poner(k, 1, 1, HELECHO); p.poner(0, 4, 2, FLOR);
  },
};
const larga: Plano = {
  id: 'choza-larga', nombre: 'Choza de familia', ancho: 5, fondo: 7, cuantos: 4, lejos: 0.55,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    choza(p, 5, 7); for (const u of [-2, 2]) for (const v of [2, 4]) p.poner(u, 2, v, VENTANA);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    p.poner(k, 1, 2, MESA); p.poner(k, 1, 1, SILLA); p.poner(-k, 1, 1, BARRIL); p.poner(0, 1, 3, ALFOMBRA); p.poner(0, 4, 3, FLOR);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'El Colmillo', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.05,
  hacer(p) {
    choza(p, 7, 7); for (const u of [-3, 3]) for (const v of [2, 4]) p.poner(u, 2, v, VENTANA);
    // Una boca de huesos alrededor de la puerta.
    for (const u of [-2, 2]) for (const h of [1, 2, 3]) p.poner(u, h, 0, HUESO); for (const u of [-1, 1]) p.poner(u, 3, 0, HUESO);
    for (const u of [-2, -1, 0]) p.poner(u, 1, 4, MESA); p.marcar('barra', 0, 1, 4);
    for (const u of [-2, -1]) p.poner(u, 1, 5, BARRIL); p.poner(0, 1, 5, ESTANTE);
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); }
    p.poner(0, 1, 2, ALFOMBRA); p.marcar('taberna', 0, 1, 2); for (const v of [2, 4]) p.poner(0, 5, v, FLOR);
  },
};
/** Un corral techado, con los nidos al fondo. */
const nido: Plano = {
  id: 'nido', nombre: 'La nidada', ancho: 7, fondo: 5, cuantos: 1, lejos: 0.35,
  hacer(p) {
    choza(p, 7, 5, { piso: PASTO });
    // Las paredes quedan bajas, para que entre el sol.
    for (let v = 1; v < 4; v++) for (const u of [-3, 3]) for (const h of [2, 3]) p.poner(u, h, v, ''); for (const u of [-2, -1, 1, 2]) for (const h of [2, 3]) p.poner(u, h, 0, '');
    p.poner(-2, 1, 3, NIDADA); p.poner(0, 1, 3, NIDADA); p.marcar('nido', 0, 1, 3); p.cama(2, 1, 3, CAMA); p.poner(2, 1, 1, HELECHO); p.poner(0, 5, 2, FLOR);
  },
};
const botica: Plano = {
  id: 'botica', nombre: 'La botica', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.4,
  hacer(p) {
    choza(p, 5, 5); for (const u of [-2, 2]) p.poner(u, 2, 2, VENTANA);
    p.poner(1, 1, 3, 'ciudades:hierbas'); p.marcar('botica', 1, 1, 3); p.cama(-1, 1, 3, CAMA); p.poner(1, 1, 1, ESTANTE); p.poner(-1, 1, 1, HELECHO); p.poner(0, 4, 2, FLOR); p.poner(1, 3, -1, ESTANDARTE);
  },
};
const talla: Plano = {
  id: 'talla', nombre: 'El tallador', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.45,
  hacer(p) {
    choza(p, 5, 5); for (const u of [-2, 2]) p.poner(u, 2, 2, VENTANA);
    p.poner(-1, 1, 3, 'ciudades:talla'); p.marcar('talla', -1, 1, 3); p.cama(1, 1, 3, CAMA); p.poner(-1, 1, 1, TRONCO); p.poner(1, 1, 1, BARRIL); p.poner(0, 4, 2, FLOR);
  },
};
/** Un árbol enorme y hueco, con una plataforma arriba. Se trabaja al pie. */
const atalaya: Plano = {
  id: 'atalaya', nombre: 'El árbol alto', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.75, alto: 18,
  hacer(p) {
    for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) { p.poner(u, 0, v, MUSGO); for (let h = 1; h <= 4; h++) p.poner(u, h, v, ''); }
    for (let h = 1; h <= 14; h++) for (let v = 1; v <= 3; v++) for (let u = -1; u <= 1; u++) if (h < 9 || !u || v === 2) p.poner(u, h, v, TRONCO);
    // Raíces que se abren, y el hueco donde se guarda la soga.
    for (const [u, v] of [[-2, 1], [2, 3], [-2, 4], [2, 0]] as const) p.poner(u, 1, v, TRONCO);
    for (const h of [1, 2]) p.poner(0, h, 1, ''); p.poner(0, 3, 1, SAVIA); p.marcar('atalaya', 0, 1, 1);
    for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) { if (Math.abs(u) === 2 || v % 4 === 0 || !p.hay(u, 9, v)) p.poner(u, 9, v, 'base:tabla'); if ((Math.abs(u) === 2 || v % 4 === 0) && (u + v) % 2 === 0) p.poner(u, 10, v, TRONCO); }
    for (let h = 13; h <= 16; h++) { const r = h === 13 || h === 15 ? 3 : h === 14 ? 4 : 2; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (Math.hypot(u, v) <= r + 0.3 && !p.hay(u, h, 2 + v)) p.poner(u, h, 2 + v, HOJAS); }
    for (const [u, v] of [[-3, 2], [3, 1], [0, 5], [1, -1]] as const) for (const h of [12, 11]) if (!p.hay(u, h, v)) p.poner(u, h, v, LIANA);
  },
};

/** Una pirámide de escalones con un templo arriba, más vieja que toda la gente que vive ahí. */
const piramide = (ancho: number): Plano => ({
  id: 'piramide', nombre: 'La escalera de los grandes', ancho, fondo: 9, cuantos: 1, lejos: 0, alto: 15,
  hacer(p) {
    const W = (ancho - 1) / 2, D = 8, T = W - 2;
    const alto = (u: number, v: number) => Math.min(5, 1 + 2 * Math.min(W - Math.abs(u), v));
    for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) for (let h = 0; h <= alto(u, v); h++) p.poner(u, h, v, h === alto(u, v) && (u * 3 + v * 5) % 7 === 0 ? PASTO : MUSGO);
    for (let v = 0; v <= 4; v++) for (let u = -1; u <= 1; u++) { p.forma(u, v + 1, v, SUBE, FONDO); for (let h = 0; h <= v; h++) p.poner(u, h, v, MUSGO); for (let h = v + 2; h <= 6; h++) p.poner(u, h, v, ''); }
    // El templo: tres paredes, columnas al frente y un techo pesado con cresta.
    for (let v = 5; v <= D; v++) for (let u = -T; u <= T; u++) {
      for (let h = 6; h <= 8; h++) p.poner(u, h, v, v === 5 ? (Math.abs(u) === T || (Math.abs(u) === 2 && T > 2) ? TRONCO : '') : Math.abs(u) === T || v === D ? MUSGO : '');
      p.poner(u, 9, v, MUSGO); if (v > 5 && Math.abs(u) < T) p.poner(u, 10, v, v === 7 && u % 2 === 0 ? HUESO : MUSGO);
      if (v === 7 && Math.abs(u) < T - 1) p.poner(u, 11, v, HUESO);
    }
    p.poner(0, 9, 4, CRANEO); for (const u of [-1, 1]) p.poner(u * T, 8, 4, ESTANDARTE);
    p.poner(0, 6, 7, 'ciudades:trono'); p.marcar('altar', 0, 6, 7); p.marcar('sala', 0, 6, 6);
    for (const u of [-1, 1]) { p.poner(u * 2, 6, 7, SAVIA); p.cama(u * (T - 1), 6, 6, CAMA); p.poner(u * (W - 1), 4, 1, SAVIA); p.poner(u * 2, 6, 3, HELECHO); p.poner(u * T, 5, 1, ''); }
    for (const u of [-W, W]) for (const v of [2, 5]) p.poner(u, 2, v, HELECHO);
    p.marcar('mirador', T, 6, 3);
  },
});
export const SALONES = [piramide(13), piramide(11)];
export const PLANOS = [taberna, nido, botica, talla, atalaya, { ...larga, cuantos: 1 }, { ...chica, cuantos: 2 }, { ...larga, cuantos: 3 }, chica];

/** El costillar de algo que se echó a dormir acá. Se pasa por abajo, y en el medio hay un brasero. */
export function plaza(p: Pincel): void {
  for (let v = -4; v <= 4; v++) p.poner(0, 6, v, HUESO);
  for (const v of [-4, -2, 0, 2, 4]) for (const s of [-1, 1]) { const a = Math.abs(v) === 4 ? 2 : 3; p.poner(s, 6, v, HUESO); for (let k = 2; k <= a; k++) p.poner(s * k, a - k + 5, v, HUESO); for (let h = 1; h <= 4; h++) p.poner(s * a, h, v, HUESO); }
  p.poner(0, 1, 0, 'vecindad:brasero'); p.marcar('corazon', 0, 1, 0);
  for (const s of [-1, 1]) { p.poner(s * 5, 1, -3, HELECHO); p.poner(s * 2, 5, 1, LIANA); }
  for (const v of [0, 2]) p.poner(5, 1, v, 'vecindad:banco');
}
/** Un árbol joven, y en el primero un nido. */
export function patio(p: Pincel, azar: Azar): void {
  p.marcar('patio', 0, 1, 0);
  if ((p.o.lugares.patio?.length ?? 0) < 2) { p.poner(0, 1, 0, NIDADA); p.poner(1, 1, 1, HELECHO); return; }
  const alto = 4 + Math.floor(azar() * 3);
  for (let h = 1; h <= alto; h++) p.poner(0, h, 0, TRONCO);
  for (let h = alto - 1; h <= alto + 1; h++) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) if ((u || v || h > alto) && Math.abs(u) + Math.abs(v) <= (h > alto ? 1 : 2)) p.poner(u, h, v, HOJAS);
}
