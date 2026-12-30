import type { Accion } from '../../motor/teclas';
import { AGUJA, type Apertura, CERRADO, COSER, leerApertura, PUNTADAS, TRABAR, TRABAS } from './apertura-reglas';

/** Lo que hace falta mirar del juego para saber por dónde va quien empieza. */
export interface Vista {
  /** Cuántos lleva encima. */
  tiene(id: string): number;
  /** Ya puso uno en el mundo alguna vez. */
  puso(id: string): boolean;
  /** Lleva algún pico. */
  pico: boolean;
  /** Cómo va el primer encargo de Tila. */
  encargo: 'nuevo' | 'aceptado' | 'hecho';
  casa: boolean;
  vecinos: number;
  /** Tiene con qué planear. */
  ala: boolean;
  /** Está parado en otra isla. */
  cruzo: boolean;
  /** Quién vive en la isla a la que conviene ir. */
  destino: string;
  /** Ya habló con Retal, o en este mundo no está. */
  retal?: boolean;
  /** Por dónde va la escena del principio, y cuántas puntadas dio. */
  apertura?: number;
  cosidas?: number;
  tecla(a: Accion): string;
}
export interface Paso {
  id: string;
  titulo: string;
  /** Cómo se hace, con lo que falta. */
  como(v: Vista): string;
  /** Cuánto va y cuánto pide, para la barra. */
  van?(v: Vista): [van: number, de: number];
  hecho(v: Vista): boolean;
  /** Bloques y sistemas sin los que el paso no tiene sentido. */
  pide: readonly string[];
}

export const TRONCO = 'base:tronco', TABLA = 'base:tabla', LANA = 'base:nubita', HOJAS = 'base:fronda', LAMPARA = 'base:lampara';
export const MESA = 'mesa:trabajo', PICO = 'herramientas:pico-madera', PUERTA = 'pueblo:puerta', CAMA = 'pueblo:cama', ESTANDARTE = 'pueblo:estandarte', ALA = 'ala:ala';
/** El primer encargo de la vecina de al lado, y lo que pide. */
export const ENCARGO = 'tila-lena', LENA = 6;
/** El último paso, que está sólo en el Mundo Cosido. */
export const RETAL = 'retal';
const TRONCOS = 3;

