import { CAMA, chimenea, cuerpo, tramo, type Cuerpo } from '../partes';
import { DERECHA, FONDO, FRENTE, IZQUIERDA, type Pincel } from '../pincel';
import type { Azar, Paleta, Plano } from '../tipos';
import * as B from './bloques';

const HOGAR = 'muebles:hogar', MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', COLGANTE = 'muebles:farol-colgante', PARED = 'muebles:farol-pared', VENTANA = 'muebles:ventana', BARRIL = 'vecindad:barril', ALFOMBRA = 'muebles:alfombra', MACETA = 'muebles:maceta';
const TEJA = 'base:ladrillo', TECHO = 'formas:techo-ladrillo', LOSA = 'formas:losa-ladrillo', ESCALON = 'formas:escalera-piedra', VIGA = 'ciudades:viga';
export const PALETA: Paleta = { calle: ['base:pizarra', B.SILLAR], muralla: B.SILLAR, almena: B.SILLAR, poste: VIGA, techo: TECHO, losa: LOSA, teja: TEJA, farol: 'base:lampara', escalera: ESCALON, estandarte: B.ESTANDARTE };
const CASA = { alto: 3, muro: B.ENTRAMADO, zocalo: B.SILLAR, poste: VIGA, piso: 'base:tabla', techo: TECHO, losa: LOSA, teja: TEJA, ventana: VENTANA } as const;

const ventanas = (p: Pincel, W: number, vs: readonly number[], h = 2) => { for (const v of vs) for (const u of [-W, W]) p.poner(u, h, v, VENTANA); };
const casa = (p: Pincel, ancho: number, fondo: number, mas: Partial<Cuerpo> = {}) => cuerpo(p, { ...CASA, ancho, fondo, ...mas });
const fuego = (p: Pincel, u: number, v: number, alta: number) => { p.poner(u, 1, v, HOGAR); chimenea(p, u, v, alta + 1, B.SILLAR); };
/** Vigas a la vista en los costados, una cada dos pasos. */
const vigas = (p: Pincel, W: number, D: number) => { for (let v = 2; v < D; v += 2) for (const u of [-W, W]) for (let h = 1; h <= 3; h++) p.poner(u, h, v, VIGA); };

