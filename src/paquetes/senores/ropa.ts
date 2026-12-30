import * as THREE from 'three';
import { barba, melena, moño, trenza } from '../habitantes/cabellera';
import type { Color } from '../../motor/tipos';
import { cuelga } from '../habitantes/talle';
import { en, esfera, paño, par, piel } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { como } from '../../render/materias';
import { bola, pieza, torno, tubo, vuelta, type Tres } from '../../render/piezas';
import { rollo } from '../ciudades/escarcha/ropa';
import type { Cultura, Rol } from '../ciudades/tipos';
import type { Cual } from '../cosido/dominios';
import { frente, oscurecer, pantalon, pecho, pelo, prenda, type Ropa } from '../habitantes/persona';
import type { Personaje } from '../habitantes/personajes';
import { accesorio, arreglo, delRopero, detalles, type Variante } from '../habitantes/vestuario';
import { colorDe } from './reglas';

type G = THREE.BufferGeometry;
type Cabeza = 'suelto' | 'trenzas' | 'panuelo' | 'galera' | 'hueso' | 'retazos' | 'hojas' | 'peineta' | 'cuernos' | 'tricornio' | 'papel' | 'capucha' | 'seta' | 'turbante' | 'rodete';
export interface Traje extends Variante { ropa: Color; otra: Color; bajo: Color; filo: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; piel?: Color; pelo?: Color; ojos?: Color; capa?: Color; /** El cuello de la capa, parado detrás de la cabeza. */ cuello?: true; falda?: true; barba?: number; pieles?: Color; /** La tela a cuadros de colores. */ retazos?: true; rayas?: true; delantal?: Color }

