import type { Nota } from '../../motor/sonido';
import type { Color } from '../../motor/tipos';
import type { Cosa } from './formas';

/** Algo que crece o quedó tirado en un suelo. */
export interface Siembra {
  cosa: Cosa;
  /** De cada mil lugares, en cuántos hay una, donde abunda. */
  por: number;
  /** Crece por manchones: qué parte del suelo se queda sin ninguna. Sin esto, está pareja. */
  ralea?: number;
  tam: readonly [number, number];
  /** Pide lugar parejo alrededor, y se ve de más lejos. */
  grande?: true;
  /** Es chata y ancha: en un borde quedaría en el aire. */
  llana?: true;
  /** Cuelga de las hojas de un árbol en vez de estar en el suelo. */
  cuelga?: true;
}
/** Lo que flota en el aire. Velocidades en metros por segundo. */
export interface Aire { colores: readonly [Color, Color]; /** De 0 a 1: cuántas de todas las motas. */ cuantas: number; sube: number; corre: number; mece: number; tam: number; alfa: number; /** Pétalo que gira, o punto redondo. */ petalo?: true; /** De 0 a 1: cuánto se prende y se apaga. */ titila?: number; /** Brilla sola: de noche no se oscurece. */ brilla?: true }
/** Una voz del lugar: suena cada tantos segundos. `noche`: sólo de noche, o sólo de día. */
export interface Voz { notas: readonly Nota[]; noche?: boolean }
export interface Sonido { /** El aire de fondo. */ tono: number; volumen: number; cada: readonly [number, number]; voces: readonly Voz[] }
export interface Sector { siembra: readonly Siembra[]; aire: Aire; sonido: Sonido; /** Rueda con el viento. */ rueda?: Cosa }

const n = (tono: number, hasta: number, dura: number, volumen: number, demora = 0, onda: OscillatorType = 'sine'): Nota => ({ tono, hasta, dura, volumen, demora, onda });
/** El mismo sonido varias veces seguidas. */
const veces = (k: number, cada: number, f: (i: number) => Nota): Nota[] => Array.from({ length: k }, (_, i) => { const q = f(i); return { ...q, demora: (q.demora ?? 0) + i * cada }; });
const grillo: Voz = { noche: true, notas: veces(4, 0.09, () => n(4200, 4300, 0.05, 0.006)) };
const pajaro: Voz = { noche: false, notas: [n(2300, 3100, 0.09, 0.012), n(2900, 2300, 0.11, 0.012, 0.13), n(2600, 3300, 0.08, 0.01, 0.3)] };

