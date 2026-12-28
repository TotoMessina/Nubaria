import { CAMA, chimenea, cuerpo, tramo, type Cuerpo } from '../partes';
import { DERECHA, FONDO, FRENTE, IZQUIERDA, type Pincel } from '../pincel';
import type { Azar, Paleta, Plano } from '../tipos';
import { ESTANDARTE, LAPIDA, MADERA, VITRAL } from './bloques';

const NEGRO = 'ciudades:ladrillo-negro', PULIDO = 'ciudades:basalto-pulido', TRONCO = 'noche:tronco', PASTO = 'noche:pasto', TECHO = 'ciudades:techo-norte', TEJA = 'ciudades:teja-norte', ESCALON = 'ciudades:escalera-basalto', FAROL = 'base:lampara';
const MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', ALFOMBRA = 'muebles:alfombra', COLGANTE = 'muebles:farol-colgante', HOGAR = 'muebles:hogar', BARRIL = 'vecindad:barril', RELOJ = 'muebles:reloj';
export const PALETA: Paleta = { calle: [PULIDO, NEGRO], muralla: NEGRO, almena: NEGRO, poste: TRONCO, techo: TECHO, teja: TEJA, farol: VITRAL, escalera: ESCALON, estandarte: ESTANDARTE };
const CASA = { alto: 4, muro: MADERA, zocalo: NEGRO, poste: TRONCO, piso: PULIDO, techo: TECHO, teja: TEJA, ventana: VITRAL } as const;
const casa = (p: Pincel, ancho: number, fondo: number, mas: Partial<Cuerpo> = {}) => cuerpo(p, { ...CASA, ancho, fondo, ...mas });
const fuego = (p: Pincel, u: number, v: number, alta: number) => { p.poner(u, 1, v, HOGAR); chimenea(p, u, v, alta + 1, NEGRO); };
/** Ventanas altas y angostas en los costados. */
const altas = (p: Pincel, W: number, vs: readonly number[]) => { for (const v of vs) for (const u of [-W, W]) for (const h of [2, 3]) p.poner(u, h, v, h === 3 ? VITRAL : VENTANA); };
/** Una aguja que se afina de a dos metros: tres de ancho, una cruz, un solo bloque y la punta. */
const aguja = (p: Pincel, u: number, h: number, v: number): void => {
  for (let k = 0; k < 6; k++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(a) + Math.abs(b) <= 2 - (k >> 1)) p.poner(u + a, h + k, v + b, TEJA);
  p.poner(u, h + 6, v, `${TECHO}-losa`);
};

