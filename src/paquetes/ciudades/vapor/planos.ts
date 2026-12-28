import { CAMA, chimenea, PUERTA, punta, tramo } from '../partes';
import type { Pincel } from '../pincel';
import type { Azar, Paleta, Plano } from '../tipos';
import { CALDERA, CARTEL, TABLON } from './bloques';

const MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', ALFOMBRA = 'muebles:alfombra', COLGANTE = 'muebles:farol-colgante', HOGAR = 'muebles:hogar', BARRIL = 'vecindad:barril';
const VIGA = 'ciudades:viga', HIERRO = 'ciudades:viga-hierro', COBRE = 'ciudades:chapa-cobre', MEDIA = 'ciudades:chapa-cobre-losa', RUEDA = 'ciudades:engranaje', CLARA = 'canon:clara', OSCURA = 'canon:oscura', TERRACOTA = 'canon:terracota', ESCALON = 'formas:escalera-madera', TECHO = 'formas:techo-madera', LOSA = 'formas:losa-madera', CACTUS = 'canon:cactus';
export const PALETA: Paleta = { calle: ['canon:arena', TERRACOTA], muralla: VIGA, almena: VIGA, poste: VIGA, techo: TECHO, losa: LOSA, teja: 'base:tabla', farol: 'base:lampara', escalera: ESCALON, estandarte: CARTEL };

/** Local de frente alto y recto, más grande que lo que tapa: techo plano, alero de madera y cartel arriba. */
function local(p: Pincel, W: number, D: number, muro: string, frente: number): void {
  for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) {
    const lado = Math.abs(u) === W, punta = v === 0 || v === D;
    p.poner(u, 0, v, lado || punta ? OSCURA : 'base:tabla');
    for (let h = 1; h <= 3; h++) p.poner(u, h, v, lado && punta ? VIGA : lado || punta ? muro : '');
    p.poner(u, 4, v, lado || punta ? VIGA : 'base:tabla');
  }
  // El frente falso, con el borde escalonado.
  for (let u = -W; u <= W; u++) { const alto = frente + (Math.abs(u) <= W - 2 ? 1 : 0); for (let h = 4; h <= alto; h++) p.poner(u, h, 0, muro); p.poner(u, alto + 1, 0, LOSA); p.poner(u, 4, -1, LOSA); }
  p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, '');
  for (const u of [-W, W]) p.poner(u, 2, D >> 1, VENTANA);
  if (W > 2) for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
}
const cartel = (p: Pincel, h: number) => p.poner(0, h, -1, CARTEL);
const estufa = (p: Pincel, u: number, v: number, alto = 6) => { p.poner(u, 1, v, HOGAR); chimenea(p, u, v, alto, HIERRO); };

