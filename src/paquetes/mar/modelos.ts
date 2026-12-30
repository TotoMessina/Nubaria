import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { corteEn, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { entreTonos, ojazo, type Ojo } from '../../render/manto';
import { bola, mango, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import { vidriar } from '../../render/vidrio';
import type { CORALES } from './plano';

type G = THREE.BufferGeometry;
const caja = (an: number, al: number, fo: number, color: Color, pos: Tres, giro?: Tres) => pieza(new THREE.BoxGeometry(an, al, fo), color, pos, [1, 1, 1], giro);
const chico = (g: G, k = 0.36, baja = 0.4): G => g.translate(0, -baja, 0).scale(k, k, k);

/* ---- Corales y plantas ---- */
const dibujos: Record<(typeof CORALES)[number], (c: Color, punta: Color) => G> = {
  // Ramas que se abren como cuernos.
  cuerno: (c, p) => unir(...vuelta(6, (x, z, _a, i) => {
    const r = 0.1 + (i % 3) * 0.07, h = 0.5 + ((i * 5) % 4) * 0.1;
    return [pieza(tubo([[0, 0, 0], [x * r, h * 0.5, z * r], [x * r * 2.4, h, z * r * 2.4]], 0.055, 0.6, 5, 5), c, [0, 0, 0]), pieza(tubo([[x * r, h * 0.5, z * r], [x * r - z * 0.12, h * 0.8, z * r + x * 0.12]], 0.04, 0.6, 3, 5), c, [0, 0, 0]), pieza(bola(0.045, 5), p, [x * r * 2.4, h, z * r * 2.4])];
  }).flat()),
  // Una bola con surcos.
  cerebro: (c, p) => unir(pieza(bola(0.4, 14), c, [0, 0.16, 0], [1, 0.85, 1]), ...vuelta(5, (_x, _z, a) => pieza(new THREE.TorusGeometry(0.4, 0.022, 4, 12, Math.PI), p, [0, 0.16, 0], [1, 0.85, 1], [0, a / 2, 0]))),
  // Un abanico plano, con nervaduras.
  abanico: (c, p) => unir(
    pieza(tubo([[0, 0, 0], [0, 0.18, 0]], 0.05, 0.8, 2, 5), p, [0, 0, 0]),
    pieza(paño(3, 10, (u, v) => { const a = (v - 0.5) * 2.5, r = 0.12 + u * (0.55 + 0.05 * Math.sin(v * 30)); return [Math.sin(a) * r, 0.12 + Math.cos(a) * r, Math.sin(v * 9 + u * 3) * 0.04]; }), c, [0, 0, 0]),
    ...[-0.9, -0.45, 0, 0.45, 0.9].map((a) => pieza(tubo([[0, 0.14, 0], [Math.sin(a) * 0.62, 0.12 + Math.cos(a) * 0.62, 0]], 0.022, 0.5, 2, 4), p, [0, 0, 0.012])),
  ),
  // Caños de distinto alto, abiertos arriba.
  tubo: (c, p) => unir(...([[0, 0, 0.72, 0.1], [0.2, 0.06, 0.5, 0.085], [-0.17, 0.12, 0.58, 0.08], [0.04, -0.21, 0.42, 0.085], [-0.12, -0.14, 0.32, 0.07]] as const).flatMap(([x, z, h, r]) => [
    pieza(torno([[r * 0.7, 0], [r, h * 0.6], [r * 1.15, h], [r * 0.75, h], [r * 0.6, h * 0.6]], 8), c, [x, 0, z]), pieza(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.02, 8), p, [x, h - 0.06, z]),
  ])),
  // Platos uno arriba del otro.
  mesa: (c, p) => unir(pieza(tubo([[0, 0, 0], [0.02, 0.5, 0]], 0.08, 0.7, 3, 6), p, [0, 0, 0]), ...([[0, 0.22, 0.42, 0], [0.05, 0.4, 0.34, 1], [-0.03, 0.55, 0.23, 2]] as const).map(([x, y, r, g]) => pieza(torno([[0, 0], [r * 0.6, 0.02], [r, 0.09], [r * 0.93, 0.1], [0, 0.05]], 11), c, [x, y, 0], [1, 1, 0.9], [0.06, g, 0.05]))),
};
export const TONOS: Record<(typeof CORALES)[number], [Color, Color, string]> = {
  cuerno: ['#ff6f91', '#ffd3dd', 'Coral cuerno'], cerebro: ['#a56be0', '#7a45b8', 'Coral cerebro'], abanico: ['#ff9340', '#d9601f', 'Coral abanico'], tubo: ['#ffd447', '#b5761c', 'Coral de tubos'], mesa: ['#38cdb4', '#1f8f86', 'Coral mesa'],
};
export const coral = (cual: (typeof CORALES)[number]): G => dibujos[cual](TONOS[cual][0], TONOS[cual][1]);
export const coralChico = (cual: (typeof CORALES)[number]): G => chico(coral(cual));

const hoja = (x: number, z: number, h: number, an: number, giro: number, color: Color, onda = 0.09): G =>
  pieza(paño(5, 1, (u, v) => [(v - 0.5) * an * (1 - u * 0.75), u * h, Math.sin(u * 4) * onda]), color, [x, 0, z], [1, 1, 1], [0, giro, 0]);
export const pasto = (): G => unir(...vuelta(11, (c, s, a, i) => hoja(c * (0.08 + (i % 4) * 0.09), s * (0.08 + (i % 4) * 0.09), 0.45 + ((i * 7) % 5) * 0.09, 0.09, a * 2.3, i % 3 ? '#3f9c62' : '#6fc27a')));
/** Un tramo de alga: se apilan, así que el tallo cruza la celda entera. */
export const alga = (): G => unir(
  pieza(tubo([[0, 0, 0], [0.05, 0.35, 0.03], [-0.04, 0.7, -0.03], [0, 1.02, 0]], 0.03, 1, 5, 5), '#5c7a2c', [0, 0, 0]),
  ...[0.12, 0.42, 0.72].flatMap((y, i) => [0, 1].map((k) => { const a = i * 1.9 + k * Math.PI; return pieza(paño(4, 1, (u, v) => [0.03 + u * 0.42, u * 0.2 - u * u * 0.08, (v - 0.5) * 0.17 * Math.sin(Math.PI * (0.12 + u * 0.88))]), k ? '#7fa036' : '#698c30', [0, y, 0], [1, 1, 1], [0, a, 0]); })),
  ...[0.16, 0.76].map((y) => pieza(bola(0.045, 6), '#b8bf55', [0.05, y, 0.03])),
);
export const algaChica = (): G => chico(alga(), 0.34, 0.5);
export const anemona = (): G => unir(
  pieza(torno([[0.2, 0], [0.16, 0.12], [0.2, 0.2], [0, 0.2]], 10), '#c2486f', [0, 0, 0]),
  ...vuelta(14, (c, s, _a, i) => { const r = i % 2 ? 0.17 : 0.08, h = 0.34 + (i % 3) * 0.05; return [pieza(tubo([[c * r, 0.18, s * r], [c * r * 1.6, h, s * r * 1.6], [c * r * 2, h + 0.08, s * r * 2]], 0.024, 0.8, 3, 4), '#ff9ec0', [0, 0, 0]), pieza(bola(0.03, 5), '#fff0c9', [c * r * 2, h + 0.09, s * r * 2])]; }).flat(),
);
export const brillo = (): G => unir(...([[0, 0, 0.7], [0.16, 0.08, 0.46], [-0.13, 0.13, 0.54], [0.03, -0.17, 0.36]] as const).flatMap(([x, z, h]) => [pieza(tubo([[x * 0.4, 0, z * 0.4], [x, h * 0.6, z], [x * 1.3, h, z * 1.3]], 0.022, 0.8, 4, 4), '#2a6f7a', [0, 0, 0]), pieza(bola(0.075, 8), '#a8fff2', [x * 1.3, h + 0.04, z * 1.3], [1, 1.25, 1])]));
/** Una boca en la arena por donde sale aire. */
export const boca = (): G => unir(pieza(torno([[0.42, 0], [0.3, 0.1], [0.2, 0.2], [0.13, 0.2], [0.1, 0.05], [0, 0.04]], 10), '#8c8a7c', [0, 0, 0]), ...vuelta(5, (c, s, a, i) => pieza(bola(0.07 + (i % 2) * 0.03, 6), i % 2 ? '#a5a08c' : '#78766c', [c * 0.36, 0.03, s * 0.36], [1, 0.7, 1], [0, a, 0])));

/* ---- Almejas ---- */
const valva = (abre: number, color: Color, adentro: Color): G[] => [color, adentro].map((c, k) => pieza(paño(5, 12, (u, v) => { const a = (v - 0.5) * 2.7, r = u * (0.4 + 0.03 * Math.cos(v * 38)) * (1 - k * 0.05); return [Math.sin(a) * r, Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.12 - k * 0.012, Math.cos(a) * r]; }), c, [0, 0.08, -0.18], [1, 1, 1], [-abre, 0, 0]));
export const almeja = (abierta = false): G => unir(
  ...valva(0.05, '#c9a3b8', '#f7e6ee').map((g) => g.scale(1, -1, 1).translate(0, 0.18, 0)), ...valva(abierta ? 0.95 : 0.42, '#d9b4c6', '#f7e6ee'),
  pieza(bola(0.15, 8), '#e58ba6', [0, 0.1, 0.02], [1.2, 0.35, 0.9]), ...(abierta ? [] : [pieza(bola(0.075, 10), '#fffaf0', [0, 0.17, 0.08])]),
);
export const perla = (): G => unir(pieza(bola(0.1, 14), '#fdf6ec', [0, 0, 0]), pieza(bola(0.03, 6), '#ffffff', [-0.045, 0.06, 0.05]));
export const lamparaPerla = (): G => unir(
  pieza(torno([[0.24, 0], [0.24, 0.07], [0.12, 0.12], [0.08, 0.26], [0.2, 0.36], [0.17, 0.36], [0, 0.26]], 12), '#c79a4b', [0, 0, 0]), pieza(bola(0.19, 14), '#fff6e2', [0, 0.52, 0]),
);
export const lamparaPerlaChica = (): G => chico(lamparaPerla(), 0.5, 0.36);

/* ---- Cofre hundido y placa ---- */
export const cofre = (abierto = false): G => {
  const tapa = (g: G) => g.translate(0, 0, 0.25).rotateX(abierto ? -1.7 : 0).translate(0, 0.42, -0.25);
  return unir(
    caja(0.78, 0.4, 0.52, '#5d5a45', [0, 0.22, 0]), ...[-0.28, 0.28].map((x) => caja(0.1, 0.42, 0.55, '#4f9b83', [x, 0.22, 0])),
    tapa(unir(pieza(new THREE.CylinderGeometry(0.27, 0.27, 0.78, 10, 1, false, 0, Math.PI), '#6b674e', [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), ...[-0.28, 0.28].map((x) => pieza(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 10, 1, false, 0, Math.PI), '#4f9b83', [x, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2])))),
    ...(abierto ? [caja(0.66, 0.02, 0.42, '#22312f', [0, 0.425, 0])] : [caja(0.13, 0.15, 0.06, '#e0b654', [0, 0.4, 0.28])]),
    ...([[0.3, 0.45, 0.2], [-0.35, 0.1, 0.27], [0.1, 0.06, 0.28]] as Tres[]).map((p) => pieza(bola(0.05, 6), '#e8dcc4', p, [1, 0.6, 1])),
  );
};
export const placa = (): G => unir(caja(0.26, 0.19, 0.03, '#6f8f86', [0, 0, 0]), caja(0.21, 0.14, 0.035, '#8fb0a3', [0, 0, 0]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => pieza(bola(0.014, 6), '#d9b15e', [x! * 0.115, y! * 0.08, 0.018])), pieza(new THREE.TorusGeometry(0.035, 0.008, 5, 12), '#d9b15e', [0, 0, 0.02]));

/* ---- El traje: `buena` es la pieza reforzada ---- */
const metal = (buena: boolean): [Color, Color] => (buena ? ['#6f9aa6', '#e0b654'] : ['#c9804e', '#8f5530']);
export const PIEZAS = {
  casco: (b: boolean): G => { const [c, r] = metal(b); return unir(
    pieza(bola(0.15, 14), c, [0, 0.03, 0]), pieza(torno([[0.13, -0.13], [0.165, -0.12], [0.165, -0.08], [0.12, -0.06]], 14), r, [0, 0, 0]),
    pieza(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14), '#9fdcec', [0, 0.04, 0.14], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.08, 0.016, 6, 16), r, [0, 0.04, 0.15]),
    ...[-1, 1].map((k) => pieza(new THREE.TorusGeometry(0.05, 0.013, 5, 12), r, [k * 0.145, 0.04, 0.02], [1, 1, 1], [0, Math.PI / 2, 0])), pieza(new THREE.CylinderGeometry(0.02, 0.028, 0.05, 8), r, [0, 0.185, 0]),
  ); },
  tanque: (b: boolean): G => { const [c, r] = metal(b); return unir(
    ...(b ? [-0.065, 0.065] : [0]).flatMap((x) => [pieza(torno([[0, -0.16], [0.07, -0.15], [0.075, 0.1], [0.04, 0.145], [0, 0.15]], 12), c, [x, 0, 0]), ...[-0.08, 0.06].map((y) => pieza(new THREE.TorusGeometry(0.075, 0.01, 5, 14), r, [x, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])), pieza(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 8), r, [x, 0.17, 0])]),
    pieza(tubo([[0, 0.18, 0], [0.13, 0.2, 0.03], [0.17, 0.05, 0.08], [0.12, -0.06, 0.12]], 0.013, 1, 10, 5), '#3b3a3a', [0, 0, 0]),
  ); },
  cinturon: (b: boolean): G => { const [c, r] = metal(b); return unir(
    pieza(new THREE.TorusGeometry(0.14, 0.025, 6, 20), '#5b3b2a', [0, 0, 0], [1, 1, 1.4], [Math.PI / 2, 0, 0]), ...[-0.1, 0.1].map((x) => caja(0.05, 0.075, 0.05, '#7d8288', [x, 0, 0.1])),
    pieza(new THREE.CylinderGeometry(0.05, 0.035, 0.07, 12), c, [0, 0.01, 0.17], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.CylinderGeometry(0.043, 0.043, 0.012, 12), b ? '#e8fbff' : '#ffe9a8', [0, 0.01, 0.207], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.047, 0.009, 5, 12), r, [0, 0.01, 0.205]),
  ); },
  aletas: (b: boolean): G => { const [c, r] = metal(b); return unir(...[-1, 1].flatMap((k) => [
    pieza(paño(6, 6, (u, v) => [(v - 0.5) * (0.09 + u * 0.11), Math.sin(v * Math.PI * 5) * 0.006 - u * 0.02, u * 0.27 - 0.04]), b ? r : '#3c7f8c', [k * 0.1, -0.02, 0], [1, 1, 1], [0, k * 0.18, 0]), pieza(bola(0.055, 8), c, [k * 0.1, 0, -0.06], [0.95, 0.75, 1.4]),
  ])); },
};
export const red = (): G => unir(
  ...mango(-0.3, 0.5, 0.028, '#a98f70', '#3c7f8c'), pieza(new THREE.TorusGeometry(0.17, 0.014, 6, 20), '#c79a4b', [0, 0.68, 0]),
  ...vuelta(8, (c, s) => pieza(tubo([[c * 0.17, 0.68 + s * 0.17, 0], [c * 0.13, 0.68 + s * 0.13, -0.13], [0, 0.68, -0.24]], 0.005, 1, 4, 3), '#efe9d6', [0, 0, 0])),
  ...[0.145, 0.09].map((r, i) => pieza(new THREE.TorusGeometry(r, 0.004, 3, 14), '#efe9d6', [0, 0.68, -0.09 - i * 0.08])),
);