const hay = (v: Vista, id: string) => v.tiene(id) > 0 || v.puso(id);
/** Con lo que arranca una partida nueva: el mundo se descose, y juntar troncos sirve para algo que está pasando. */
export const APERTURA: readonly Paso[] = [
  {
    id: 'rotura', titulo: 'Algo se descose', pide: [],
    como: (v) => ((v.apertura ?? 0) < AGUJA ? 'El piso está temblando adelante tuyo. No te acerques todavía.' : 'Una aguja enorme quedó clavada al lado del agujero. Acercate y agarrala con clic derecho.'),
    hecho: (v) => (v.apertura ?? 0) >= TRABAR,
  },
  {
    id: 'trabar', titulo: 'Que no se abra más', pide: [TRONCO],
    como: (v) => (v.tiene(TRONCO) < TRABAS ? `Hacen falta ${TRABAS} troncos para trabarlo. Acercate a un árbol, apuntá al tronco y mantené el clic izquierdo. Pasá por encima de lo que cae.` : 'Ya tenés los troncos. Volvé al agujero y trabalo con clic derecho.'),
    van: (v) => [v.tiene(TRONCO), TRABAS],
    hecho: (v) => (v.apertura ?? 0) >= COSER,
  },
  {
    id: 'coser', titulo: 'Cosé el mundo', pide: [],
    como: () => 'Pisá el aro que brilla, y después el siguiente, de un lado al otro del agujero. Cada paso es una puntada.',
    van: (v) => [v.cosidas ?? 0, PUNTADAS],
    hecho: (v) => (v.apertura ?? 0) >= CERRADO,
  },
];
/** De a uno y en orden. Lo que ya se hizo por cuenta propia se saltea. */
export const PASOS: readonly Paso[] = [
  {
    id: 'troncos', titulo: `Juntá ${TRONCOS} troncos`, pide: [TRONCO],
    como: () => 'Acercate a un árbol, apuntá al tronco y mantené el clic izquierdo. Pasá por encima de lo que cae para guardarlo.',
    van: (v) => [v.tiene(TRONCO), TRONCOS],
    hecho: (v) => v.tiene(TRONCO) >= TRONCOS || v.pico,
  },
  {
    id: 'mesa', titulo: 'Hacé una mesa de trabajo', pide: [MESA, TABLA],
    como: (v) => (v.tiene(MESA) ? 'Elegila en la barra con la rueda del mouse y ponela en el piso con clic derecho.'
      : `Abrí la mochila con ${v.tecla('mochila')} y llená la tabla de 2 × 2 con 4 tablas de madera.${v.tiene(TABLA) < 4 ? ' De cada tronco salen 2 tablas.' : ''}`),
    hecho: (v) => v.puso(MESA) || v.pico,
  },
  {
    id: 'pico', titulo: 'Tu primera herramienta: un pico', pide: [PICO, TABLA, TRONCO],
    como: () => 'Clic derecho en la mesa. En «Recetas» buscá el pico de madera: lleva 3 tablas y 2 troncos. Con él se saca piedra y carbón.',
    hecho: (v) => v.pico,
  },
  {
    id: 'encargo', titulo: 'Conocé a Tila', pide: ['habitantes', LAMPARA],
    como: (v) => (v.encargo === 'nuevo' ? 'Vive acá al lado: la brújula de arriba te la marca. Hablale con clic derecho y aceptá su encargo.'
      : v.tiene(TRONCO) < LENA ? `Juntá ${LENA} troncos para ella. A cambio te da lámparas, que tu casa va a necesitar.` : 'Ya tenés los troncos. Volvé y entregáselos.'),
    van: (v) => (v.encargo === 'nuevo' ? [0, LENA] : [v.tiene(TRONCO), LENA]),
    hecho: (v) => v.encargo === 'hecho' || v.casa,
  },
  {
    id: 'muebles', titulo: 'Hacé una puerta y una cama', pide: [PUERTA, CAMA, LANA, HOJAS],
    como: (v) => {
      if (!hay(v, PUERTA)) return 'La puerta lleva 6 tablas, en la mesa de trabajo.';
      return v.tiene(LANA) < 3 ? `La cama lleva 3 tablas y 3 lanas. Con 3 hojas de árbol se hace 1 lana (tenés ${v.tiene(LANA)}).` : 'Ya tenés la lana: la cama lleva además 3 tablas, en la mesa de trabajo.';
    },
    van: (v) => [Number(hay(v, PUERTA)) + Number(hay(v, CAMA)), 2],
    hecho: (v) => v.casa || (hay(v, PUERTA) && hay(v, CAMA)),
  },
  {
    id: 'casa', titulo: 'Tu casa', pide: [ESTANDARTE, PUERTA, CAMA],
    como: (v) => {
      if (!v.puso(ESTANDARTE)) return v.tiene(ESTANDARTE) ? 'Plantá el estandarte en un lugar despejado: ese pueblo va a ser tuyo.' : 'Hacé un estandarte: 3 troncos, 2 lanas y 1 lingote de cobre, que se funde en un horno.';
      return 'Cerca del estandarte, hacé paredes de 2 de alto y techo, de madera, tierra o lo que tengas, sin huecos y con lugar para 3 × 3 adentro. Poné la puerta, la cama y una lámpara. A la izquierda dice qué falta.';
    },
    hecho: (v) => v.casa,
  },
  {
    id: 'vecino', titulo: 'Tu primer vecino', pide: [CAMA],
    como: () => 'Poné otra cama, en tu casa o en otra igual: cada una necesita 4 lugares de piso. De día, en un ratito, alguien baja del cielo a vivir con vos.',
    hecho: (v) => v.vecinos > 0,
  },
  {
    id: 'ala', titulo: 'Tu ala', pide: [ALA, LANA, TRONCO],
    como: (v) => (v.tiene(ALA) ? `Elegila en la barra y ponétela con clic derecho: queda para siempre. Después, ${v.tecla('saltar')} apretado en el aire es planear.`
      : `En la mesa de trabajo, con 4 lanas y 2 troncos (tenés ${v.tiene(LANA)} y ${v.tiene(TRONCO)}).${v.tiene(LANA) < 4 ? ' Cada lana sale de 3 hojas de árbol.' : ''} Con ella vas a planear de una isla a otra.`),
    hecho: (v) => v.ala,
  },
  {
    id: 'viaje', titulo: 'Tu primer viaje', pide: [],
    como: (v) => `Cruzá a otra isla${v.destino ? `: la brújula te marca la de ${v.destino}` : ''}. Podés hacer un puente de tablas (con ${v.tecla('agacharse')} no te caés), o planear con ${v.tecla('saltar')} apretado. Las columnas de aire te suben.`,
    hecho: (v) => v.cruzo,
  },
  {
    id: RETAL, titulo: 'Alguien remienda el mundo', pide: ['relatos'],
    como: (v) => v.apertura === CERRADO ? 'Seguí el hilo rojo que cruza el cielo: termina en el toldo de Retal, del otro lado de la puntada roja. La brújula también te lo marca. Contale lo de la mano.' : 'La brújula te marca a Retal, en La Costura, bajo un toldo de retazos. Cruzá la puntada roja y hablale: sabe por qué el mundo está hecho de pedazos, y por dónde empezar.',
    hecho: (v) => v.retal !== false,
  },
];