const PIEL: Color[] = ['#ecc8ac', '#d8a582', '#b9835c', '#8f5f40', '#6d4732', '#e0b494'], PELO: Color[] = ['#5a3a22', '#a8703a', '#2c1e17', '#c9a05a', '#8a3f22', '#3f2c20'];
const TINTA: Color = '#18171b', PAPEL: Color = '#f4f1e8', ORO: Color = como('metal', '#e0b24a'), HUESO: Color = como('loza', '#e8ddc4'), COLORES: Color[] = ['#c9463d', '#3f7fa8', '#d8a24a', '#5f8f5a', '#8a5fa0'];
/** Un señor y la gente de su patrulla. */
export const TRAJES: Partial<Record<Cual, { senor: Traje; guardia: Traje }>> = {
  costura: { senor: { ropa: '#d8a24a', otra: '#3f7fa8', bajo: '#5a4632', filo: '#c9463d', cabeza: 'retazos', pelo: '#b9b2a6', barba: 0.07, retazos: true }, guardia: { ropa: '#d8a24a', otra: '#3f7fa8', bajo: '#5a4632', filo: '#c9463d', cabeza: 'capucha', retazos: true } },
  selva: { senor: { ropa: '#4f7a3a', otra: '#6f9a4a', bajo: '#4a3524', filo: '#d8c04a', cabeza: 'hojas', piel: '#8f5f40', pelo: '#d9d4c8', falda: true, capa: '#2f5a2c' }, guardia: { ropa: '#3f6330', otra: '#4f7a3a', bajo: '#4a3524', filo: '#8fbf5a', cabeza: 'hojas' } },
  noche: { senor: { ropa: '#3a2348', otra: '#3a2348', bajo: '#1d1626', filo: '#c23a5a', cabeza: 'peineta', piel: '#dcd6e4', pelo: '#1b1622', ojos: '#a02840', falda: true, capa: '#1f1630', cuello: true }, guardia: { ropa: '#2c2438', otra: '#2c2438', bajo: '#1d1626', filo: '#8a6fc0', cabeza: 'capucha', piel: '#cfc8da', capa: '#241c34' } },
  escarcha: { senor: { ropa: '#3f648a', otra: '#3f648a', bajo: '#4a3a2e', filo: '#dfe8f0', cabeza: 'cuernos', piel: '#ecc8ac', pelo: '#d9a24a', capa: '#7a3a2c', pieles: '#e6e2da', falda: true }, guardia: { ropa: '#5a6f84', otra: '#5a6f84', bajo: '#4a3a2e', filo: '#c0c8d0', cabeza: 'cuernos', pieles: '#a89a88', barba: 0.12 } },
  palmares: { senor: { ropa: '#a83238', otra: '#a83238', bajo: '#2c3a4a', filo: ORO, cabeza: 'tricornio', piel: '#b9835c', pelo: '#2c1e17', barba: 0.13, capa: '#7a2028' }, guardia: { ropa: '#e6e0d0', otra: '#3f8fa8', bajo: '#4a3a2e', filo: '#c9463d', cabeza: 'tricornio', rayas: true } },
  tinta: { senor: { ropa: PAPEL, otra: PAPEL, bajo: TINTA, filo: TINTA, cabeza: 'papel', piel: '#fbf9f3', pelo: TINTA, ojos: TINTA, falda: true, rayas: true }, guardia: { ropa: TINTA, otra: TINTA, bajo: TINTA, filo: PAPEL, cabeza: 'papel', piel: '#fbf9f3', pelo: TINTA, ojos: TINTA } },
  umbria: { senor: { ropa: '#6d5480', otra: '#6d5480', bajo: '#3d3048', filo: '#e8dcc0', cabeza: 'seta', piel: '#d8a582', pelo: '#d9d2cc', barba: 0.15, capa: '#4c3a5c' }, guardia: { ropa: '#5a6b4e', otra: '#5a6b4e', bajo: '#3d3048', filo: '#e8dcc0', cabeza: 'seta' } },
  prisma: { senor: { ropa: '#2f3f78', otra: '#2f3f78', bajo: '#26304f', filo: ORO, cabeza: 'turbante', piel: '#8f5f40', pelo: '#2c1e17', barba: 0.09, falda: true, capa: '#e9d9b6' }, guardia: { ropa: '#e58fc8', otra: '#f0e4d0', bajo: '#26304f', filo: ORO, cabeza: 'turbante' } },
  cerezo: { senor: { ropa: '#f0c4cf', otra: '#f0c4cf', bajo: '#5a3a48', filo: '#b8324a', cabeza: 'rodete', piel: '#ecc8ac', pelo: '#2c2430', falda: true }, guardia: { ropa: '#3f4a5c', otra: '#3f4a5c', bajo: '#2a3038', filo: '#f0a3b8', cabeza: 'rodete', pelo: '#2c2430' } },
  brasa: { senor: { ropa: '#8f3a26', otra: '#8f3a26', bajo: '#2e2a2c', filo: '#e8923a', cabeza: 'panuelo', piel: '#6d4732', pelo: '#1f1714', delantal: '#5a4030' }, guardia: { ropa: '#4a4648', otra: '#4a4648', bajo: '#2e2a2c', filo: '#d9542f', cabeza: 'panuelo', delantal: '#6a4a34', barba: 0.08 } },
};
/** Aleja una cara de la otra: justo en el mismo lugar se mezclan, y se ven parches oscuros. */
const afuera = (g: G): G => { const p = g.getAttribute('position'), n = g.getAttribute('normal'); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.003, p.getY(i) + n.getY(i) * 0.003, p.getZ(i) + n.getZ(i) * 0.003); return g; };
/** Un paño que se ve de los dos lados. */
const doble = (f: number, c: number, p: (u: number, v: number) => Tres, tono: Parameters<typeof piel>[1], adentro: Parameters<typeof piel>[1] = tono, clave?: string): G[] => [afuera(estampa(paño(f, c, p), tono, 0.06, clave)), afuera(estampa(paño(f, c, (u, v) => p(u, 1 - v)), adentro, 0.06, clave && `${clave}-adentro`))];
const cuadro = (x: number, y: number, t: Traje): Color => COLORES[Math.abs(Math.floor(x * 11 + 40) * 3 + Math.floor(y * 9) * 5) % COLORES.length] ?? t.ropa;