const chica: Plano = {
  id: 'casa-corona', nombre: 'Casa', ancho: 5, fondo: 5, cuantos: 9, lejos: 0.7,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1, alta = casa(p, 5, 5);
    ventanas(p, 2, [2]);
    p.cama(-k, 1, 3, CAMA); fuego(p, k, 3, alta); p.poner(k, 1, 1, azar() < 0.5 ? BARRIL : MACETA); p.poner(0, 1, 2, ALFOMBRA); p.poner(0, 4, 2, COLGANTE);
  },
};
const familia: Plano = {
  id: 'casa-familia', nombre: 'Casa de familia', ancho: 5, fondo: 7, cuantos: 4, lejos: 0.6,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1, alta = casa(p, 5, 7);
    vigas(p, 2, 6); ventanas(p, 2, [3]);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    fuego(p, k, 2, alta - 2); p.poner(-k, 1, 1, MESA); p.poner(-k, 1, 2, SILLA); p.poner(0, 1, 3, ALFOMBRA); p.poner(0, 4, 3, COLGANTE);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'El Escudo Roto', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.05,
  hacer(p) {
    const alta = casa(p, 7, 7);
    vigas(p, 3, 6); ventanas(p, 3, [3]); for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
    for (const u of [-2, -1, 0]) p.poner(u, 1, 4, MESA);
    p.marcar('barra', 0, 1, 4); for (const u of [-2, -1]) p.poner(u, 1, 5, BARRIL); p.poner(0, 1, 5, ESTANTE);
    fuego(p, 2, 4, alta - 2);
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); }
    p.poner(0, 1, 2, ALFOMBRA); p.marcar('taberna', 0, 1, 2); p.poner(0, 5, 2, COLGANTE); p.poner(0, 5, 4, COLGANTE);
    for (const u of [-2, 2]) p.poner(u, 3, -1, B.ESTANDARTE);
  },
};
const armeria: Plano = {
  id: 'armeria', nombre: 'La armería', ancho: 7, fondo: 5, cuantos: 1, lejos: 0.3,
  hacer(p) {
    const alta = casa(p, 7, 5, { muro: B.SILLAR });
    for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
    p.poner(0, 1, 2, 'ciudades:yunque'); p.marcar('yunque', 0, 1, 2);
    fuego(p, -2, 3, alta - 3); p.poner(-2, 1, 1, BARRIL); p.poner(2, 1, 1, MESA); p.cama(2, 1, 3, CAMA); p.poner(0, 5, 2, COLGANTE);
    p.poner(2, 3, -1, B.ESTANDARTE);
  },
};
const cronicas: Plano = {
  id: 'cronicas', nombre: 'Casa de las crónicas', ancho: 7, fondo: 5, cuantos: 1, lejos: 0.35,
  hacer(p) {
    casa(p, 7, 5); ventanas(p, 3, [2]);
    for (const u of [-2, -1, 0, 1]) for (const h of [1, 2]) p.poner(u, h, 3, ESTANTE);
    p.poner(-1, 1, 2, 'muebles:globo'); p.marcar('cronicas', -1, 1, 2); p.cama(2, 1, 3, CAMA); p.poner(2, 1, 1, MESA); p.poner(0, 5, 2, COLGANTE);
  },
};
const horno: Plano = {
  id: 'horno', nombre: 'El horno de pan', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.4,
  hacer(p) {
    const alta = casa(p, 5, 5);
    ventanas(p, 2, [2]); fuego(p, -1, 3, alta); p.poner(1, 1, 1, MESA); p.marcar('horno', 1, 1, 1); p.poner(-1, 1, 1, BARRIL); p.cama(1, 1, 3, CAMA); p.poner(0, 4, 2, COLGANTE);
  },
};
/** Torre hueca con una escalera que da la vuelta hasta las almenas. */
const torre: Plano = {
  id: 'torre', nombre: 'Torre del vigía', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.75,
  hacer(p) {
    const ALTO = 8;
    for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) for (let h = 0; h <= ALTO; h++) p.poner(u, h, v, h && Math.abs(u) < 2 && v > 0 && v < 4 ? '' : B.SILLAR);
    p.poner(0, 1, 0, 'vecindad:puerta'); p.poner(0, 2, 0, '');
    const vuelta = [[1, 2, FONDO, 1, 3], [0, 3, IZQUIERDA, -1, 3], [-1, 2, FRENTE, -1, 1], [0, 1, DERECHA, 1, 1]] as const;
    for (let n = 1; n <= ALTO; n++) { const [u, v, sube, a, b] = vuelta[(n - 1) % 4]!; p.forma(u, n, v, ESCALON, sube); p.poner(a, n, b, B.SILLAR); }
    for (let h = 1; h <= ALTO; h++) p.poner(0, h, 2, B.SILLAR);
    for (let v = -1; v <= 5; v++) for (let u = -3; u <= 3; u++) {
      const fuera = Math.abs(u) === 3 || v === -1 || v === 5;
      if (fuera || Math.abs(u) === 2 || v === 0 || v === 4) p.poner(u, ALTO, v, B.SILLAR);
      if (fuera) { p.poner(u, ALTO + 1, v, B.SILLAR); if ((u + v) & 1) p.poner(u, ALTO + 2, v, B.SILLAR); }
    }
    for (const u of [-2, 2]) p.poner(u, ALTO + 1, 4, 'base:lampara');
    p.marcar('torre', 0, ALTO + 1, 2); p.poner(1, 5, -1, B.ESTANDARTE);
  },
};