/** `fin`: ya terminó, o la partida es de antes. `puestos`: lo que ya se puso, de lo que miran los pasos. */
export interface Guardado { fin: boolean; hechos: string[]; puestos: string[]; noches: number; /** La escena del principio, si esta partida la tuvo. */ apertura: Apertura | null }
export const nuevo = (): Guardado => ({ fin: false, hechos: [], puestos: [], noches: 0, apertura: null });
export const terminado = (): Guardado => ({ ...nuevo(), fin: true });
const textos = (l: unknown): string[] => (Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : []);
export function leer(d: unknown): Guardado {
  const g = (d ?? {}) as Partial<Guardado>;
  return { fin: g.fin !== false, hechos: textos(g.hechos), puestos: textos(g.puestos), noches: Math.max(0, Number(g.noches) || 0), apertura: leerApertura(g.apertura) };
}
export const posibles = (existe: (que: string) => boolean): Paso[] => PASOS.filter((p) => p.pide.every(existe));
/** Los de esta partida. Con la escena, cortar troncos ya se aprendió ahí, a Retal se lo conoce enseguida y planear llega antes que la casa; sin ella, el orden es el de siempre. */
export function pasosDe(l: readonly Paso[], con: boolean): Paso[] {
  if (!con) return [...l];
  const primero = [RETAL, 'mesa', 'ala'].flatMap((id) => l.filter((p) => p.id === id));
  return [...APERTURA, ...primero, ...l.filter((p) => !primero.includes(p) && p.id !== 'troncos')];
}
export const actual = (g: Guardado, l: readonly Paso[]): Paso | undefined => (g.fin ? undefined : l.find((p) => !g.hechos.includes(p.id)));
/** Anota lo cumplido y devuelve los pasos nuevos, uno atrás de otro. */
export function avanzar(g: Guardado, l: readonly Paso[], v: Vista): Paso[] {
  const nuevos: Paso[] = [];
  for (let p = actual(g, l); p?.hecho(v); p = actual(g, l)) { g.hechos.push(p.id); nuevos.push(p); }
  return nuevos;
}

/** Noches tranquilas, como mucho, mientras no se tiene casa. */
export const NOCHES = 2;
export const hayTregua = (g: Guardado): boolean => !g.fin && !g.hechos.includes('casa') && g.noches < NOCHES;

/** Lo que aparece recién cuando hace falta, y después de cualquiera de qué pasos. */
const HASTA: Readonly<Record<string, readonly string[]>> = {
  'nota:deseos': ['casa'], necesidades: ['casa'], 'nota:relatos': [RETAL],
  'contador:biomas': ['vecino'], 'contador:faros': ['vecino'], 'contador:estacion': ['vecino'], 'contador:clima': ['casa'],
  // La brújula, recién cuando hay algo que señalar; y cada tecla, cuando ya hay para qué usarla.
  brujula: ['coser', 'pico'], 'ayuda:mapa': ['coser', 'pico'], 'ayuda:mochila': ['coser', 'troncos'], 'ayuda:habilidades': ['pico'], 'ayuda:tirar': ['casa'],
};
/** Estos esperan a que haya algo que contar. */
const CUENTAN: readonly string[] = ['contador:monedas', 'contador:cofres', 'contador:cuevas'];
/** ¿Todavía no se muestra? `valor` es lo que diría el contador. */
export function velado(g: Guardado, que: string, valor: () => string | number): boolean {
  if (g.fin) return false;
  const pasos = HASTA[que];
  if (pasos) return !pasos.some((p) => g.hechos.includes(p));
  return CUENTAN.includes(que) && !(parseInt(String(valor()), 10) > 0);
}