const chica: Plano = {
  id: 'caseron', nombre: 'Caserón angosto', ancho: 5, fondo: 5, cuantos: 9, lejos: 0.7,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1, alta = casa(p, 5, 5);
    altas(p, 2, [2]); p.cama(-k, 1, 3, CAMA); fuego(p, k, 3, alta - 1); p.poner(k, 1, 1, azar() < 0.5 ? ESTANTE : RELOJ); p.poner(0, 1, 2, ALFOMBRA); p.poner(0, 5, 2, COLGANTE);
  },
};
const familia: Plano = {
  id: 'caseron-largo', nombre: 'Caserón de familia', ancho: 5, fondo: 7, cuantos: 4, lejos: 0.55,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1, alta = casa(p, 5, 7);
    altas(p, 2, [2, 4]); for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    fuego(p, k, 3, alta - 1); p.poner(-k, 1, 1, MESA); p.poner(-k, 1, 2, SILLA); p.poner(0, 1, 3, ALFOMBRA); p.poner(0, 5, 3, COLGANTE);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'La Última Vela', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.05,
  hacer(p) {
    const alta = casa(p, 7, 7);
    altas(p, 3, [2, 4]); for (const u of [-2, 2]) p.poner(u, 2, 0, VITRAL);
    for (const u of [-2, -1, 0]) p.poner(u, 1, 4, MESA); p.marcar('barra', 0, 1, 4);
    for (const u of [-2, -1]) p.poner(u, 1, 5, BARRIL); p.poner(0, 1, 5, ESTANTE); fuego(p, 2, 5, alta - 2);
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); }
    p.poner(0, 1, 2, ALFOMBRA); p.marcar('taberna', 0, 1, 2); p.poner(0, 6, 2, 'muebles:arana'); p.poner(0, 6, 4, COLGANTE); for (const u of [-2, 2]) p.poner(u, 4, -1, ESTANDARTE);
  },
};
const relojes: Plano = {
  id: 'relojes', nombre: 'La relojería', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.35,
  hacer(p) {
    casa(p, 5, 5); altas(p, 2, [2]);
    p.poner(1, 1, 3, RELOJ); p.poner(0, 1, 3, RELOJ); p.marcar('relojes', 0, 1, 3); p.cama(-1, 1, 3, CAMA); p.poner(1, 1, 1, MESA); p.poner(-1, 1, 1, RELOJ); p.poner(0, 5, 2, COLGANTE);
  },
};
const libros: Plano = {
  id: 'libros', nombre: 'La biblioteca', ancho: 7, fondo: 5, cuantos: 1, lejos: 0.3,
  hacer(p) {
    casa(p, 7, 5, { muro: NEGRO }); altas(p, 3, [2]);
    for (const u of [-2, -1, 0, 1]) for (const h of [1, 2, 3]) p.poner(u, h, 3, ESTANTE);
    p.poner(-1, 1, 2, MESA); p.marcar('libros', -1, 1, 2); p.cama(2, 1, 3, CAMA); p.poner(2, 1, 1, 'muebles:busto'); p.poner(-2, 1, 1, ESTANTE); p.poner(0, 6, 2, 'muebles:arana');
  },
};
const cajas: Plano = {
  id: 'cajas', nombre: 'La carpintería', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.5,
  hacer(p) {
    casa(p, 5, 5); altas(p, 2, [2]);
    p.poner(1, 1, 3, 'ciudades:talla'); p.marcar('cajas', 1, 1, 3); p.cama(-1, 1, 3, CAMA); p.poner(1, 1, 1, MADERA); p.poner(-1, 1, 1, BARRIL); p.poner(0, 5, 2, COLGANTE);
  },
};
/** Un jardín de lápidas con una verja baja y un árbol seco. */
const camposanto: Plano = {
  id: 'camposanto', nombre: 'El camposanto', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.65,
  hacer(p) {
    for (let v = 0; v <= 6; v++) for (let u = -3; u <= 3; u++) { const orilla = Math.abs(u) === 3 || v === 0 || v === 6; p.poner(u, 0, v, orilla ? NEGRO : u ? PASTO : PULIDO); for (let h = 1; h <= 4; h++) p.poner(u, h, v, ''); if (orilla && u) p.poner(u, 1, v, NEGRO); if (Math.abs(u) === 3 && v % 6 === 0) { p.poner(u, 2, v, NEGRO); p.poner(u, 3, v, FAROL); } }
    p.poner(0, 1, 6, NEGRO); for (const u of [-1, 1]) for (const h of [2, 3]) p.poner(u, h, 0, NEGRO); for (const u of [-1, 0, 1]) p.poner(u, 4, 0, NEGRO); p.poner(0, 5, 0, NEGRO);
    for (const v of [2, 4]) for (const u of [-2, 2]) p.poner(u, 1, v, LAPIDA);
    for (let h = 1; h <= 5; h++) p.poner(0, h, 5, TRONCO); for (const [u, h] of [[-1, 4], [-2, 5], [1, 5], [2, 6], [0, 6]] as const) p.poner(u, h, 5, TRONCO);
    p.marcar('camposanto', 0, 1, 3);
  },
};
/** Una torre angosta con aguja. Se toca desde abajo, con soga. */
const campanario: Plano = {
  id: 'campanario', nombre: 'El campanario', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.75, alto: 23,
  hacer(p) {
    for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) for (let h = 0; h <= 12; h++) { const orilla = Math.abs(u) === 2 || v % 4 === 0, esquina = Math.abs(u) === 2 && v % 4 === 0; p.poner(u, h, v, !orilla && h ? '' : h > 9 && h < 12 && !esquina ? '' : h === 0 && !orilla ? PULIDO : esquina && h > 9 ? TRONCO : NEGRO); }
    p.poner(0, 1, 0, 'vecindad:puerta'); p.poner(0, 2, 0, ''); for (const h of [5, 6, 7]) { p.poner(0, h, 0, VITRAL); p.poner(0, h, 4, VITRAL); }
    for (let v = 1; v <= 3; v++) for (let u = -1; u <= 1; u++) p.poner(u, 9, v, PULIDO);
    for (let h = 2; h <= 8; h++) p.poner(0, h, 2, 'estructuras:reja'); p.poner(0, 10, 2, FAROL);
    // El techo se angosta de golpe y termina en una aguja.
    for (let v = -1; v <= 5; v++) for (let u = -3; u <= 3; u++) if (Math.abs(u) === 3 || v === -1 || v === 5) p.forma(u, 13, v, TECHO, v === -1 ? FONDO : v === 5 ? FRENTE : u < 0 ? DERECHA : IZQUIERDA);
    p.caja(-2, 2, 13, 13, 0, 4, TEJA);
    for (let h = 14; h <= 15; h++) for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) if (h === 14 && (Math.abs(u) === 2 || v % 4 === 0)) p.forma(u, h, v, TECHO, v === 0 ? FONDO : v === 4 ? FRENTE : u < 0 ? DERECHA : IZQUIERDA); else if (Math.abs(u) < 2 && v % 4) p.poner(u, h, v, TEJA);
    aguja(p, 0, 16, 2);
    p.poner(1, 1, 3, FAROL); p.marcar('campanario', 1, 1, 1);
  },
};