/** El castillo: una sala alta con el trono, una escalera a la terraza y cuatro torres en punta. */
const castillo = (ancho: number): Plano => ({
  id: 'castillo', nombre: 'El castillo', ancho, fondo: 9, cuantos: 1, lejos: 0, alto: 19,
  hacer(p) {
    const W = (ancho - 1) / 2, D = 8, PISO = 7;
    for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) for (let h = 0; h <= PISO + 1; h++) { const orilla = Math.abs(u) === W || v === 0 || v === D; p.poner(u, h, v, h === 0 || h === PISO || orilla ? (h || orilla ? B.SILLAR : 'base:tabla') : ''); }
    for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) if ((Math.abs(u) === W || v === 0 || v === D) && (u + v) & 1) p.poner(u, PISO + 2, v, B.SILLAR);
    // La entrada, alta, entre dos paños.
    p.caja(-1, 1, 1, 3, 0, 0, ''); p.poner(0, 4, 0, ''); for (const u of [-2, 2]) { p.poner(u, 5, -1, B.ESTANDARTE); p.poner(u, 2, -1, PARED); }
    for (const u of [-3, 3]) if (Math.abs(u) < W - 1) p.caja(u, u, 4, 5, 0, 0, VENTANA);
    for (const v of [3, 5]) for (const u of [-W, W]) p.caja(u, u, 3, 4, v, v, VENTANA);
    // Las cuatro torres. Por adentro son macizas.
    for (const s of [-1, 1]) for (const v0 of [0, D - 1]) {
      const alto = v0 ? 13 : 11, u = (k: number) => s * (W - k);
      for (const k of [0, 1]) for (const b of [0, 1]) p.caja(u(k), u(k), 0, alto, v0 + b, v0 + b, B.SILLAR);
      // Un techo de dos por dos que se angosta hasta una punta.
      for (let k = -1; k <= 2; k++) for (let b = -1; b <= 2; b++) {
        const deU = k < 0 ? 1 : k > 1 ? -1 : 0, deV = b < 0 ? 1 : b > 1 ? -1 : 0;
        if (!deU && !deV) { p.poner(u(k), alto + 1, v0 + b, TEJA); p.poner(u(k), alto + 2, v0 + b, TEJA); p.forma(u(k), alto + 3, v0 + b, TECHO, b ? FRENTE : FONDO); } else p.forma(u(k), alto + 1, v0 + b, TECHO, deV ? (deV > 0 ? FONDO : FRENTE) : deU * -s > 0 ? DERECHA : IZQUIERDA);
      }
    }
    // La sala.
    for (let v = 1; v <= 4; v++) p.poner(0, 1, v, ALFOMBRA);
    p.poner(0, 1, 5, 'ciudades:trono'); p.marcar('trono', 0, 1, 5); p.marcar('sala', 0, 1, 2);
    for (const u of [-1, 1]) p.poner(u, 1, 5, 'muebles:farol-mesa');
    for (const u of [-(W - 2), W - 2]) { p.poner(u, 1, 3, MESA); p.poner(u, 1, 4, SILLA); p.poner(u, 1, 2, SILLA); }
    for (const u of [-(W - 1), W - 1]) p.poner(u, 5, 4, B.ESTANDARTE);
    for (const v of [2, 5]) p.poner(0, PISO - 1, v, 'muebles:arana');
    // La escalera del fondo, y la terraza.
    tramo(p, -3, 0, D - 1, PISO, ESCALON, B.SILLAR);
    p.marcar('mirador', 0, PISO + 1, 3);
    for (const u of [-3, 3]) p.poner(u, PISO + 1, 2, 'base:lampara');
    p.cama(-(W - 1), 1, 5, CAMA); p.cama(W - 1, 1, 5, CAMA);
  },
});
export const SALONES = [castillo(13), castillo(11)];
export const PLANOS = [taberna, armeria, cronicas, torre, horno, { ...familia, cuantos: 1 }, { ...familia, cuantos: 3 }, chica];

/** Una fuente en el medio, y puestos con toldo. `v` crece hacia el castillo. */
export function plaza(p: Pincel): void {
  for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (Math.max(Math.abs(u), Math.abs(v)) === 2 && Math.abs(u) + Math.abs(v) === 4) { p.poner(u, 1, v, B.SILLAR); p.poner(u, 2, v, 'muebles:farol-mesa'); }
  p.poner(0, 1, 0, 'vecindad:fuente'); p.marcar('corazon', 0, 1, 0);
  for (const s of [-1, 1]) {
    for (const v of [-4, -3]) p.poner(s * 4, 1, v, MESA);
    for (const h of [1, 2]) p.poner(s * 5, h, -3, VIGA);
    for (const [u, v] of [[4, -4], [4, -3], [5, -3]] as const) p.poner(s * u, 3, v, v === -4 ? 'base:nubita' : 'cosido:hilo');
    p.poner(s * 3, 1, 5, MACETA);
  }
  for (const v of [0, 2]) p.poner(5, 1, v, 'vecindad:banco');
}
/** Un frutal, y en el primero una carreta de barriles. */
export function patio(p: Pincel, azar: Azar): void {
  p.marcar('patio', 0, 1, 0);
  if ((p.o.lugares.patio?.length ?? 0) < 2) { p.poner(0, 1, 0, BARRIL); p.poner(1, 1, 0, BARRIL); p.poner(0, 2, 0, BARRIL); return; }
  const alto = 4 + Math.floor(azar() * 2);
  for (let h = 1; h <= alto; h++) p.poner(0, h, 0, 'base:tronco');
  for (let h = alto - 1; h <= alto + 2; h++) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) if ((u || v || h > alto) && Math.abs(u) + Math.abs(v) <= (h > alto + 1 ? 0 : h < alto ? 1 : 2)) p.poner(u, h, v, 'base:fronda');
}