/* ---- Pecera ---- */
export const pecera = (): G => unir(
  caja(0.96, 0.08, 0.96, '#6b4a2e', [0, 0.04, 0]), caja(0.88, 0.1, 0.88, '#ead9a6', [0, 0.12, 0]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => caja(0.045, 0.82, 0.045, '#c79a4b', [x! * 0.445, 0.49, z! * 0.445])),
  ...[-1, 1].flatMap((k) => [caja(0.94, 0.05, 0.05, '#c79a4b', [0, 0.9, k * 0.445]), caja(0.05, 0.05, 0.94, '#c79a4b', [k * 0.445, 0.9, 0])]),
  hoja(-0.28, -0.26, 0.5, 0.08, 0.5, '#3f9c62').translate(0, 0.16, 0), hoja(-0.22, -0.3, 0.38, 0.07, 1.6, '#6fc27a').translate(0, 0.16, 0), hoja(0.3, 0.25, 0.42, 0.08, 2.4, '#3f9c62').translate(0, 0.16, 0),
  coral('cuerno').scale(0.32, 0.32, 0.32).translate(0.26, 0.16, -0.24), pieza(bola(0.07, 7), '#8c8a7c', [-0.18, 0.17, 0.27], [1.3, 0.8, 1]),
);
export const agua = (): G => {
  const cara = (giro: number) => new THREE.PlaneGeometry(0.86, 0.7).translate(0, 0.51, 0.43).rotateY(giro);
  return unir(...[0, 1, 2, 3].map((k) => vidriar(cara((k * Math.PI) / 2), '#9fdcec', 0.16)), vidriar(new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2).translate(0, 0.84, 0), '#bfeaf4', 0.3));
};
export const peceraChica = (): G => chico(pecera(), 0.32, 0.5);