/** Por bioma, según el suelo que haya: así también vale para los retazos de un dominio adentro de otro. */
export const SECTORES: Readonly<Record<string, Sector>> = {
  bosque: {
    siembra: [{ cosa: 'trigo', por: 330, ralea: 0.5, tam: [1.06, 1.56] }, { cosa: 'amapola', por: 105, ralea: 0.45, tam: [1, 1.5] }, { cosa: 'margarita', por: 90, ralea: 0.4, tam: [1, 1.62] }, { cosa: 'cerco', por: 2.08, tam: [0.95, 1.05], grande: true }, { cosa: 'fardo', por: 1.17, tam: [0.9, 1.1], grande: true }],
    aire: { colores: ['#fff8e0', '#ffe9a8'], cuantas: 0.45, sube: 0.12, corre: 0.5, mece: 0.7, tam: 0.045, alfa: 0.7 },
    sonido: { tono: 520, volumen: 0.006, cada: [6, 15], voces: [pajaro, { noche: false, notas: [n(1900, 1950, 0.12, 0.011), n(1500, 1480, 0.2, 0.011, 0.18)] }, grillo] },
  },
  voltaje: {
    siembra: [{ cosa: 'tuercas', por: 33, tam: [1.04, 1.69] }, { cosa: 'cable', por: 39, ralea: 0.3, tam: [1.04, 1.82], llana: true }, { cosa: 'charco', por: 21, ralea: 0.4, tam: [0.91, 2.21], llana: true }, { cosa: 'baliza', por: 10.5, tam: [1.17, 1.43] }, { cosa: 'panel', por: 3.08, tam: [0.85, 1.2], grande: true }],
    aire: { colores: ['#5ff0ff', '#ff7ac8'], cuantas: 0.5, sube: 0.35, corre: 0.15, mece: 0.25, tam: 0.035, alfa: 0.95, titila: 0.9, brilla: true },
    sonido: { tono: 118, volumen: 0.03, cada: [5, 13], voces: [{ notas: [n(1320, 1320, 0.05, 0.012, 0, 'square'), n(1760, 1760, 0.06, 0.01, 0.09, 'square')] }, { notas: veces(3, 0.05, (i) => n(2600 - i * 500, 300, 0.04, 0.012, 0, 'sawtooth')) }, { notas: [n(98, 92, 0.9, 0.03, 0, 'triangle')] }] },
  },
  canon: {
    siembra: [{ cosa: 'seca', por: 105, ralea: 0.35, tam: [0.91, 1.82] }, { cosa: 'piedras', por: 51, tam: [0.78, 1.95] }, { cosa: 'tuna', por: 24, ralea: 0.35, tam: [1.04, 1.95] }, { cosa: 'huesos', por: 2.08, tam: [0.8, 1.35], grande: true }, { cosa: 'tablon', por: 1.12, tam: [0.95, 1.1], grande: true }],
    aire: { colores: ['#f0b47a', '#d98a52'], cuantas: 0.8, sube: 0.02, corre: 2.6, mece: 0.3, tam: 0.05, alfa: 0.4 },
    sonido: { tono: 340, volumen: 0.022, cada: [9, 22], voces: [{ noche: false, notas: [n(1500, 850, 0.9, 0.012)] }, { notas: veces(9, 0.045, () => n(3000, 2500, 0.03, 0.007, 0, 'triangle')) }, grillo] },
    rueda: 'rodadora',
  },
  selva: {
    siembra: [{ cosa: 'helecho', por: 128, ralea: 0.25, tam: [0.945, 2.03] }, { cosa: 'orejas', por: 51, ralea: 0.35, tam: [1.08, 2.16] }, { cosa: 'heliconia', por: 33, ralea: 0.4, tam: [1.08, 1.76] }, { cosa: 'liana', por: 82.5, tam: [1.08, 1.76], cuelga: true }, { cosa: 'gigante', por: 4.5, tam: [0.8, 1.35], grande: true }],
    aire: { colores: ['#d8f08a', '#8fd06a'], cuantas: 0.6, sube: -0.18, corre: 0.18, mece: 0.6, tam: 0.05, alfa: 0.75 },
    sonido: { tono: 780, volumen: 0.01, cada: [3, 9], voces: [{ noche: false, notas: veces(4, 0.16, (i) => n(900 + i * 90, 1250 + i * 90, 0.11, 0.012)) }, { notas: [n(420, 300, 0.12, 0.018, 0, 'triangle'), n(420, 290, 0.14, 0.018, 0.2, 'triangle')] }, { noche: false, notas: [n(3300, 1700, 0.35, 0.01)] }, grillo, { noche: true, notas: veces(3, 0.22, () => n(210, 330, 0.12, 0.016, 0, 'triangle')) }] },
  },
  noche: {
    siembra: [{ cosa: 'velas', por: 13, ralea: 0.3, tam: [1.03, 1.61] }, { cosa: 'zarza', por: 45, ralea: 0.35, tam: [0.92, 1.72] }, { cosa: 'calabaza', por: 16, ralea: 0.5, tam: [0.805, 1.84] }, { cosa: 'lapida', por: 3.74, tam: [0.85, 1.15], grande: true }, { cosa: 'farola', por: 1.1, tam: [0.95, 1.1], grande: true }],
    aire: { colores: ['#b48cff', '#7ad0ff'], cuantas: 0.3, sube: 0.1, corre: 0.12, mece: 0.9, tam: 0.075, alfa: 0.8, titila: 0.8, brilla: true },
    sonido: { tono: 230, volumen: 0.02, cada: [8, 20], voces: [{ notas: [n(430, 390, 0.32, 0.018), n(390, 340, 0.6, 0.018, 0.45)] }, { notas: [n(180, 150, 1.4, 0.014, 0, 'triangle')] }, { notas: [n(1244, 1244, 1.3, 0.006), n(932, 932, 1.6, 0.006, 0.5)] }] },
  },
  escarcha: {
    siembra: [{ cosa: 'helada', por: 88.2, ralea: 0.35, tam: [1.01, 2.03] }, { cosa: 'bayas', por: 27.3, ralea: 0.35, tam: [1.16, 2.03] }, { cosa: 'hielos', por: 23.1, ralea: 0.4, tam: [1.01, 2.61] }, { cosa: 'huellas', por: 10.5, tam: [1.3, 1.74], llana: true }, { cosa: 'muneco', por: 0.6, tam: [0.85, 1.1], grande: true }],
    aire: { colores: ['#ffffff', '#d5ecff'], cuantas: 0.7, sube: -0.4, corre: 0.45, mece: 0.45, tam: 0.04, alfa: 0.85 },
    sonido: { tono: 470, volumen: 0.02, cada: [10, 24], voces: [{ notas: [n(2093, 2093, 0.9, 0.006), n(2637, 2637, 1.1, 0.005, 0.12)] }, { notas: [n(300, 170, 0.1, 0.014, 0, 'triangle')] }, { noche: true, notas: [n(330, 520, 0.7, 0.01), n(520, 390, 1.2, 0.01, 0.7)] }] },
  },
  palmares: {
    siembra: [{ cosa: 'duna', por: 128, ralea: 0.5, tam: [0.98, 1.82] }, { cosa: 'caracola', por: 22.1, tam: [0.98, 2.1] }, { cosa: 'estrella', por: 15.3, tam: [0.98, 1.96] }, { cosa: 'coco', por: 11.9, tam: [1.26, 1.68] }, { cosa: 'red', por: 1.53, tam: [0.95, 1.1], grande: true }, { cosa: 'bote', por: 1.53, tam: [0.9, 1.2], grande: true }],
    aire: { colores: ['#ffffff', '#c9f6ff'], cuantas: 0.4, sube: 0.05, corre: 1.1, mece: 0.3, tam: 0.032, alfa: 0.7, titila: 0.5 },
    sonido: { tono: 620, volumen: 0.017, cada: [7, 17], voces: [{ noche: false, notas: [n(1500, 1050, 0.22, 0.012, 0, 'triangle'), n(1550, 1000, 0.2, 0.011, 0.3, 'triangle'), n(1450, 1000, 0.2, 0.01, 0.55, 'triangle')] }, { notas: [n(740, 730, 0.5, 0.006), n(988, 980, 0.7, 0.005, 0.25)] }, grillo] },
  },
  tinta: {
    siembra: [{ cosa: 'garabato', por: 41.6, ralea: 0.35, tam: [0.945, 2.16] }, { cosa: 'dibujada', por: 64, ralea: 0.45, tam: [1.08, 2.16] }, { cosa: 'bollo', por: 24, tam: [0.81, 2.03] }, { cosa: 'borron', por: 22.4, tam: [0.81, 2.43], llana: true }, { cosa: 'lapiz', por: 1.92, tam: [0.8, 1.4], grande: true }],
    aire: { colores: ['#1d1c20', '#8a8a90'], cuantas: 0.35, sube: -0.12, corre: 0.4, mece: 0.7, tam: 0.05, alfa: 0.7, petalo: true },
    sonido: { tono: 900, volumen: 0.005, cada: [6, 16], voces: [{ notas: veces(5, 0.09, (i) => n(1700 + (i % 2) * 500, 1500, 0.06, 0.008, 0, 'sawtooth')) }, { notas: [n(600, 900, 0.09, 0.012, 0, 'triangle'), n(700, 500, 0.12, 0.011, 0.14, 'triangle')] }] },
    rueda: 'pelota',
  },
  hongos: {
    siembra: [{ cosa: 'honguitos', por: 52, ralea: 0.35, tam: [0.91, 2.21] }, { cosa: 'rulos', por: 62.4, ralea: 0.3, tam: [1.04, 1.95] }, { cosa: 'campanas', por: 33.8, ralea: 0.4, tam: [1.04, 1.82] }, { cosa: 'bejin', por: 16.9, tam: [1.04, 1.95] }, { cosa: 'tronco', por: 2.38, tam: [0.85, 1.2], grande: true }],
    aire: { colores: ['#a8ffce', '#c9a8ff'], cuantas: 0.65, sube: 0.16, corre: 0.08, mece: 0.5, tam: 0.05, alfa: 0.8, titila: 0.4, brilla: true },
    sonido: { tono: 190, volumen: 0.022, cada: [5, 14], voces: [{ notas: [n(700, 1300, 0.07, 0.014), n(620, 1150, 0.07, 0.012, 0.35)] }, { notas: [n(130, 95, 0.35, 0.03, 0, 'triangle'), n(130, 92, 0.4, 0.025, 0.55, 'triangle')] }, grillo] },
  },
  prisma: {
    siembra: [{ cosa: 'agujas', por: 124, ralea: 0.4, tam: [1.16, 2.32] }, { cosa: 'cristalitos', por: 60.8, ralea: 0.3, tam: [1.01, 2.75] }, { cosa: 'vidrio', por: 53.2, ralea: 0.4, tam: [1.16, 2.03] }, { cosa: 'geoda', por: 3.24, tam: [0.8, 1.4], grande: true }],
    aire: { colores: ['#ffb8ec', '#b8f0ff'], cuantas: 0.55, sube: 0.06, corre: 0.1, mece: 0.3, tam: 0.045, alfa: 1, titila: 1, brilla: true },
    sonido: { tono: 1400, volumen: 0.004, cada: [5, 13], voces: [[1047, 1319, 1568], [1175, 1760, 1480], [1568, 1319, 1976]].map((l) => ({ notas: l.map((t, i) => n(t, t, 1.1, 0.008, i * 0.24)) })) },
  },
  cerezos: {
    siembra: [{ cosa: 'petalos', por: 112, ralea: 0.2, tam: [1.12, 2.25], llana: true }, { cosa: 'lirio', por: 54, ralea: 0.45, tam: [1, 1.62] }, { cosa: 'apiladas', por: 9, tam: [1, 1.88] }, { cosa: 'bambu', por: 17.6, ralea: 0.6, tam: [0.85, 1.25], grande: true }, { cosa: 'farolito', por: 2.08, tam: [0.95, 1.15], grande: true }],
    aire: { colores: ['#ffc4d8', '#ffe4ee'], cuantas: 0.8, sube: -0.45, corre: 0.6, mece: 0.8, tam: 0.075, alfa: 0.95, petalo: true },
    sonido: { tono: 560, volumen: 0.008, cada: [8, 19], voces: [{ notas: [n(880, 880, 0.9, 0.007), n(1175, 1175, 1.1, 0.006, 0.3)] }, { notas: [n(240, 150, 0.09, 0.025, 0, 'triangle')] }, pajaro, grillo] },
  },
  volcan: {
    siembra: [{ cosa: 'grieta', por: 24, ralea: 0.35, tam: [0.96, 2.04], llana: true }, { cosa: 'rescoldo', por: 24, ralea: 0.25, tam: [0.84, 1.8] }, { cosa: 'ceniza', por: 21.6, tam: [0.84, 1.92], llana: true }, { cosa: 'fuego', por: 26.4, ralea: 0.45, tam: [0.96, 1.68] }, { cosa: 'quemado', por: 3.36, tam: [0.8, 1.3], grande: true }],
    aire: { colores: ['#ff8a3a', '#ffd08a'], cuantas: 0.55, sube: 0.55, corre: 0.3, mece: 0.5, tam: 0.04, alfa: 1, titila: 0.5, brilla: true },
    sonido: { tono: 95, volumen: 0.045, cada: [4, 11], voces: [{ notas: [n(900, 200, 0.03, 0.018, 0, 'square'), n(1300, 250, 0.025, 0.014, 0.11, 'square'), n(800, 180, 0.03, 0.014, 0.3, 'square')] }, { notas: [n(62, 44, 1.5, 0.05, 0, 'triangle')] }] },
  },
  sabana: {
    siembra: [{ cosa: 'trigo', por: 156, ralea: 0.5, tam: [0.96, 1.44] }, { cosa: 'seca', por: 91, ralea: 0.3, tam: [0.96, 1.8] }, { cosa: 'piedras', por: 18.2, tam: [0.72, 1.68] }],
    aire: { colores: ['#ffe2a0', '#fff4d0'], cuantas: 0.4, sube: 0.08, corre: 0.7, mece: 0.5, tam: 0.045, alfa: 0.6 },
    sonido: { tono: 420, volumen: 0.008, cada: [7, 17], voces: [pajaro, grillo] },
  },
};
