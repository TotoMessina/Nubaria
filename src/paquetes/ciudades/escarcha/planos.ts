import { CAMA, chimenea, cuerpo, punta, type Cuerpo } from '../partes';
import { DERECHA, FONDO, FRENTE, IZQUIERDA, type Pincel } from '../pincel';
import type { Azar, Plano } from '../tipos';
import * as B from './bloques';

const HOGAR = 'muebles:hogar', MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', COLGANTE = 'muebles:farol-colgante', PARED = 'muebles:farol-pared', VENTANA = 'muebles:ventana', BARRIL = 'vecindad:barril', NIEVE = 'escarcha:nieve', HIELO = 'escarcha:farol', ESCALERA = 'formas:escalera-piedra';
const CASA = { alto: 3, muro: B.TABLON, zocalo: B.SILLAR, poste: B.VIGA, piso: 'base:tabla', techo: B.TECHO, teja: B.TEJA, ventana: VENTANA, remate: B.REMATE } as const;
const PIEDRA = { ...CASA, muro: B.SILLAR } as const;

/** Ventanas a los dos costados, en esos pasos hacia adentro. */
const ventanas = (p: Pincel, W: number, vs: readonly number[], h = 2) => { for (const v of vs) for (const u of [-W, W]) p.poner(u, h, v, VENTANA); };
const casa = (p: Pincel, ancho: number, fondo: number, mas: Partial<Cuerpo> = {}) => {
  const alta = cuerpo(p, { ...CASA, ancho, fondo, ...mas });
  // Algo de nieve que quedó en el borde de abajo del techo.
  return alta;
};
/** Fogón contra la pared del fondo, con su chimenea. */
const fuego = (p: Pincel, u: number, v: number, alta: number) => { p.poner(u, 1, v, HOGAR); chimenea(p, u, v, alta + 1, B.SILLAR); };