const cabana: Plano = {
  id: 'cabana', nombre: 'Casa de tablas', ancho: 5, fondo: 5, cuantos: 9, lejos: 0.7,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    local(p, 2, 4, azar() < 0.6 ? TABLON : CLARA, 4 + Math.floor(azar() * 2));
    p.cama(-k, 1, 3, CAMA); estufa(p, k, 3); p.poner(k, 1, 1, azar() < 0.5 ? BARRIL : ESTANTE); p.poner(0, 1, 2, ALFOMBRA); p.poner(0, 3, 2, COLGANTE);
  },
};
const pension: Plano = {
  id: 'pension', nombre: 'La pensión', ancho: 7, fondo: 5, cuantos: 3, lejos: 0.5,
  hacer(p, azar) {
    local(p, 3, 4, azar() < 0.5 ? CLARA : TABLON, 5);
    for (const u of [-2, 2]) p.cama(u, 1, 3, CAMA);
    estufa(p, 0, 3); p.poner(-2, 1, 1, MESA); p.poner(-1, 1, 1, SILLA); p.poner(2, 1, 1, BARRIL); p.poner(0, 3, 2, COLGANTE);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'La Última Caldera', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.05,
  hacer(p) {
    local(p, 3, 6, TABLON, 6); cartel(p, 5);
    for (const u of [-2, -1, 0]) p.poner(u, 1, 4, MESA);
    p.marcar('barra', 0, 1, 4); for (const u of [-2, -1]) p.poner(u, 1, 5, BARRIL); p.poner(0, 1, 5, ESTANTE); p.poner(2, 1, 5, CALDERA);
    p.poner(2, 1, 3, 'muebles:piano'); for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, u < 0 ? SILLA : ''); }
    p.poner(0, 3, 2, COLGANTE); p.poner(0, 3, 4, COLGANTE); p.marcar('taberna', 0, 1, 2);
  },
};
const oficina: Plano = {
  id: 'oficina', nombre: 'La oficina de la ley', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.2,
  hacer(p) {
    local(p, 2, 4, CLARA, 5); cartel(p, 5);
    p.poner(1, 1, 3, MESA); p.marcar('oficina', 1, 1, 3); p.poner(1, 1, 1, SILLA); p.cama(-1, 1, 3, CAMA); p.poner(-1, 1, 1, ESTANTE); p.poner(0, 3, 2, COLGANTE);
  },
};
const telegrafo: Plano = {
  id: 'telegrafo', nombre: 'El telégrafo', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.4,
  hacer(p) {
    local(p, 2, 4, TABLON, 5); cartel(p, 5);
    p.poner(-1, 1, 3, 'muebles:reloj'); p.poner(1, 1, 3, MESA); p.marcar('telegrafo', 1, 1, 3); p.cama(-1, 1, 1, CAMA); p.poner(0, 3, 2, COLGANTE);
    // El poste, con sus aisladores, arriba del techo.
    for (let h = 5; h <= 9; h++) p.poner(0, h, 3, VIGA); for (const u of [-1, 1]) p.poner(u, 8, 3, VIGA);
  },
};
const taller: Plano = {
  id: 'taller', nombre: 'El taller de vapor', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.35, alto: 11,
  hacer(p) {
    local(p, 3, 6, OSCURA, 5); for (const u of [-1, 1]) p.poner(u, 5, -1, RUEDA);
    // El portón queda abierto.
    p.caja(-1, 1, 1, 2, 0, 0, '');
    p.poner(0, 1, 4, 'ciudades:yunque'); p.marcar('yunque', 0, 1, 4); for (const u of [-2, 2]) p.poner(u, 1, 5, CALDERA);
    for (const u of [-2, 2]) for (let h = 5; h <= 9; h++) p.poner(u, h, 5, h === 9 ? HIERRO : COBRE);
    for (const u of [-2, -1, 0, 1, 2]) p.poner(u, 3, 5, u % 2 ? RUEDA : COBRE);
    p.cama(-2, 1, 2, CAMA); p.poner(2, 1, 2, BARRIL); p.poner(0, 3, 2, COLGANTE);
  },
};
/** Tanque de agua sobre cuatro patas. */
const tanque: Plano = {
  id: 'tanque', nombre: 'El tanque de agua', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.7, alto: 14,
  hacer(p) {
    p.caja(-2, 2, 0, 0, 0, 4, TERRACOTA); p.caja(-2, 2, 1, 5, 0, 4, '');
    for (const u of [-2, 2]) for (const v of [0, 4]) p.caja(u, u, 1, 5, v, v, VIGA);
    p.caja(-2, 2, 5, 5, 0, 4, VIGA);
    for (let h = 6; h <= 9; h++) for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) if (Math.abs(u) + Math.abs(v - 2) < 4) p.poner(u, h, v, h === 7 || h === 9 ? HIERRO : TABLON);
    punta(p, 2, 10, 2, TECHO, 'base:tabla', LOSA);
    p.caja(0, 0, 2, 4, 2, 2, COBRE); p.poner(0, 1, 2, BARRIL); p.marcar('tanque', 0, 1, 2);
  },
};