function cabeza(t: Traje, c: Color): G[] {
  const corto = () => melena(c, frente(0.183, 0.092, 0.0), 0.013), largo = () => melena(c, (a) => (a < 0.75 ? 0.182 : a < 1.3 ? 0.182 - ((a - 0.75) / 0.55) * 0.31 : -0.14 - (a - 1.3) * 0.04), 0.014);
  const aro = (y: number, r: number, g: number, tono: Color) => pieza(new THREE.TorusGeometry(r, g, 6, 34), tono, [0, y, -0.002], [0.98, 1.16, 1], [Math.PI / 2 - 0.08, 0, 0]);
  switch (t.cabeza) {
    case 'peinado': return [];
    case 'suelto': return [t.falda ? largo() : corto()];
    case 'trenzas': return [corto(), ...[-1, 1].flatMap((k) => trenza(k * 0.086, 9, c))];
    // Un pañuelo atado atrás, con las dos puntas sueltas.
    case 'panuelo': return [corto(), estampa(pelo(frente(0.205, 0.115, -0.01), 0.022, 11), (x, y) => (Math.sin(x * 70) * Math.sin(y * 70) > 0.72 ? PAPEL : t.filo), 0.05, 'senores-4'), ...[-1, 1].flatMap((k) => doble(6, 4, (u, v) => [k * (0.01 + u * 0.05) + (v - 0.5) * 0.035, 0.13 - u * 0.13, -0.135 - u * 0.05], t.filo))];
    // Galera alta, con una cinta.
    case 'galera': return [t.falda ? largo() : corto(), pieza(torno([[0, 0.43], [0.098, 0.43], [0.102, 0.42], [0.088, 0.24], [0.092, 0.212], [0.165, 0.206], [0.17, 0.198], [0.09, 0.19]], 34), '#221c2c', [0, 0, -0.008], [1, 1, 1.1]), pieza(new THREE.CylinderGeometry(0.0915, 0.0905, 0.035, 34, 1, true), t.filo, [0, 0.238, -0.008], [1, 1, 1.1])];
    // Medio cráneo de algo con dientes, puesto de casco.
    case 'hueso': return [corto(), pieza(torno([[0, 0.3], [0.05, 0.292], [0.09, 0.262], [0.112, 0.21], [0.113, 0.165], [0.1, 0.163]], 26), HUESO, [0, 0, -0.012], [1, 1, 1.2]), ...par(pieza(bola(0.026, 10), '#3a2c22', [0.052, 0.225, 0.092], [1, 0.9, 0.6])), pieza(tubo([[0, 0.235, 0.1], [0, 0.225, 0.17], [0, 0.19, 0.2]] as Tres[], 0.05, 0.5, 8, 9), HUESO, [0, 0, 0]), ...[-2, -1, 0, 1, 2].map((k) => pieza(new THREE.ConeGeometry(0.009, 0.035, 5), '#fffaf0', [k * 0.026, 0.152, 0.13 - Math.abs(k) * 0.012], [1, 1, 1], [Math.PI, 0, 0]))];
    // Un gorro de parches con una aguja enhebrada.
    case 'retazos': return [corto(), estampa(pelo(frente(0.21, 0.12, -0.01), 0.026, 13), (x, y) => cuadro(x * 2.2, y * 2.2, t), 0.05, 'senores-3'), aro(0.188, 0.107, 0.01, t.filo), pieza(new THREE.CylinderGeometry(0.004, 0.0015, 0.2, 6), '#dfe4ea', [0.09, 0.26, 0.06], [1, 1, 1], [0.3, 0, -0.9]), pieza(tubo([[0.17, 0.32, 0.03], [0.2, 0.2, 0.0], [0.15, 0.1, -0.03], [0.17, 0.0, -0.02]] as Tres[], 0.005), t.filo, [0, 0, 0])];
    // Una corona de hojas con dos ramas.
    case 'hojas': return [t.falda ? largo() : corto(), aro(0.185, 0.103, 0.01, '#5a4028'), ...vuelta(13, (co, s, a, i) => piel(en(esfera(0.032, 8), [co * 0.112, 0.205 + (i % 2) * 0.018, s * 0.13], [0.45, 1.5, 0.9], [s * 0.5, -a, -co * 0.5]), i % 3 ? t.otra : t.filo, 0.12)), ...par(pieza(tubo([[0.07, 0.24, -0.01], [0.12, 0.34, -0.03], [0.1, 0.43, -0.05]] as Tres[], 0.011, 0.35, 9, 6), '#6a4a30', [0, 0, 0])), ...par(pieza(tubo([[0.11, 0.32, -0.025], [0.17, 0.38, 0.0]] as Tres[], 0.007, 0.4, 6, 5), '#6a4a30', [0, 0, 0]))];
    // El pelo recogido bien alto y una peineta de cinco puntas.
    case 'peineta': return [largo(), moño(c, [0, 0.265, -0.045], 0.07, [1.05, 0.9, 1]), ...vuelta(5, (_c, _s, _a, i) => { const k = (i - 2) * 0.42; return pieza(new THREE.ConeGeometry(0.012, 0.1 - Math.abs(i - 2) * 0.016, 5), t.filo, [Math.sin(k) * 0.085, 0.275 + Math.cos(k) * 0.055, -0.02], [1, 1, 1], [-0.12, 0, -k]); }), pieza(new THREE.OctahedronGeometry(0.014), t.filo, [0, 0.196, 0.115])];
    // Casco redondo, con nasal y dos cuernos.
    case 'cuernos': return [corto(), ...(t.falda ? [-1, 1].flatMap((k) => trenza(k * 0.088, 12, c)) : []), pieza(torno([[0, 0.3], [0.04, 0.292], [0.08, 0.262], [0.103, 0.215], [0.109, 0.165], [0.1, 0.163]], 30), '#8f98a3', [0, 0, -0.006], [0.98, 1, 1.14]), aro(0.168, 0.107, 0.011, t.falda ? ORO : '#6a5a48'), pieza(new THREE.BoxGeometry(0.018, 0.075, 0.01), t.falda ? ORO : '#6a5a48', [0, 0.148, 0.124], [1, 1, 1], [-0.12, 0, 0]), ...par(pieza(tubo([[0.095, 0.21, 0], [0.165, 0.225, 0.005], [0.195, 0.3, 0.015], [0.18, 0.375, 0.03]] as Tres[], 0.026, 0.15, 12, 9), HUESO, [0, 0, 0]))];
    // Sombrero de tres puntas, con una pluma.
    case 'tricornio': return [corto(), pieza(torno([[0, 0.29], [0.07, 0.285], [0.1, 0.25], [0.104, 0.18]], 28), t.ropa === '#e6e0d0' ? '#4a3a2e' : '#2a2230', [0, 0, -0.004], [1, 1, 1.14]), ...doble(5, 54, (u, v) => { const a = v * Math.PI * 2, r = 0.104 + u * (0.085 + 0.035 * Math.cos(a * 3)); return [Math.sin(a) * r, 0.19 + u * u * (0.075 - 0.055 * Math.cos(a * 3)), Math.cos(a) * r * 1.1 - 0.004]; }, (_x, y) => (y > 0.262 ? t.filo : t.ropa === '#e6e0d0' ? '#4a3a2e' : '#2a2230'), undefined, 'senores-tricornio'), ...(t.capa ? doble(12, 4, (u, v) => { const g = (v - 0.5) * 0.06 * Math.sin(Math.PI * Math.min(1, u + 0.12)); return [-0.13 - u * 0.09, 0.24 + Math.sin(u * 2) * 0.13 + g, 0.02 - u * 0.2]; }, '#f0ead8') : [])];
    // Un barquito de papel, con los dobleces marcados.
    case 'papel': return [t.falda ? largo() : corto(), ...doble(10, 40, (u, v) => { const a = v * Math.PI * 2, r = 0.118 * (1 - u * 0.96), punta = 0.05 * Math.cos(a) ** 2; return [Math.sin(a) * r * 0.95, 0.185 + u * 0.17 + punta * (1 - u), Math.cos(a) * r * 1.3]; }, (x, y) => (Math.abs(x) < 0.006 || y < 0.2 + 0.05 * Math.max(0, 1 - (x / 0.11) ** 2) ? TINTA : PAPEL), undefined, 'senores-papel')];
    // Un sombrero de hongo, ancho y con lunares.
    case 'seta': { const R: [number, number][] = [[0, 0.36], [0.07, 0.35], [0.14, 0.315], [0.2, 0.255], [0.222, 0.205], [0.212, 0.188], [0.1, 0.196]]; return [corto(), pieza(torno(R, 36), t.ropa, [0, 0, -0.006], [1, 1, 1.08]), aro(0.196, 0.104, 0.012, t.filo), ...vuelta(6, (co, s, _a, i) => pieza(bola(0.026 + (i % 2) * 0.008, 10), t.filo, [co * 0.15, 0.292, s * 0.162 - 0.006], [1, 0.45, 1], [s * 0.6, 0, -co * 0.6])), pieza(bola(0.034, 10), t.filo, [0.02, 0.352, 0], [1, 0.4, 1])]; }
    // Vueltas de tela, una piedra al frente y una pluma corta.
    case 'turbante': return [corto(), pieza(bola(0.104, 20), t.filo, [0, 0.215, -0.008], [1, 0.9, 1.14]), ...[0, 1, 2, 3].map((k) => pieza(new THREE.TorusGeometry(0.106 - k * 0.011, 0.031, 9, 36), k % 2 ? t.otra : t.ropa === '#2f3f78' ? PAPEL : t.ropa, [0, 0.178 + k * 0.033, -0.006], [1, 1.14, 1], [Math.PI / 2 + (k % 2 ? 0.2 : -0.16), (k % 2 ? 0.12 : -0.1), 0])), pieza(new THREE.OctahedronGeometry(0.022), '#5ad0d8', [0, 0.215, 0.145], [1, 1.3, 0.6]), pieza(new THREE.ConeGeometry(0.016, 0.12, 6), PAPEL, [0, 0.295, 0.118], [1, 1, 0.4], [0.2, 0, 0])];
    // El pelo en un rodete, con dos palillos y tres flores.
    case 'rodete': return [t.falda ? largo() : corto(), moño(c, [0, 0.262, -0.05], 0.058, [1.1, 0.85, 1]), ...[-1, 1].map((k) => pieza(new THREE.CylinderGeometry(0.0045, 0.0045, 0.24, 6), t.filo, [k * 0.012, 0.27, -0.05], [1, 1, 1], [0, 0, k * 1.05])), ...(t.falda ? [[0.092, 0.205, 0.035], [0.1, 0.17, 0.0], [0.078, 0.238, 0.0]] as const : [[0.1, 0.19, 0.02]] as const).flatMap(([x, y, z]) => [...vuelta(5, (co, s) => pieza(bola(0.0125, 8), '#fbe4ea', [x + 0.006, y + s * 0.014, z + co * 0.014], [0.5, 1, 1])), pieza(bola(0.008, 8), ORO, [x + 0.013, y, z])])];
    case 'capucha': return [corto(), ...doble(12, 26, (u, v) => { const a = (v - 0.5) * 4.7, r = 0.128 - 0.128 * u ** 3; return [Math.sin(a + Math.PI) * r, -0.05 + u * 0.36, Math.cos(a + Math.PI) * r * 1.14 - 0.012 - u * u * 0.03]; }, t.capa ?? t.ropa, oscurecer(t.capa ?? t.ropa, 0.6))];
  }
}
/** `civil`: un vecino, con los detalles que le tocan. Los señores y sus guardias van siempre igual. */
function vestir(p: Personaje, t: Traje, civil = false): Ropa {
  // Qué dibujo tiene la tela, sin importar de qué colores.
  const dibujo = t.retazos ? 'retazos' : t.rayas ? (t.otra === t.ropa ? 'filetes' : 'rayas') : 'mitades';
  const sombra = oscurecer(t.ropa, 0.7), tela = (x: number, y: number): Color => (t.retazos ? cuadro(x, y, t) : t.rayas ? (Math.floor(y * 22) % 2 ? t.ropa : t.otra === t.ropa ? (Math.floor(y * 22) % 4 ? t.ropa : t.filo) : t.otra) : x > 0 ? t.ropa : t.otra);
  const ropa: G[] = [prenda((x, y) => (Math.abs(y - 1.325) < 0.012 ? t.filo : tela(x, y)), 0.014, 0, `senores-2-${dibujo}`), rollo(0.142, 0.016, 0.98, 0, t.cabeza === 'papel' ? t.filo : '#5c4030', 1.06, 0.8), pieza(new THREE.TorusGeometry(0.02, 0.007, 6, 14), t.filo, [0, 0.98, 0.135]), ...[1.08, 1.17, 1.26].map((y) => pieza(bola(0.01, 8), t.filo, [0, y, pecho(0, y, 0.018)]))];
  if (t.capa) { const tono = t.capa; ropa.push(...doble(18, 28, (u, v) => { const a = (v - 0.5) * 2.9, r = 0.15 + u * 0.14; return [Math.sin(a) * r * 1.2, 1.38 - u * 1.08, -Math.cos(a) * r * 0.85 - 0.02 - Math.sin(v * 30) * 0.01 * u]; }, (_x, y) => (y < 0.34 ? t.filo : tono), t.cuello ? t.filo : oscurecer(tono, 0.6), 'senores-capa')); }
  if (t.cuello) ropa.push(...doble(8, 24, (u, v) => { const a = (v - 0.5) * 3.1, r = 0.09 + u * 0.09; return [Math.sin(a) * r * 1.15, 1.36 + u * (0.2 - 0.1 * Math.abs(v - 0.5)), -Math.cos(a) * r * 0.95 - 0.01]; }, t.capa ?? t.ropa, t.filo));
  if (t.pieles) ropa.push(rollo(0.125, 0.045, 1.35, -0.005, t.pieles, 1.3, 1));
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(piel(paño(16, 12, (u, v) => { const y = 1.24 - u * 0.62, x = (v - 0.5) * (0.17 + u * 0.12); return [x, y, t.falda && y < 0.98 ? pecho(x, 0.98, 0.03) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, 0.028) : pecho(x, 0.84, 0.028) + (0.84 - y) * 0.2 + 0.03]; }), tono, 0.06))); }
  const piernas = pantalon(t.bajo, oscurecer(t.bajo, 0.7), 0.24);
  // Faldón de la túnica, hasta medio muslo.
  if (!t.falda) piernas.unshift(estampa(paño(8, 44, (u, v) => { const a = v * Math.PI * 2, r = (0.156 + u * 0.055) * (1 + Math.cos(a * 8) * 0.03 * u); return [Math.cos(a) * r, 0.96 - u * 0.28, Math.sin(a) * r * 0.82]; }), (x, y) => (y < 0.71 ? t.filo : tela(x, y)), 0.06, `senores-1-${dibujo}`));
  if (t.falda) piernas.unshift(estampa(en(paño(12, 72, (u, v) => { const a = v * Math.PI * 2, r = (0.152 + 0.13 * u) * (1 + Math.cos(a * 11) * 0.045 * u); return [Math.cos(a) * r, -u * 0.86, Math.sin(a) * r * 0.86]; }), [0, 0.96, 0]), (x, y) => (y < 0.15 ? t.filo : t.rayas || t.retazos ? tela(x, y) : y < 0.22 ? sombra : t.ropa), 0.07, `senores-0-${dibujo}`));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? t.filo, 0.018, !!t.falda));
  return { tela: 'terciopelo', cabeza: [...(t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.filo) : cabeza(t, p.pelo)), ...(civil && t.cabeza !== 'peinado' ? detalles(p, !t.capa && ['suelto', 'galera', 'tricornio', 'hojas'].includes(t.cabeza)) : []), ...(t.barba ? [barba(p.pelo, t.barba)] : [])], ropa, piernas, manga: t.ropa, puno: t.filo };
}

