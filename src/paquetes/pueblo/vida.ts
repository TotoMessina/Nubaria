import type { Vec3 } from '../../motor/tipos';
import type { Datos } from './gente';
import { igual } from './registro';

/** Puntos de amistad por corazón, y cuántos corazones hay. */
export const POR_CORAZON = 20, CORAZONES = 5;
/** Corazones para contar como amistad, y puntos por charlar una vez al día. */
export const AMIGO = 3, CHARLA = 5;
/** Puntos por un regalo: cualquiera, comida, y su preferido. */
const COMUN = 5, RICO = 9, PREFERIDO = 18;
/** Lo que rinde de más en su oficio quien es tu amigo. */
export const GANAS = 1.15;
/** Días que tarda en crecer, cuántas crías puede haber y días entre una fiesta y otra. */
export const CRECE = 5, /** Días que pasa de bebé, contados antes de cero. */ BEBE = 2, MAX_HIJOS = 3, ENTRE_FIESTAS = 3;

export interface Nota { dia: number; texto: string }
export interface DatosVida {
  /** Amaneceres desde que hay pueblo. */
  dia: number;
  pareja: number | null;
  /** Alguien nuevo de la familia llega cuando haya una cama en casa. */
  llega: boolean;
  /** Quien llega se adopta: ya camina y habla. */
  adopta?: boolean;
  regalos: number;
  /** Día de la última fiesta. */
  fiesta: number;
  titulos: string[];
  /** El que se eligió llevar. */
  titulo: string | null;
  historia: Nota[];
}
export const vidaNueva = (): DatosVida => ({ dia: 1, pareja: null, llega: false, regalos: 0, fiesta: -ENTRE_FIESTAS, titulos: [], titulo: null, historia: [] });
const MAX_NOTAS = 40;
export function anotar(v: DatosVida, texto: string): void { v.historia.push({ dia: v.dia, texto }); if (v.historia.length > MAX_NOTAS) v.historia.shift(); }

/* ---- Amistad ---- */
export const corazones = (d: Datos): number => Math.min(CORAZONES, Math.floor(d.amistad / POR_CORAZON));
export const dibujados = (n: number): string => '♥'.repeat(n) + '♡'.repeat(CORAZONES - n);
export const querer = (d: Datos, puntos: number): void => { d.amistad = Math.max(0, Math.min(CORAZONES * POR_CORAZON, d.amistad + puntos)); };
/** Siempre el mismo, también si viaja a otro archipiélago. */
export const idDe = (d: Datos): string => `pueblo:${d.id}-${d.semilla}`;

const GUSTOS = ['jardin:compota', 'pesca:guiso', 'fauna:tortilla', 'jardin:soplo', 'prisma:cristal', 'cuevas:cristal', 'horizonte:oro', 'pesca:farolito', 'jardin:nabo', 'escarcha:hielo', 'fauna:huevo', 'jardin:baya'];
/** Lo que más le gusta: siempre lo mismo para la misma persona. */
export function gustoDe(d: Datos, existe: (id: string) => boolean): string {
  for (let k = 0; k < GUSTOS.length; k++) { const id = GUSTOS[(d.semilla + d.id * 5 + k) % GUSTOS.length]!; if (existe(id)) return id; }
  return 'base:nubita';
}
export const vale = (id: string, gusto: string, comida: boolean): number => (id === gusto ? PREFERIDO : comida ? RICO : COMUN);

/* ---- Familia ---- */
export const esNino = (d: Datos): boolean => d.edad !== undefined;
/** Quienes viven con vos: tu pareja y las crías hasta que crecen. */
export const enCasa = (v: DatosVida, d: Datos): boolean => d.id === v.pareja || esNino(d);
/** Del tamaño de un adulto, de 0 a 1. */
export const talla = (d: Datos): number => (d.edad === undefined ? 1 : 0.5 + 0.38 * Math.min(1, d.edad / CRECE));

/**
 * La semilla define cara y pelo (ver `aspecto`): piel y pelo salen a la otra parte de la familia, y lo demás es propio.
 */
export function semillaDeCria(de: number, azar: () => number): number {
  const n = (k: number) => Math.floor(azar() * k), piel = Math.floor(de / 8) % 6, pelo = Math.floor(de / 48) % 7;
  return n(8) + 8 * (piel + 6 * (pelo + 7 * (n(4) + 4 * n(400))));
}
/** Camas de tu casa que no son tuyas ni de la familia. */
export const lugares = (camas: readonly Vec3[], gente: readonly Datos[], miCama: Vec3 | null, v: DatosVida): Vec3[] =>
  camas.filter((c) => !igual(c, miCama) && !gente.some((d) => enCasa(v, d) && igual(d.cama, c)));
/** Trae a la familia a las camas de tu casa. Si había alguien, cambia de cama con quien llega. */
export function juntar(camas: readonly Vec3[], gente: Datos[], miCama: Vec3 | null, v: DatosVida): void {
  for (const d of gente) {
    if (!enCasa(v, d) || camas.some((c) => igual(c, d.cama))) continue;
    const c = lugares(camas, gente, miCama, v)[0];
    if (!c) return;
    const otro = gente.find((x) => igual(x.cama, c));
    if (otro) otro.cama = d.cama;
    d.cama = c;
  }
}