/** La mansión: un rosetón que alumbra la plaza, dos torres en aguja y una terraza entre pináculos. */
const mansion = (ancho: number): Plano => ({
  id: 'mansion', nombre: 'La mansión', ancho, fondo: 9, cuantos: 1, lejos: 0, alto: 23,
  hacer(p) {
    const W = (ancho - 1) / 2, D = 8, PISO = 8;
    for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) for (let h = 0; h <= PISO; h++) { const orilla = Math.abs(u) === W || v === 0 || v === D; p.poner(u, h, v, h === 0 ? (orilla ? NEGRO : (u + v) & 1 ? PULIDO : MADERA) : h === PISO || orilla ? NEGRO : ''); }
    // Pináculos en el borde, uno sí y uno no.
    for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) if (Math.abs(u) === W || v === D || v === 0) { p.poner(u, PISO + 1, v, NEGRO); if ((u + v) & 1) { p.poner(u, PISO + 2, v, NEGRO); p.poner(u, PISO + 3, v, `${TECHO}-losa`); } }
    // Costados con ventanales entre contrafuertes.
    for (const v of [3, 5]) for (const u of [-W, W]) p.caja(u, u, 2, 6, v, v, VITRAL);
    // El frente en punta, con el rosetón adentro.
    for (let h = PISO + 1; h <= PISO + 5; h++) for (let u = -(PISO + 5 - h); u <= PISO + 5 - h; u++) p.poner(u, h, 0, NEGRO);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.hypot(a, b); if (d < 2.4) p.poner(a, 7 + b, 0, d > 1.9 && a && b ? NEGRO : a === 0 && b === 0 ? FAROL : VITRAL); }
    p.caja(-1, 1, 1, 3, 0, 0, ''); p.poner(0, 4, 0, '');
    // Dos torres al frente.
    for (const s of [-1, 1]) {
      for (let v = 0; v <= 2; v++) for (let k = 0; k <= 2; k++) p.caja(s * (W - k), s * (W - k), PISO + 1, 14, v, v, NEGRO);
      for (const h of [11, 12]) p.poner(s * (W - 1), h, 0, VITRAL);
      // Un alero alrededor, y la aguja encima.
      for (let v = -1; v <= 3; v++) for (let a = -2; a <= 2; a++) { const u = s * (W - 1) + a; if (Math.abs(a) === 2 || v === -1 || v === 3) p.forma(u, 15, v, TECHO, v === -1 ? FONDO : v === 3 ? FRENTE : a < 0 ? DERECHA : IZQUIERDA); else p.poner(u, 15, v, TEJA); }
      aguja(p, s * (W - 1), 16, 1); p.poner(s * (W - 1), 6, -1, ESTANDARTE); p.poner(s * (W - 1), 2, 0, VITRAL); p.poner(s * (W - 1), 3, 0, VITRAL);
    }
    // La sala.
    for (let v = 1; v <= 4; v++) p.poner(0, 1, v, ALFOMBRA);
    p.poner(0, 1, 5, 'ciudades:trono'); p.marcar('trono', 0, 1, 5); p.marcar('sala', 0, 1, 2);
    for (const u of [-1, 1]) p.poner(u, 1, 5, 'muebles:farol-mesa');
    p.poner(-(W - 2), 1, 3, 'muebles:piano'); p.poner(W - 2, 1, 3, MESA); p.poner(W - 2, 1, 2, SILLA); p.poner(W - 1, 1, 1, RELOJ); p.poner(-(W - 1), 1, 1, 'muebles:busto');
    for (const v of [2, 5]) p.poner(0, PISO - 1, v, 'muebles:arana'); for (const u of [-3, 3]) p.poner(u, PISO - 1, 4, COLGANTE);
    tramo(p, -4, 0, D - 1, PISO, ESCALON, NEGRO); p.marcar('mirador', 0, PISO + 1, 4);
    for (const u of [-3, 3]) p.poner(u, PISO + 1, 4, FAROL);
    p.cama(-(W - 1), 1, 5, CAMA); p.cama(W - 1, 1, 5, CAMA);
  },
});
export const SALONES = [mansion(13), mansion(11)];
export const PLANOS = [taberna, libros, relojes, camposanto, campanario, cajas, { ...familia, cuantos: 1 }, { ...chica, cuantos: 2 }, { ...familia, cuantos: 3 }, chica];

