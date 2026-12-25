import { CAMA, chimenea, PUERTA } from '../partes';
import type { Pincel } from '../pincel';
import type { Plano } from '../tipos';
import * as B from './bloques';

const HOGAR = 'muebles:hogar', MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', MACETA = 'muebles:maceta', ALFOMBRA = 'muebles:alfombra', BARRIL = 'vecindad:barril', YUNQUE = 'ciudades:yunque';
export const LUZ = 'volcan:magma';

/** Una nave de siete por siete: ladrillo negro y un techo curvo de chapas de cobre, con costillas de hierro. */
function nave(p: Pincel): void {
  const W = 3, D = 6, H = 3;
  for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) {
    const a = Math.abs(u), punta = !v || v === D, techo = v === 0 || v === 3 || v === D ? B.VIGA : B.COBRE, alta = a === 3 ? H + 1 : a === 2 ? H + 2 : H + 3;
    p.poner(u, 0, v, a === W || punta ? B.LADRILLO : B.LOSETA);
    for (let h = 1; h < alta; h++) p.poner(u, h, v, a === W || punta ? (a === W && punta && h <= H ? B.VIGA : B.LADRILLO) : '');
    p.poner(u, alta, v, techo);
    if (a > 1) p.poner(u, alta + 1, v, `${B.COBRE}-losa`);
  }
  p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, '');
  for (const u of [-1, 0, 1]) p.poner(u, 3, 0, B.VIGA);
  // El ojo de buey del frente, y una ventana a cada costado.
  p.poner(0, H + 1, 0, VENTANA); p.poner(0, H + 1, D, VENTANA);
  for (const u of [-W, W]) p.poner(u, 2, 3, VENTANA);
}
/** Un hogar con su chimenea alta, que termina en un anillo de hierro. */
function fuego(p: Pincel, u: number, v: number): void { p.poner(u, 1, v, HOGAR); chimenea(p, u, v, 8, B.LADRILLO); p.poner(u, 9, v, B.VIGA); }

const casa: Plano = {
  id: 'casa-nave', nombre: 'Casa de cobre', ancho: 7, fondo: 7, cuantos: 4, lejos: 0.5, alto: 9,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    nave(p);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    p.poner(0, 1, 5, ESTANTE); fuego(p, 2 * k, 4);
    p.poner(-2 * k, 1, 3, MESA); p.poner(-2 * k, 1, 2, SILLA); p.poner(2 * k, 1, 1, azar() < 0.5 ? BARRIL : MACETA); p.poner(0, 1, 3, ALFOMBRA);
    p.poner(0, 5, 3, B.FAROL);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'El Último Golpe', ancho: 7, fondo: 7, cuantos: 1, lejos: 0, alto: 9,
  hacer(p) {
    nave(p);
    for (const u of [-1, 0]) p.poner(u, 1, 4, MESA);
    p.poner(-2, 1, 5, BARRIL); p.poner(-1, 1, 5, ESTANTE); p.marcar('barra', 0, 1, 4);
    p.cama(1, 1, 5, CAMA); fuego(p, 2, 4);
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); }
    for (const v of [2, 4]) p.poner(0, 5, v, B.FAROL);
    p.poner(0, 1, 2, ALFOMBRA); p.marcar('taberna', 0, 1, 2);
    for (const u of [-2, 2]) p.poner(u, 2, -1, B.ESTANDARTE);
  },
};
const taller: Plano = {
  id: 'taller', nombre: 'El taller de clavos', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.3, alto: 9,
  hacer(p) {
    nave(p);
    p.poner(0, 1, 3, YUNQUE); p.poner(-1, 1, 5, B.CRISOL); fuego(p, -2, 4); p.poner(2, 1, 1, BARRIL); p.poner(-2, 1, 2, ESTANTE);
    p.cama(1, 1, 5, CAMA); p.cama(2, 1, 4, CAMA); p.poner(0, 5, 3, B.FAROL);
    p.poner(2, 2, -1, B.ESTANDARTE);
  },
};
export const ALREDEDOR: readonly Plano[] = [taberna, { ...casa, cuantos: 1 }, taller, casa];
