import { CAMA, PUERTA } from '../partes';
import { DERECHA, FONDO, FRENTE, IZQUIERDA, type Pincel } from '../pincel';
import type { Plano } from '../tipos';
import * as B from './bloques';

const MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', MACETA = 'muebles:maceta', HOGAR = 'muebles:hogar', ALFOMBRA = 'muebles:alfombra', BARRIL = 'vecindad:barril';
export const TRONCO = 'cerezos:tronco', TABLA = 'cerezos:tabla', FLORES = 'cerezos:flores';

/** Un techo de cuatro aguas con las esquinas levantadas, alrededor de (0, v0). Va de medio lado `de` hasta `a`; por dentro queda hueco. */
export function alero(p: Pincel, de: number, a: number, h: number, v0: number, encima = true): void {
  const flores = p.o.num(FLORES), pone = (u: number, y: number, v: number, f: () => void) => { const hay = p.hay(u, y, v); if (encima || !hay || hay === flores) f(); };
  for (let r = de; r >= a; r--) {
    const y = h + de - r;
    if (!r) { pone(0, y, v0, () => p.poner(0, y, v0, `${B.TECHO}-losa`)); pone(0, y - 1, v0, () => p.poner(0, y - 1, v0, B.TEJA)); continue; }
    for (let k = -r; k <= r; k++) {
      const punta = Math.abs(k) === r;
      for (const [u, v, sube] of [[k, v0 - r, FONDO], [k, v0 + r, FRENTE], ...(punta ? [] : [[-r, v0 + k, DERECHA], [r, v0 + k, IZQUIERDA]])] as [number, number, 0 | 1 | 2 | 3][]) {
        if (punta && r === de) { pone(u, y, v, () => p.poner(u, y, v, B.TEJA)); } else pone(u, y, v, () => p.forma(u, y, v, B.TECHO, sube));
        if (r < de) pone(u, y - 1, v, () => p.poner(u, y - 1, v, B.TEJA));
      }
    }
  }
}
/** Un cerezo podado: tronco torcido y copa en nube. No tapa nada de lo que ya esté. */
export function cerezo(p: Pincel, u: number, v: number, alto: number, copa: number): void {
  for (let h = 1; h <= alto; h++) p.poner(u + (h > alto - 2 ? 1 : 0), h, v, TRONCO);
  p.poner(u, alto - 1, v, TRONCO);
  const R = Math.ceil(copa);
  for (let h = -2; h <= 2; h++) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (Math.hypot(a, h * 1.8, b) <= copa && !p.hay(u + a, alto + 1 + h, v + b)) p.poner(u + a, alto + 1 + h, v + b, FLORES);
}

/** Un pabellón de siete por siete: postes, papel y un alero que tapa la vereda. */
function pabellon(p: Pincel): void {
  for (let v = 0; v <= 6; v++) for (let u = -3; u <= 3; u++) {
    const r = Math.max(Math.abs(u), Math.abs(v - 3)), punta = Math.abs(u) === 3 && Math.abs(v - 3) === 3;
    p.poner(u, 0, v, r === 3 ? B.PIEDRA : B.ESTERA);
    for (let h = 1; h <= 6 - Math.max(0, r - 1); h++) p.poner(u, h, v, r < 3 ? '' : punta ? TRONCO : h === 1 ? TABLA : B.PAPEL);
    if (r === 3) p.poner(u, 3, v, punta ? TRONCO : B.LACA);
  }
  alero(p, 4, 0, 4, 3, false);
  for (let v = 0; v <= 6; v++) for (let u = -3; u <= 3; u++) if (Math.max(Math.abs(u), Math.abs(v - 3)) === 3) p.poner(u, 4, v, B.TEJA);
  p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, '');
  for (const u of [-2, 2]) p.poner(u, 2, 0, B.CELOSIA);
  for (const u of [-3, 3]) for (const v of [2, 3, 4]) p.poner(u, 2, v, B.CELOSIA);
  p.poner(0, 7, 3, B.FAROL);
}
const casa: Plano = {
  id: 'casa-papel', nombre: 'Pabellón', ancho: 7, fondo: 7, cuantos: 4, lejos: 0.5, alto: 9,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    pabellon(p);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    p.poner(0, 1, 5, ESTANTE); p.poner(2 * k, 1, 5, HOGAR); p.poner(-2 * k, 1, 3, MESA); p.poner(-2 * k, 1, 2, SILLA); p.poner(2 * k, 1, 1, azar() < 0.5 ? MACETA : BARRIL); p.poner(0, 1, 3, ALFOMBRA);
    p.poner(-k, 3, -1, B.FAROL);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'La Taza Tibia', ancho: 7, fondo: 7, cuantos: 1, lejos: 0, alto: 9,
  hacer(p) {
    pabellon(p);
    for (const u of [-1, 0]) p.poner(u, 1, 4, MESA);
    p.poner(-2, 1, 5, HOGAR); p.poner(-1, 1, 5, ESTANTE); p.marcar('barra', 0, 1, 4); p.cama(1, 1, 5, CAMA); p.poner(2, 1, 4, MACETA);
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); }
    p.poner(0, 1, 2, ALFOMBRA); p.marcar('taberna', 0, 1, 2);
    for (const u of [-1, 1]) p.poner(u, 2, -1, B.ESTANDARTE);
    for (const u of [-3, 0, 3]) p.poner(u, 3, -1, B.FAROL);
  },
};
const faroleria: Plano = {
  id: 'faroleria', nombre: 'La farolería', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.3, alto: 9,
  hacer(p) {
    pabellon(p);
    p.poner(0, 1, 4, MESA); p.poner(-1, 1, 4, MESA); p.marcar('faroles', 0, 1, 4); p.poner(-2, 1, 1, ESTANTE); p.poner(2, 1, 1, BARRIL); p.poner(-2, 1, 5, HOGAR);
    p.cama(1, 1, 5, CAMA); p.cama(2, 1, 4, CAMA);
    for (const u of [-2, 0, 2]) p.poner(u, 3, -1, B.FAROL);
  },
};
export const ALREDEDOR: readonly Plano[] = [taberna, { ...casa, cuantos: 1 }, faroleria, casa];