/** Un árbol seco con farolitos en las ramas, y bancos alrededor. */
export function plaza(p: Pincel): void {
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) p.poner(u, 0, v, PASTO);
  for (let h = 1; h <= 8; h++) p.poner(0, h, 0, TRONCO);
  for (const [a, b, h, n] of [[1, 0, 5, 3], [-1, 0, 6, 3], [0, 1, 6, 3], [0, -1, 5, 2], [1, 0, 8, 2], [0, -1, 8, 2], [-1, 0, 8, 1]] as const) { for (let k = 1; k <= n; k++) p.poner(a * k, h + (k > 1 ? 1 : 0), b * k, TRONCO); p.poner(a * n, h, b * n, n > 1 ? VITRAL : TRONCO); }
  p.marcar('corazon', 0, 1, 0);
  for (const s of [-1, 1]) { for (const v of [-4, -3]) p.poner(s * 4, 1, v, v === -4 ? MESA : BARRIL); p.poner(s * 3, 1, 5, 'muebles:busto'); }
  for (const v of [0, 2]) p.poner(5, 1, v, 'vecindad:banco');
}
/** Un árbol seco, y en el primero una lápida. */
export function patio(p: Pincel, azar: Azar): void {
  p.marcar('patio', 0, 1, 0);
  if ((p.o.lugares.patio?.length ?? 0) < 2) { p.poner(0, 1, 0, LAPIDA); return; }
  const alto = 4 + Math.floor(azar() * 3);
  for (let h = 1; h <= alto; h++) p.poner(0, h, 0, TRONCO);
  p.poner(1, alto - 1, 0, TRONCO); p.poner(1, alto, 0, TRONCO); p.poner(-1, alto, 0, TRONCO); p.poner(0, alto - 1, 1, TRONCO);
}