/** La estación: una nave con la caldera grande, y una torre con reloj a la que se sube por adentro. */
const estacion = (fondo: number): Plano => ({
  id: 'estacion', nombre: 'La Gran Estación', ancho: 11, fondo, cuantos: 1, lejos: 0, alto: 17,
  hacer(p) {
    const W = 5, D = fondo - 1, PISO = 6;
    for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) {
      const lado = Math.abs(u) === W, punta = v === 0 || v === D, pilar = (lado && v % 2 === 0) || (punta && u % 2 !== 0 && Math.abs(u) > 1);
      p.poner(u, 0, v, lado || punta ? OSCURA : 'base:tabla');
      for (let h = 1; h < PISO; h++) p.poner(u, h, v, pilar ? HIERRO : lado || punta ? (h === 1 ? OSCURA : TERRACOTA) : '');
      p.poner(u, PISO, v, lado || punta ? COBRE : 'base:tabla');
      if (lado || punta) p.poner(u, PISO + 1, v, (u + v) & 1 ? HIERRO : MEDIA);
    }
    p.caja(-1, 1, 1, 3, 0, 0, ''); for (let u = -4; u <= 4; u++) p.poner(u, 4, -1, MEDIA);
    for (const u of [-4, -2, 2, 4]) p.poner(u, 3, 0, VENTANA); for (const v of [3, 5]) for (const u of [-W, W]) p.poner(u, 3, v, VENTANA);
    // La torre del reloj, encima de la puerta.
    for (let h = PISO; h <= 12; h++) for (let u = -1; u <= 1; u++) for (let v = 0; v <= 2; v++) p.poner(u, h, v, u && v !== 1 ? HIERRO : h % 4 ? CLARA : COBRE);
    p.poner(0, 10, -1, 'ciudades:rueda-mayor'); punta(p, 2, 13, 1, TECHO, 'base:tabla', LOSA);
    cartel(p, 5);
    // La caldera grande contra el fondo izquierdo, con sus chimeneas.
    for (const u of [-4, -3]) { p.poner(u, 1, D - 2, CALDERA); for (let h = PISO + 1; h <= 10 + (u & 1); h++) p.poner(u, h, D - 2, COBRE); }
    p.poner(0, 1, 4, MESA); p.marcar('estacion', 0, 1, 4); p.marcar('sala', 0, 1, 2); p.poner(3, 1, 2, 'vecindad:banco'); p.poner(3, 1, 4, 'vecindad:banco'); p.poner(-3, 1, 2, 'muebles:reloj');
    for (const u of [-2, 2]) p.poner(u, PISO - 1, 4, COLGANTE);
    tramo(p, -2, 0, D - 1, PISO, ESCALON, VIGA); p.marcar('mirador', 0, PISO + 1, 4);
    p.cama(4, 1, D - 2, CAMA); p.cama(-4, 1, 3, CAMA);
  },
});
export const SALONES = [estacion(9), estacion(8)];
export const PLANOS = [taberna, oficina, taller, telegrafo, tanque, { ...pension, cuantos: 1 }, { ...cabana, cuantos: 2 }, { ...pension, cuantos: 2 }, cabana];

/** Una locomotora vieja sobre dos rieles: nadie sabe adónde iba. El medio de la plaza es el piso de la cabina, y se puede subir. */
export function plaza(p: Pincel): void {
  for (let v = -6; v <= 2; v++) { for (const u of [-1, 1]) p.poner(u, 0, v, HIERRO); p.poner(0, 0, v, v % 2 ? 'base:tabla' : 'canon:arena'); }
  // La trompa mira a la entrada: caldera, chimenea y farol.
  for (let v = -5; v <= -1; v++) for (let u = -1; u <= 1; u++) for (let h = 1; h <= 3; h++) p.poner(u, h, v, h === 3 && u ? (v > -5 ? MEDIA : '') : h === 1 || v === -5 || v === -1 ? HIERRO : COBRE);
  for (const [h, id] of [[4, HIERRO], [5, HIERRO], [6, COBRE]] as const) p.poner(0, h, -4, id);
  p.poner(0, 4, -2, COBRE); p.poner(0, 2, -6, 'base:lampara'); for (const u of [-1, 0, 1]) p.poner(u, 1, -6, u ? LOSA : HIERRO);
  // La cabina, abierta a los costados y atrás.
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { p.poner(u, 1, v, HIERRO); if (u && v) for (const h of [2, 3]) p.poner(u, h, v, OSCURA); p.poner(u, 4, v, MEDIA); }
  for (const u of [-1, 1]) p.poner(u, 1, 2, LOSA); p.poner(0, 1, 2, LOSA);
  for (const u of [-2, 2]) for (const v of [-4, -2]) p.poner(u, 1, v, RUEDA);
  p.marcar('corazon', 0, 1, 3);
  for (const s of [-1, 1]) { for (const v of [-4, -3]) p.poner(s * 4, 1, v, v === -4 ? MESA : BARRIL); p.poner(s * 3, 1, 5, CACTUS); }
  for (const v of [0, 2]) p.poner(5, 1, v, 'vecindad:banco');
}
/** Cactus y cajones, y en el primero una pila de lingotes. */
export function patio(p: Pincel, azar: Azar): void {
  p.marcar('patio', 0, 1, 0);
  if ((p.o.lugares.patio?.length ?? 0) < 2) { p.poner(0, 1, 0, COBRE); p.poner(1, 1, 0, COBRE); p.poner(0, 2, 0, MEDIA); p.poner(0, 1, 1, BARRIL); return; }
  const alto = 2 + Math.floor(azar() * 3);
  for (let h = 1; h <= alto; h++) p.poner(0, h, 0, CACTUS);
  if (alto > 2) { p.poner(1, 2, 0, CACTUS); p.poner(1, 3, 0, CACTUS); }
}