/* ---- Títulos ---- */
export interface Hechos { amigos: number; mejores: number; hijos: number; grandes: number; vecinos: number; rango: number; /** Contadores completos, por ejemplo los faros. */ completo: (id: string) => boolean }
export interface Titulo { id: string; nombre: string; como: string; cumple(v: DatosVida, h: Hechos): boolean }
export const SOLES_TITULO = 10, TITULOS_POR_CORAZON = 5;
export const TITULOS: readonly Titulo[] = [
  { id: 'piedra', nombre: 'Primera Piedra', como: 'tené 3 vecinos', cumple: (_, h) => h.vecinos >= 3 },
  { id: 'manos', nombre: 'Manos Abiertas', como: 'hacé 5 regalos', cumple: (v) => v.regalos >= 5 },
  { id: 'amistad', nombre: 'Buena Compañía', como: 'llegá a 3 corazones con alguien', cumple: (_, h) => h.amigos >= 1 },
  { id: 'intima', nombre: 'Corazón Leal', como: 'llegá a 5 corazones con alguien', cumple: (_, h) => h.mejores >= 1 },
  { id: 'alma', nombre: 'Alma del Pueblo', como: 'tené 5 amistades de 3 corazones', cumple: (_, h) => h.amigos >= 5 },
  { id: 'pareja', nombre: 'Vida Compartida', como: 'formá una pareja', cumple: (v) => v.pareja !== null },
  { id: 'cria', nombre: 'Hogar con Risas', como: 'agrandá la familia', cumple: (_, h) => h.hijos >= 1 },
  { id: 'llena', nombre: 'Casa Llena', como: `criá a ${MAX_HIJOS}`, cumple: (_, h) => h.hijos >= MAX_HIJOS },
  { id: 'raices', nombre: 'Raíces', como: 'acompañá a alguien de tu familia hasta que crezca', cumple: (_, h) => h.grandes >= 1 },
  { id: 'mando', nombre: 'Voz de las Islas', como: 'llegá a Señorío', cumple: (_, h) => h.rango >= 1 },
  { id: 'corona', nombre: 'Corona del Cielo', como: 'llegá a Imperio', cumple: (_, h) => h.rango >= 4 },
  { id: 'faros', nombre: 'Guarda de los Faros', como: 'encendé todos los faros', cumple: (_, h) => h.completo('faros') },
  { id: 'biomas', nombre: 'Viento Viajero', como: 'descubrí todos los biomas', cumple: (_, h) => h.completo('biomas') },
  { id: 'cuevas', nombre: 'Luz en lo Hondo', como: 'abrí el cofre de todas las cuevas', cumple: (_, h) => h.completo('cuevas') },
  { id: 'vecindad', nombre: 'Puertas Abiertas', como: 'llegá a 3 corazones con todos los pueblos vecinos', cumple: (_, h) => h.completo('vecindad') },
  { id: 'tiempo', nombre: 'Veinte Amaneceres', como: 'viví 20 días en tu pueblo', cumple: (v) => v.dia > 20 },
];
/** Los que se acaban de ganar. Los agrega a la lista. */
export function ganados(v: DatosVida, h: Hechos): Titulo[] {
  const l = TITULOS.filter((t) => !v.titulos.includes(t.id) && t.cumple(v, h));
  v.titulos.push(...l.map((t) => t.id));
  return l;
}
export const tituloDe = (v: DatosVida): string => TITULOS.find((t) => t.id === v.titulo)?.nombre ?? '';

/* ---- Lo que se dice ---- */
/** Confidencias, una lista por corazón. */
const DICHOS: readonly (readonly string[])[] = [
  [],
  ['Pensé que acá no iba a conocer a nadie. Me alegra haberme equivocado.', 'Te vi trabajar el otro día. No parás nunca.', 'Me estoy acostumbrando a verte pasar.'],
  ['Antes vivía en una isla tan chica que me sabía cada piedra de memoria.', 'De noche dejo la ventana entornada, para escuchar el viento.', 'Le tenía miedo a la bruma. Desde que hay luces, casi nada.'],
  ['Si algún día necesitás una mano, golpeá mi puerta. A la hora que sea.', 'Conté de vos en una carta. Puse que acá tengo una amistad de verdad.', 'Trabajo con más ganas desde que tenemos esta amistad.'],
  ['Hay cosas que sólo te cuento a vos. Vine buscando dónde empezar de nuevo.', 'Cuando salís de viaje miro el cielo hasta que volvés. No se lo digas a nadie.', 'Guardo la sombrilla con la que llegué, pero ya no pienso usarla.'],
  ['No me imagino este lugar sin vos.', 'Si me preguntan dónde queda mi casa, pienso en este pueblo y en tu cara.', 'Con vos hasta el silencio es cómodo.'],
];
const PAREJA = ['Dejé algo caliente para cuando vuelvas.', 'Anoche hablabas en sueños. Algo de un barco.', 'Me gusta cómo quedó la casa. Me gusta más con vos adentro.', '¿Te acordás de cuando ni sabías mi nombre?', 'Volvé antes de que oscurezca, si podés.'];
const GORJEOS = ['(Te agarra un dedo y no lo suelta.)', '¡Agú!', '(Señala la lámpara, muy en serio.)', '(Se ríe de algo que sólo ve desde ahí abajo.)'];
const NINO = ['¡Hoy vi una mariposa así de grande!', '¿Las nubes se pueden comer?', 'Cuando sea grande voy a manejar el barco.', '¿Me traés algo de tu viaje? ¡Lo que sea!', 'Gané la carrera hasta el estandarte. Corría contra el viento, nada más.'];
const GRANDE = ['Todavía me acuerdo de cuando no llegaba a la mesa.', 'Aprendí casi todo mirándote.', 'Paso a comer un día de estos. Guardame lugar.'];
export function dicho(v: DatosVida, d: Datos, azar: () => number): string | undefined {
  const l = esNino(d) ? (d.edad! < 0 ? GORJEOS : NINO) : d.id === v.pareja ? PAREJA : d.hijo ? GRANDE : DICHOS[corazones(d)]!;
  return l[Math.floor(azar() * l.length)];
}