/* ---- Peces: nadan hacia +z ---- */
export interface Especie { id: `mar:pez-${string}`; nombre: string; color: Color; lado: Color; cura: number; pista: string; detalle: string; /** Cortes del cuerpo y cómo se pinta. */ cuerpo: Corte[]; tono(x: number, y: number, z: number): string; aleta: string; brilla?: boolean }
export const ESPECIES: readonly Especie[] = [
  { id: 'mar:pez-payaso', nombre: 'Pez payaso', color: '#ff7a2f', lado: '#fff4e6', cura: 2, pista: 'Vive en el arrecife del Mar Hondo, entre las anémonas.', detalle: 'Naranja con franjas blancas. Nada en grupos chicos cerca de los corales.', aleta: '#f2611a',
    cuerpo: [[-0.13, 0, 0.004, 0.02], [-0.08, 0, 0.018, 0.035], [0, 0, 0.036, 0.062], [0.08, 0, 0.032, 0.05], [0.13, 0, 0.006, 0.012]], tono: (_x, _y, z) => { const w = [0.068, -0.005, -0.078].some((c) => Math.abs(z - c) < 0.013), b = [0.068, -0.005, -0.078].some((c) => Math.abs(z - c) < 0.02); return w ? '#fff8ee' : b ? '#2b2422' : '#ff7a2f'; } },
  { id: 'mar:pez-cirujano', nombre: 'Pez cirujano', color: '#2f6bff', lado: '#ffd23c', cura: 2, pista: 'Vive en el arrecife del Mar Hondo, en cardúmenes grandes.', detalle: 'Azul fuerte con la cola amarilla. Siempre va en grupo.', aleta: '#ffd23c',
    cuerpo: [[-0.13, 0, 0.004, 0.015], [-0.09, 0, 0.014, 0.03], [0, 0, 0.026, 0.08], [0.08, 0, 0.024, 0.062], [0.13, -0.008, 0.005, 0.01]], tono: (_x, y, z) => (z < -0.1 ? '#ffd23c' : Math.abs(y - 0.03 + z * z * 3) < 0.014 && z < 0.07 ? '#14204a' : '#2f6bff') },
  { id: 'mar:pez-mariposa', nombre: 'Pez mariposa', color: '#ffe04a', lado: '#ffffff', cura: 2, pista: 'Vive en el arrecife del Mar Hondo. Tiene el hocico largo.', detalle: 'Chato y amarillo, con una franja negra sobre el ojo.', aleta: '#ffb81f',
    cuerpo: [[-0.1, 0, 0.004, 0.02], [-0.06, 0, 0.014, 0.07], [0.01, 0, 0.022, 0.1], [0.07, 0, 0.018, 0.055], [0.11, 0, 0.007, 0.015], [0.15, 0, 0.003, 0.006]], tono: (_x, y, z) => (Math.abs(z - 0.07) < 0.012 ? '#1f1b20' : z < -0.02 && y > 0.03 ? '#ffab1f' : z > 0.01 && Math.sin((y + z) * 190) > 0.75 ? '#e8c93a' : '#fff3a8') },
  { id: 'mar:pez-globo', nombre: 'Pez globo', color: '#d9c48a', lado: '#fff8e6', cura: 3, pista: 'Vive en los bosques de algas del Mar Hondo.', detalle: 'Redondo y lento. Nada solo o de a pocos.', aleta: '#c9a85c',
    cuerpo: [[-0.12, 0, 0.005, 0.015], [-0.08, 0, 0.03, 0.035], [0, -0.005, 0.085, 0.09], [0.07, 0, 0.06, 0.062], [0.11, 0.004, 0.018, 0.018]], tono: (x, y, z) => (y < -0.02 ? '#fff8e6' : Math.sin(x * 130) * Math.sin(z * 120 + 1) > 0.55 ? '#7d6536' : '#d9c48a') },
  { id: 'mar:pez-abisal', nombre: 'Pez de la fosa', color: '#7dfff0', lado: '#143a4c', cura: 4, pista: 'Vive en lo más hondo del Mar Hondo, donde no llega la luz. Brilla.', detalle: 'Tiene luz propia. Se lo ve de lejos en la oscuridad.', aleta: '#46c9d9', brilla: true,
    cuerpo: [[-0.16, 0, 0.003, 0.008], [-0.08, 0, 0.012, 0.022], [0.02, 0, 0.026, 0.04], [0.09, 0, 0.03, 0.046], [0.13, 0, 0.012, 0.018]], tono: (_x, y, z) => (Math.abs(y + 0.008) < 0.009 && Math.sin(z * 150) > -0.2 ? '#c8fff8' : '#1d5a70') },
];
export function pez(e: Especie): G {
  const { cuerpo: c } = e, alto = Math.max(...c.map((q) => q[3])), cola = c[0]![0] + 0.012, frente = c[c.length - 1]![0], zo = frente * 0.62, [, yo, an, al] = corteEn(c, zo), claro = entreTonos(e.aleta, '#ffffff', 0.4);
  // Aletas en abanico, con el borde ondeado y más claro.
  const aleta = (de: Tres, hacia: number, abre: number, largo: number, plano: (a: number, r: number) => Tres, filas = 3, cols = 8) => piel(paño(filas, cols, (u, v) => { const [x, y, z] = plano(hacia + (v - 0.5) * abre, u * largo * (1 + 0.035 * Math.cos(v * cols * Math.PI))); return [de[0] + x, de[1] + y, de[2] + z]; }), (x, y, z) => entreTonos(e.aleta, claro, Math.hypot(x - de[0], y - de[1], z - de[2]) / largo - 0.35), 0.03);
  const deLado = (a: number, r: number): Tres => [0, Math.sin(a) * r, -Math.cos(a) * r];
  const r = 0.0165, ojo: Ojo = { pos: [an * 0.8, yo + al * 0.24, zo], dir: [0.9, 0.12, 0.42], r, iris: e.brilla ? '#7dfff0' : '#c98a3c', pupila: 0.68, lados: 10 };
  return unir(
    piel(lomo(c, 14, 24), e.tono, 0.03),
    ...[1, -1].map((k) => aleta([0, 0, cola], k * 0.62, 0.95, alto * 0.95, deLado)),
    piel(paño(8, 2, (u, v) => { const z = 0.05 - u * 0.12, [, y, , h] = corteEn(c, z); return [0, y + h * 0.94 + v * (0.036 + 0.004 * Math.cos(u * 25)) * Math.sin(Math.PI * (0.18 + u * 0.72)), z - v * 0.026]; }), (_x, y) => entreTonos(e.aleta, claro, (y - alto * 0.8) / 0.05), 0.03),
    aleta([0, -alto * 0.72, -0.015], -0.95, 0.8, 0.05, deLado, 2, 5),
    ...par(aleta([corteEn(c, 0.03)[2] * 0.96, -0.012, 0.03], -0.15, 1.1, 0.055, (a, q) => [q * 0.55, Math.sin(a) * q, -Math.cos(a) * q * 0.85], 2, 6)),
    ...par(unir(...ojazo(ojo))),
    // La boca, que apenas sonríe.
    ...par(piel(miembro([[0, c.at(-1)![1] - 0.004, frente + 0.001, 0.0016], [corteEn(c, frente - 0.014)[2] * 0.95, c.at(-1)![1] - 0.002, frente - 0.014, 0.0009]], 4, 3), '#5a2a24', 0)),
  );
}
export const pezChico = (e: Especie): G => pez(e).rotateY(-Math.PI / 2).scale(1.05, 1.05, 1.05);
/* ---- El remolino ---- */
export const marea = (): G => pieza(new THREE.BoxGeometry(1, 0.7, 1), '#1f8fb0', [0, 0.35, 0]);
/** Los brazos de agua que giran encima y se cierran hacia el medio. */
export function remolino(): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const g = new THREE.RingGeometry(0.02, 1.48, 72, 22).rotateX(-Math.PI / 2), p = g.getAttribute('position'), color = new Float32Array(p.count * 4), claro = new THREE.Color('#d6fbff'), medio = new THREE.Color('#2bb3cf'), hondo = new THREE.Color('#06263c'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / 1.48, brazo = (0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 4 + r * 11)) ** 3;
    p.setY(i, -0.28 * (1 - r) ** 2);
    c.copy(medio).lerp(claro, brazo * 0.8).lerp(hondo, Math.max(0, 1 - r * 2.2));
    color.set([c.r, c.g, c.b, Math.min(1, (1 - r) * 6)], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 4));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
}
/** Una caracola para soplar: vueltas cada vez más chicas y la boca abierta. */
export const caracola = (): G => unir(
  ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.95, r = 0.13 * 0.8 ** i; return pieza(bola(r, 9), i % 2 ? '#f2b9a0' : '#fbe3d0', [Math.cos(a) * r * 0.55, 0.2 + i * 0.045, Math.sin(a) * r * 0.55]); }),
  pieza(torno([[0.03, 0], [0.09, 0.05], [0.13, 0.13], [0.11, 0.13], [0.05, 0.04]], 12), '#ff9f8a', [0.1, 0.13, 0], [1, 1, 1], [0, 0, -1.1]),
);