const chica: Plano = {
  id: 'casa-chica', nombre: 'Casa', ancho: 5, fondo: 5, cuantos: 9, lejos: 0.7,
  hacer(p, azar) {
    const alta = casa(p, 5, 5, azar() < 0.4 ? PIEDRA : {}), k = azar() < 0.5 ? 1 : -1;
    ventanas(p, 2, [2]);
    p.cama(-k, 1, 3, CAMA);
    fuego(p, k, 3, alta);
    p.poner(k, 1, 1, BARRIL);
    p.poner(0, 1, 2, B.PIEL);
    p.poner(0, 4, 2, COLGANTE);
  },
};
const larga: Plano = {
  id: 'casa-larga', nombre: 'Casa de familia', ancho: 5, fondo: 7, cuantos: 4, lejos: 0.6,
  hacer(p, azar) {
    const alta = casa(p, 5, 7, azar() < 0.3 ? PIEDRA : {}), k = azar() < 0.5 ? 1 : -1;
    ventanas(p, 2, [2, 4]);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    fuego(p, k, 2, alta - 2);
    p.poner(-k, 1, 1, MESA); p.poner(-k, 1, 2, SILLA);
    p.poner(0, 1, 3, B.PIEL);
    p.poner(0, 4, 3, COLGANTE);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'El Cuerno Tibio', ancho: 7, fondo: 9, cuantos: 1, lejos: 0.05,
  hacer(p) {
    const alta = casa(p, 7, 9);
    ventanas(p, 3, [2, 4, 6]);
    for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
    // La barra, con los barriles atrás.
    for (let u = -2; u <= 1; u++) p.poner(u, 1, 6, MESA);
    for (const u of [-2, -1, 1]) p.poner(u, 1, 7, BARRIL);
    p.poner(0, 1, 7, ESTANTE);
    p.marcar('barra', 0, 1, 6);
    for (const v of [2, 4]) { p.poner(2, 1, v, MESA); p.poner(1, 1, v, SILLA); }
    p.poner(2, 1, 3, SILLA);
    p.poner(-2, 1, 2, MESA); p.poner(-1, 1, 2, SILLA);
    fuego(p, -2, 4, alta - 4);
    p.poner(0, 1, 4, B.PIEL);
    for (const v of [2, 6]) p.poner(0, 5, v, COLGANTE);
    p.marcar('taberna', 0, 1, 3);
    for (const u of [-2, 2]) p.poner(u, 3, -1, B.ESTANDARTE);
    p.poner(2, 1, -1, BARRIL);
  },
};
const herreria: Plano = {
  id: 'herreria', nombre: 'La herrería', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.3,
  hacer(p) {
    const alta = casa(p, 7, 7, PIEDRA);
    // El frente abierto, con dos postes: el calor tiene que salir.
    for (let u = -2; u <= 2; u++) for (let h = 1; h <= 3; h++) p.poner(u, h, 0, Math.abs(u) === 2 && h < 4 ? B.VIGA : '');
    p.caja(-3, 3, 0, 0, 0, 6, B.SILLAR);
    ventanas(p, 3, [3]);
    for (const u of [-1, 0, 1]) p.poner(u, 1, 5, u ? HOGAR : B.FOGON);
    p.caja(-1, 1, 3, 3, 5, 5, B.SILLAR); chimenea(p, 0, 5, alta + 1, B.SILLAR);
    p.poner(0, 2, 5, '');
    p.poner(0, 1, 3, B.YUNQUE); p.marcar('yunque', 0, 1, 3);
    p.poner(-2, 1, 4, BARRIL); p.poner(2, 1, 4, BARRIL); p.poner(2, 1, 2, MESA);
    p.poner(-2, 1, 2, 'base:pizarra');
    p.cama(2, 1, 5, CAMA);
  },
};
const memoria: Plano = {
  id: 'memoria', nombre: 'Casa de la Memoria', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.35,
  hacer(p) {
    casa(p, 7, 7, PIEDRA);
    ventanas(p, 3, [3]);
    for (const u of [-2, -1, 1, 2]) p.poner(u, 1, 5, ESTANTE);
    for (const u of [-2, -1, 0, 1, 2]) p.poner(u, 2, 5, ESTANTE);
    p.poner(0, 1, 5, ESTANTE);
    for (const h of [1, 2]) p.poner(-2, h, 2, ESTANTE);
    p.cama(2, 1, 2, CAMA);
    p.poner(0, 1, 3, B.ATRIL); p.marcar('atril', 0, 1, 3);
    for (const u of [-1, 1]) p.poner(u, 1, 3, 'muebles:farol-mesa');
    p.poner(0, 5, 3, COLGANTE);
    p.poner(-2, 1, -1, B.RUNA); p.marcar('runa', -2, 1, -1);
  },
};
const telar: Plano = {
  id: 'telar', nombre: 'El telar', ancho: 5, fondo: 7, cuantos: 1, lejos: 0.4,
  hacer(p) {
    casa(p, 5, 7);
    ventanas(p, 2, [2, 4]);
    p.poner(-1, 1, 5, B.TELAR); p.marcar('telar', -1, 1, 5);
    p.cama(1, 1, 5, CAMA);
    p.poner(1, 1, 2, B.PANO); p.poner(1, 2, 2, 'base:nubita'); p.poner(1, 1, 1, 'base:nubita');
    p.poner(-1, 1, 1, MESA); p.poner(-1, 1, 2, BARRIL);
    p.poner(0, 4, 3, COLGANTE);
    p.poner(1, 3, -1, B.ESTANDARTE);
  },
};
const ahumadero: Plano = {
  id: 'ahumadero', nombre: 'El ahumadero', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.85,
  hacer(p) {
    const alta = casa(p, 5, 5);
    p.poner(-1, 1, 3, B.SECADERO); p.poner(-1, 1, 1, B.SECADERO); p.marcar('secadero', -1, 1, 1);
    fuego(p, 1, 3, alta);
    p.poner(1, 1, 1, BARRIL);
  },
};
/** Torre hueca con una escalera que da la vuelta hasta la campana. */
const torre: Plano = {
  id: 'torre', nombre: 'Torre de la vigilia', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.7,
  hacer(p) {
    const ALTO = 8;
    for (let v = 0; v <= 4; v++) for (let u = -2; u <= 2; u++) for (let h = 0; h <= ALTO; h++) p.poner(u, h, v, h && Math.abs(u) < 2 && v > 0 && v < 4 ? '' : B.SILLAR);
    for (const v of [0, 4]) for (const u of [-2, 2]) for (let h = 1; h <= ALTO; h++) p.poner(u, h, v, B.VIGA);
    p.poner(0, 1, 0, 'vecindad:puerta'); p.poner(0, 2, 0, '');
    // Cada lado sube uno y cada esquina es un descanso.
    const vuelta = [[1, 2, FONDO, 1, 3], [0, 3, IZQUIERDA, -1, 3], [-1, 2, FRENTE, -1, 1], [0, 1, DERECHA, 1, 1]] as const;
    for (let n = 1; n <= ALTO; n++) { const [u, v, sube, a, b] = vuelta[(n - 1) % 4]!; p.forma(u, n, v, ESCALERA, sube); p.poner(a, n, b, B.SILLAR); }
    for (let h = 1; h <= ALTO; h++) p.poner(0, h, 2, B.VIGA);
    for (const [u, h, v] of [[-2, 4, 2], [2, 6, 2], [0, 5, 4]] as const) p.poner(u, h, v, VENTANA);
    // El mirador.
    for (let v = -1; v <= 5; v++) for (let u = -3; u <= 3; u++) {
      const fuera = Math.abs(u) === 3 || v === -1 || v === 5;
      if (fuera || Math.abs(u) === 2 || v === 0 || v === 4) p.poner(u, ALTO, v, B.SILLAR);
      if (fuera) { p.poner(u, ALTO + 1, v, B.SILLAR); if ((u + v) & 1) p.poner(u, ALTO + 2, v, B.SILLAR); }
    }
    for (const v of [0, 4]) for (const u of [-2, 2]) for (let h = 1; h <= 4; h++) p.poner(u, ALTO + h, v, B.VIGA);
    punta(p, 3, ALTO + 5, 2, B.TECHO, B.TEJA);
    p.poner(0, ALTO + 4, 2, B.VIGA);
    p.poner(0, ALTO + 3, 2, B.CAMPANA); p.marcar('campana', 0, ALTO + 3, 2);
    p.poner(-2, ALTO + 1, 2, HIELO);
    p.marcar('torre', 0, 1, -2); p.marcar('mirador', 0, ALTO + 1, 2);
    p.poner(1, 3, -1, B.ESTANDARTE);
  },
};

/** Gran salón, con un fuego largo, el sillón de la guardiana y una cripta abajo. */
const salon = (fondo: number): Plano => ({
  id: 'salon', nombre: 'Salón del Fuego', ancho: 9, fondo, cuantos: 1, lejos: 0,
  hacer(p) {
    const D = fondo - 1, atras = D - 1;
    cuerpo(p, { ...CASA, ancho: 9, fondo, alto: 4 });
    // Dos puertas, postes a la vista y contrafuertes.
    for (let v = 0; v <= D; v += 2) for (const u of [-4, 4]) for (let h = 1; h <= 4; h++) p.poner(u, h, v, B.VIGA);
    ventanas(p, 4, Array.from({ length: (D - 2) >> 1 }, (_, i) => i * 2 + 1), 3);
    for (const u of [-1, 1]) for (let h = 1; h <= 4; h++) p.poner(u, h, 0, B.VIGA);
    for (const u of [-3, 3]) p.poner(u, 3, -1, B.ESTANDARTE);
    for (const u of [-1, 1]) p.poner(u, 3, -1, PARED);
    // El fuego y las mesas largas.
    const tabique = atras - 1, largo = tabique - 2;
    for (let v = 3; v <= largo - 1; v++) p.poner(0, 1, v, B.FOGON);
    for (let v = 2; v <= largo; v++) for (const s of [-1, 1]) { p.poner(s * 2, 1, v, MESA); p.poner(s * 3, 1, v, SILLA); }
    for (let v = 2; v < tabique; v += 3) for (let u = -3; u <= 3; u++) p.poner(u, 5, v, B.VIGA);
    for (let v = 2; v < tabique; v += 3) for (const u of [-2, 2]) p.poner(u, 4, v, COLGANTE);
    // Atrás del sillón, una pared con el paso a la escalera.
    for (let u = -2; u <= 3; u++) for (let h = 1; h <= 5; h++) p.poner(u, h, tabique, B.TABLON);
    p.poner(0, 1, tabique - 1, B.TRONO); p.marcar('trono', 0, 1, tabique - 1);
    for (const u of [-2, 2]) p.poner(u, 3, tabique - 1, B.ESTANDARTE);
    p.poner(3, 1, atras, 'muebles:farol-mesa');
    // La cripta: una caja de piedra, y la escalera que baja hacia un costado.
    for (let v = 1; v <= D; v++) for (let u = -4; u <= 4; u++) for (let h = -5; h <= -1; h++) {
      const orilla = Math.abs(u) === 4 || v === 1 || v === D, sala = v < tabique, corredor = v === atras && u >= -3 && u <= 3;
      p.poner(u, h, v, !orilla && h > -4 - 0 && h < 0 && (sala || corredor) ? '' : B.SILLAR);
    }
    for (let u = -3; u <= 3; u++) p.poner(u, -4, atras, B.SILLAR);
    [-2, -1, 0, 1].forEach((u, k) => { p.forma(u, -k, atras, ESCALERA, IZQUIERDA); for (let h = -k - 1; h >= -4; h--) p.poner(u, h, atras, B.SILLAR); });
    p.caja(-3, -3, -3, -1, atras, atras, B.SILLAR); p.caja(-1, 1, 0, 0, atras, atras, '');
    p.forma(0, -2, atras, ESCALERA, IZQUIERDA); p.forma(-1, -1, atras, ESCALERA, IZQUIERDA);
    for (const h of [-3, -2]) p.poner(2, h, tabique, B.REJA);
    p.marcar('reja', 2, -3, tabique);
    p.poner(3, -2, atras, PARED);
    const medio = Math.max(3, Math.floor((tabique + 1) / 2));
    p.poner(0, -3, medio, B.LENTE); p.marcar('lente', 0, -3, medio);
    for (const u of [-3, 3]) for (const v of [2, tabique - 1]) if (!(u === 3 && v > 2)) { p.caja(u, u, -3, -2, v, v, B.VIGA); p.poner(u, -1, v, HIELO); }
    p.poner(0, -3, 2, B.RUNA); p.marcar('quinta', 0, -3, 2);
  },
});
export const SALONES = [salon(11), salon(9)];
export const PLANOS = [taberna, herreria, memoria, torre, telar, { ...larga, cuantos: 1 }, ahumadero, { ...larga, cuantos: 3 }, chica];

/** El fuego que no se apaga, en su tarima, con cuatro faroles de hielo y dos puestos de feria. `v` crece hacia el lado del salón. */
export function plaza(p: Pincel): void {
  for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) {
    const r = Math.max(Math.abs(u), Math.abs(v));
    if (r === 2 && Math.abs(u) + Math.abs(v) === 4) { p.poner(u, 1, v, B.SILLAR); p.poner(u, 2, v, 'muebles:farol-mesa'); } else if (r < 2) p.poner(u, 0, v, B.SILLAR);
  }
  p.poner(0, 1, 0, B.COPA); p.marcar('fuego', 0, 1, 0);
  for (const s of [-1, 1]) {
    // Mostrador con toldo.
    for (const v of [-4, -3]) p.poner(s * 4, 1, v, MESA);
    p.poner(s * 4, 2, -4, 'muebles:farol-mesa');
    p.poner(s * 5, 1, -3, B.VIGA); p.poner(s * 5, 2, -3, B.VIGA);
    for (const [u, v] of [[4, -4], [4, -3], [5, -3]] as const) p.poner(s * u, 3, v, v === -4 ? 'base:nubita' : B.PANO);
    p.poner(s * 3, 1, 5, B.RUNA); p.marcar('runa', s * 3, 1, 5);
  }
  for (const v of [0, 2]) p.poner(5, 1, v, 'vecindad:banco');
}
/** Un pino con nieve; en el primero, una de las piedras. */
export function patio(p: Pincel, azar: Azar): void {
  if (!p.o.lugares.patio) { p.marcar('patio', 0, 1, 0); p.poner(0, 1, 0, B.RUNA); p.marcar('runa', 0, 1, 0); return; }
  const alto = 4 + Math.floor(azar() * 2);
  for (let h = 1; h <= alto; h++) p.poner(0, h, 0, 'base:tronco');
  for (let h = 2; h <= alto + 1; h++) { const r = h > alto ? 0 : (alto - h) % 2 ? 1 : h < alto - 1 ? 1 : 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) if (u || v || h > alto) if (Math.abs(u) + Math.abs(v) <= r + (h % 2)) p.poner(u, h, v, 'base:fronda'); }
  p.poner(0, alto + 2, 0, NIEVE);
}