const ROLES: readonly Rol[] = [{ id: 'senor', oficio: '', dice: [] }, { id: 'guardia', oficio: '', vela: true, dice: [] }];
/** Alguien que se viste así, sin ser de ninguna ciudad. */
export const vestida = (id: string, x: Traje, llama: Color): Pick<Cultura, 'roles' | 'aspecto'> => ({ roles: ROLES, aspecto: () => ({ id, nombre: '', bioma: 'bosque', ropa: x.ropa, piel: x.piel ?? PIEL[0]!, pelo: x.pelo ?? PELO[0]!, ojos: x.ojos ?? '#3a2517', llama, voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, x) }) });
/** La gente de un dominio sin ciudad: quien manda y su patrulla. */
export function genteDe(d: Cual): Pick<Cultura, 'roles' | 'aspecto'> | null {
  const t = TRAJES[d];
  if (!t) return null;
  return { roles: ROLES, aspecto: (rol, n) => {
    const x = rol.id === 'senor' ? t.senor : t.guardia;
    return { id: `${d}-${rol.id}`, nombre: '', semilla: rol.id === 'senor' ? 0 : n, ...(x.barba ? { ella: false } : x.falda ? { ella: true } : {}), bioma: 'bosque', ropa: x.ropa, piel: x.piel ?? PIEL[n % PIEL.length]!, pelo: x.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: x.ojos ?? '#3a2517', llama: colorDe(d), voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, x) };
  } };
}

/** La ropa de una ciudad, según el oficio. Quien manda se viste igual que en su sede. */
export const vestuario = (d: Cual, trajes: Record<string, Traje>, otros: Record<string, readonly Traje[]>, tonos: { piel?: readonly Color[]; pelo?: readonly Color[]; ojos?: Color } = {}): Cultura['aspecto'] => (rol, n) => {
  const t = rol.id === 'custodia' ? TRAJES[d]!.senor : delRopero(trajes, otros, rol, n), piel = tonos.piel ?? PIEL, pelos = tonos.pelo ?? PELO;
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: d, ropa: t.ropa, piel: t.piel ?? piel[n % piel.length]!, pelo: t.pelo ?? pelos[(n >> 3) % pelos.length]!, ojos: t.ojos ?? tonos.ojos ?? '#3a2517', llama: colorDe(d), voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t, rol.id !== 'custodia') };
};
