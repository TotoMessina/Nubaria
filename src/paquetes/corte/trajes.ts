import * as THREE from 'three';
import { melena } from '../habitantes/cabellera';
import type { Color } from '../../motor/tipos';
import { en } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { como } from '../../render/materias';
import { bola, pieza, tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';
import { falda, frente, oscurecer, pantalon, prenda, type Ropa } from '../habitantes/persona';
import type { Visto } from '../pueblo/figura';
import type { Invitado, Tocado } from './gente';

type G = THREE.BufferGeometry;
/** Lo que va en la cabeza. El cuello está en y = 0 y la frente, en 0,16. */
const TOCADOS: Readonly<Record<Tocado, (color: Color, ropa: Color) => G[]>> = {
  corona: (c) => [pieza(torno([[0.105, 0], [0.112, 0], [0.114, 0.045], [0.106, 0.045]], 24), c, [0, 0.17, 0], [1, 1, 1.15]), ...vuelta(8, (x, z) => pieza(new THREE.ConeGeometry(0.02, 0.06, 4), c, [x * 0.11, 0.24, z * 0.126])), ...vuelta(8, (x, z) => pieza(bola(0.009, 6), '#d8434e', [x * 0.114, 0.192, z * 0.131]))],
  sombrero: (c, r) => [pieza(torno([[0, 0.3], [0.07, 0.295], [0.095, 0.25], [0.1, 0.19], [0.175, 0.18], [0.175, 0.17], [0.09, 0.172]], 28), oscurecer(r, 0.7), [0, 0, 0], [1, 1, 1.12]), pieza(torno([[0.101, 0.19], [0.106, 0.192], [0.101, 0.218]], 28), c, [0, 0, 0], [1, 1, 1.12]), pieza(new THREE.ConeGeometry(0.018, 0.2, 5), c, [0.09, 0.28, -0.03], [1, 1, 0.4], [-0.5, 0, -0.35])],
  velo: (c) => [pieza(new THREE.ConeGeometry(0.095, 0.3, 20), c, [0, 0.32, -0.045], [1, 1, 1.1], [-0.35, 0, 0]), pieza(new THREE.ConeGeometry(0.12, 0.42, 12, 1, true), '#f4eef6', [0, 0.17, -0.13], [0.9, 1, 0.45], [0.12, 0, 0])],
  diadema: (c) => [pieza(new THREE.TorusGeometry(0.1, 0.007, 6, 28), c, [0, 0.185, 0], [1, 1.15, 1], [Math.PI / 2 - 0.1, 0, 0]), pieza(bola(0.013, 8), '#7fd0e8', [0, 0.197, 0.117])],
  boina: (c, r) => [pieza(torno([[0, 0.255], [0.09, 0.245], [0.135, 0.205], [0.11, 0.175], [0, 0.18]], 24), oscurecer(r, 0.75), [0.012, 0, -0.005], [1, 1, 1.05], [0, 0, -0.12]), pieza(new THREE.ConeGeometry(0.02, 0.17, 5), c, [-0.08, 0.27, -0.03], [1, 1, 0.4], [-0.7, 0, 0.4])],
  nada: () => [],
};
/** Ropa de fiesta: jubón o vestido largo, con cinto y botones del color de adorno. */
export const vestir = (i: Invitado): Visto => ({
  id: `corte-${i.id}`, nombre: i.nombre, ella: !!i.falda, bioma: '', ropa: i.ropa, piel: i.piel, pelo: i.pelo, ojos: i.ojos, llama: '#ffd9a0', voz: 420, techo: '', misiones: [],
  pinta: (): Ropa => ({
    tela: 'terciopelo', manga: i.ropa, puno: i.adorno,
    cabeza: [melena(i.pelo, i.falda ? (a) => (a < 0.75 ? 0.18 : a < 1.3 ? 0.18 - ((a - 0.75) / 0.55) * 0.3 : -0.1) : frente(0.18, 0.1, 0.04), 0.012), ...TOCADOS[i.tocado](i.adorno, i.ropa)],
    ropa: [
      prenda((x, y, z) => { const a = Math.abs(Math.atan2(x, z)); return y > 1.33 ? i.adorno : a < 0.05 ? i.adorno : a < 0.42 && i.falda ? oscurecer(i.ropa, 1.2) : Math.sin(y * 48) > 0.93 ? oscurecer(i.ropa, 0.8) : i.ropa; }, 0.014),
      pieza(new THREE.TorusGeometry(0.152, 0.013, 8, 30), i.adorno, [0, 0.98, 0], [1.03, 0.78, 1.4], [Math.PI / 2, 0, 0]),
      ...(i.senas.lleva === 'capa' ? [pieza(new THREE.CylinderGeometry(0.17, 0.27, 0.85, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76), oscurecer(i.adorno, 0.65), [0, 0.93, 0])] : []),
    ],
    piernas: i.falda
      ? [estampa(en(falda(0.155, 0.27, 0.84, 12), [0, 0.98, 0]), (_x: number, y: number) => (y < 0.2 ? i.adorno : i.ropa), 0.06), ...pantalon('#3a3230', '#3a2723', 0.2)]
      : [estampa(en(falda(0.16, 0.2, 0.2, 9), [0, 0.98, 0]), oscurecer(i.ropa, 0.85), 0.06), ...pantalon(oscurecer(i.ropa, 0.55), '#2a2422', 0.36)],
  }),
} as unknown as Visto);

const ROMBOS = (a: Color, b: Color) => (x: number, y: number, z: number): Color => ((Math.floor(Math.atan2(x, z) * 2.2 + y * 7) + Math.floor(Math.atan2(x, z) * 2.2 - y * 7)) % 2 ? a : b);
const comico = (id: string, nombre: string, a: Color, b: Color, pielColor: Color, cabeza: G[], collar: boolean): Visto => ({
  id, nombre, bioma: '', ropa: a, piel: pielColor, pelo: '#5b3722', ojos: '#3a2314', llama: '#ffd9a0', voz: 560, techo: '', misiones: [],
  pinta: (): Ropa => ({
    tela: 'seda', manga: b, puno: a,
    cabeza: [melena('#5b3722', frente(0.17, 0.09, 0.035), 0.01), ...cabeza],
    ropa: [prenda(ROMBOS(a, b), 0.016), ...(collar ? vuelta(9, (c, s, g) => pieza(new THREE.ConeGeometry(0.045, 0.13, 4), g % 1 > 0.5 ? a : '#f0d9a0', [c * 0.13, 1.34, s * 0.12], [1, 1, 0.5], [Math.PI, 0, 0])) : [])],
    piernas: [estampa(en(falda(0.16, 0.21, 0.22, 7), [0, 0.98, 0]), a, 0.06), ...pantalon(b, a, 0.2)],
  }),
} as unknown as Visto);
/** Gorro de tres puntas, con un cascabel en cada una. */
const cascabeles = (a: Color, b: Color): G[] => [pieza(torno([[0.108, 0], [0.118, 0.01], [0.115, 0.07], [0.06, 0.12], [0, 0.13]], 20), a, [0, 0.155, 0], [1, 1, 1.12]), ...[-1, 0, 1].flatMap((k) => [pieza(new THREE.ConeGeometry(0.06, 0.24, 10), k ? b : a, [k * 0.13, k ? 0.27 : 0.33, k ? 0 : -0.05], [1, 1, 1], [k ? 0 : -0.5, 0, -k * 1.15]), pieza(bola(0.022, 8), '#f0c44c', [k * 0.245, k ? 0.32 : 0.45, k ? 0 : -0.115])])];
export const BUFON = 'Pocacosa', JUGLARA = 'Trina Laúd';
export const bufon = (): Visto => comico('corte-bufon', BUFON, '#b8434a', '#3f7f6c', '#e0b394', cascabeles('#b8434a', '#3f7f6c'), true);
export const juglara = (): Visto => comico('corte-juglara', JUGLARA, '#3f6f8c', '#d9a441', '#7d5136', TOCADOS.boina('#e9dcc0', '#3f6f8c'), false);

/* ---- Bloques ---- */
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(tallada(new THREE.BoxGeometry(...tam), 0.004), color, pos, [1, 1, 1], giro);
const HIERRO: Color = como('hierro', '#4a4644'), LATON: Color = como('metal', '#c79a45');
const VELAS: readonly Tres[] = [[0, 1.42, 0], [0.24, 1.28, 0], [-0.24, 1.28, 0], [0, 1.28, 0.24], [0, 1.28, -0.24]];
/** De pie, con cinco velas. */
export const candelabro = (): G => unir(
  pieza(torno([[0, 0], [0.2, 0], [0.18, 0.04], [0.06, 0.08], [0.03, 0.14], [0.028, 0.6], [0.05, 0.64], [0.028, 0.68], [0.026, 1.2], [0.05, 1.24], [0.03, 1.3], [0, 1.3]], 14), HIERRO, [0, 0, 0]),
  caja([0.5, 0.025, 0.03], LATON, [0, 1.12, 0]), caja([0.03, 0.025, 0.5], LATON, [0, 1.12, 0]),
  ...VELAS.flatMap(([x, y, z]) => [pieza(torno([[0, 0], [0.05, 0.01], [0.055, 0.03], [0, 0.03]], 12), LATON, [x, y - 0.16, z]), pieza(new THREE.CylinderGeometry(0.022, 0.024, 0.14, 10), '#f2e6c8', [x, y - 0.07, z])]),
);
export const llamas = (): G => unir(...VELAS.map(([x, y, z]) => pieza(torno([[0, 0], [0.016, 0.02], [0.012, 0.045], [0, 0.08]], 8), '#ffd98a', [x, y, z])));
export const candelabroChico = (): G => unir(candelabro(), llamas()).scale(0.3, 0.3, 0.3).translate(0, -0.22, 0);
/** Contra la pared: un ciervo y un árbol, tejidos. */
export const tapiz = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.025, 0.025, 0.98, 10), '#6d4a2e', [0, 0.95, -0.44], [1, 1, 1], [0, 0, Math.PI / 2]), ...[-0.49, 0.49].map((x) => pieza(bola(0.04, 8), LATON, [x, 0.95, -0.44])),
  caja([0.86, 0.9, 0.02], '#7a2f3c', [0, 0.49, -0.46]), caja([0.76, 0.78, 0.02], '#d9c08a', [0, 0.5, -0.455]), caja([0.7, 0.72, 0.02], '#35564c', [0, 0.5, -0.45]),
  caja([0.7, 0.1, 0.02], '#6f8a4a', [0, 0.19, -0.445]), caja([0.05, 0.34, 0.02], '#8a5a33', [0.19, 0.4, -0.443]), ...([[0.19, 0.65, 0.13], [0.1, 0.57, 0.09], [0.28, 0.57, 0.09]] as const).map(([x, y, k]) => pieza(new THREE.CylinderGeometry(k, k, 0.02, 14), '#b9a04a', [x, y, -0.443], [1, 1, 1], [Math.PI / 2, 0, 0])),
  caja([0.26, 0.13, 0.02], '#e9dcc0', [-0.13, 0.42, -0.442]), caja([0.05, 0.16, 0.02], '#e9dcc0', [-0.25, 0.53, -0.442], [0, 0, 0.25]), caja([0.1, 0.06, 0.02], '#e9dcc0', [-0.29, 0.62, -0.442]), ...[-0.23, -0.17, -0.09, -0.03].map((x) => caja([0.025, 0.16, 0.02], '#e9dcc0', [x, 0.3, -0.442])), ...[-0.31, -0.24].map((x) => caja([0.015, 0.12, 0.02], '#e9dcc0', [x, 0.7, -0.442], [0, 0, x < -0.3 ? 0.3 : -0.3])),
  ...Array.from({ length: 9 }, (_, i) => pieza(new THREE.CylinderGeometry(0.008, 0.012, 0.07, 5), '#d9c08a', [-0.38 + i * 0.095, 0.02, -0.46])),
);
export const tapizChico = (): G => tapiz().scale(0.42, 0.42, 0.42).translate(0, -0.2, 0.18);
