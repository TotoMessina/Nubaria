import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import { corteEn, en, esfera, paño, par, piel } from '../../../render/animales';
import { estampa } from '../../../render/estampa';
import { como, otroComo } from '../../../render/materias';
import { bola, pieza, torno, tubo, type Tres } from '../../../render/piezas';
import { CABEZA, oscurecer, pantalon, pecho, prenda, type Ropa } from '../../habitantes/persona';
import type { Personaje } from '../../habitantes/personajes';
import { delRopero } from '../../habitantes/vestuario';
import { juntar } from '../escarcha/ropa';
import type { Cultura, Rol } from '../tipos';

type G = THREE.BufferGeometry;
type Cabeza = 'domo' | 'pantalla' | 'aleta' | 'antenas' | 'halo';
interface Traje { ropa: Color; luz: Color; cabeza: Cabeza; /** Hombreras grandes y placas. */ blindaje?: true; /** Un anillo ancho en vez de pollera. */ campana?: true; mochila?: true; hojas?: true }

const METAL: Color[] = ['#a9b6c6', '#8f9db3', '#c3c9d2', '#7f8ea6', '#b5a8a0'].map((c) => como('metal', c)), OSCURO = '#262c38', CELESTE = '#7df6ff', ROSA = '#ff7ade', LIMA = '#c8ff7a', AMBAR = '#ffc65a';
/** Cómo es cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { ropa: '#e6ecf5', luz: CELESTE, cabeza: 'halo', campana: true }, mercader: { ropa: '#c07a3a', luz: AMBAR, cabeza: 'domo', mochila: true }, tabernera: { ropa: '#a83a8a', luz: ROSA, cabeza: 'aleta', campana: true }, centinela: { ropa: '#39465e', luz: '#ff5a5a', cabeza: 'aleta', blindaje: true },
  mecanica: { ropa: '#d8a02a', luz: AMBAR, cabeza: 'antenas', mochila: true }, locutor: { ropa: '#5a3fa0', luz: ROSA, cabeza: 'pantalla' }, jardinera: { ropa: '#4f8f5a', luz: LIMA, cabeza: 'domo', hojas: true, campana: true }, pantalla: { ropa: '#2f6f8a', luz: CELESTE, cabeza: 'pantalla' },
  chispa: { ropa: '#e8c83a', luz: CELESTE, cabeza: 'antenas' }, vecino: { ropa: '#58657c', luz: CELESTE, cabeza: 'antenas' }, vecina: { ropa: '#3f9aa8', luz: LIMA, cabeza: 'domo', campana: true },
};
/** Otras carcasas para los que no tienen un oficio a la vista. */
const OTROS: Record<string, readonly Traje[]> = {
  vecino: [{ ropa: '#7a4f3a', luz: AMBAR, cabeza: 'domo', mochila: true }, { ropa: '#3f6a5a', luz: LIMA, cabeza: 'pantalla' }, { ropa: '#6a6f7c', luz: ROSA, cabeza: 'aleta' }],
  vecina: [{ ropa: '#8a5aa8', luz: CELESTE, cabeza: 'antenas', campana: true }, { ropa: '#c0a04a', luz: ROSA, cabeza: 'pantalla', campana: true }, { ropa: '#4a6fa8', luz: AMBAR, cabeza: 'aleta', hojas: true }],
};

/** Una franja que rodea la cara por delante, de una altura a otra, `g` metros más afuera. */
const banda = (y0: number, y1: number, g: number, abre: number, tono: Parameters<typeof piel>[1]): G => piel(paño(5, 24, (u, v) => { const a = (v - 0.5) * abre, y = y0 + (y1 - y0) * u, [, z, an, fo] = corteEn(CABEZA, y); return [Math.sin(a) * (an + g), y, z + Math.cos(a) * (fo + g)]; }), tono, 0.02);
function cabeza(tipo: Cabeza, metal: Color, t: Traje): G[] {
  const orejas = par(pieza(new THREE.CylinderGeometry(0.03, 0.036, 0.026, 14), OSCURO, [0.096, 0.1, 0], [1, 1, 1], [0, 0, Math.PI / 2])), rejilla = [0.03, 0.044].map((y) => banda(y, y + 0.006, 0.006, 0.8, OSCURO));
  // La visera tapa los ojos: adentro corre una línea de luz.
  const visera = [banda(0.074, 0.15, 0.013, 2.5, OSCURO), banda(0.1, 0.122, 0.016, 2.1, t.luz)], casco = piel(en(torno([[0, 0.29], [0.04, 0.283], [0.08, 0.258], [0.103, 0.215], [0.11, 0.15], [0.106, 0.146]], 30), [0, 0, -0.004], [0.96, 1, 1.12]), metal, 0.04);
  const nuca = piel(paño(6, 18, (u, v) => { const a = Math.PI + (v - 0.5) * 3.4, r = 0.106 - u * 0.02; return [Math.sin(a) * r * 0.96, 0.16 - u * 0.17, Math.cos(a) * r * 1.12]; }), metal, 0.04), comun = [casco, nuca, ...orejas];
  switch (tipo) {
    case 'domo': return [...comun, ...visera, ...rejilla, pieza(new THREE.TorusGeometry(0.108, 0.008, 6, 34), t.luz, [0, 0.165, -0.004], [0.96, 1.12, 1], [Math.PI / 2, 0, 0])];
    case 'antenas': return [...comun, ...visera, ...rejilla, ...par(pieza(tubo([[0.098, 0.1, 0], [0.13, 0.2, -0.01], [0.125, 0.33, -0.02]] as Tres[], 0.007, 0.6, 8, 6), OSCURO, [0, 0, 0])), ...par(pieza(bola(0.017, 9), t.luz, [0.125, 0.34, -0.02]))];
    // Una aleta de adelante hacia atrás.
    case 'aleta': return [...comun, ...visera, ...rejilla, ...[1, -1].map((s) => piel(paño(14, 3, (u, v) => { const a = -0.5 + u * 2.5; return [s * (v - 0.5) * 0.02, 0.16 + Math.cos(a) * (0.135 + 0.045 * Math.sin(u * Math.PI)), -Math.sin(a) * (0.15 + 0.03 * Math.sin(u * Math.PI))]; }), t.luz, 0.03))];
    // Un anillo que flota alrededor de la cabeza.
    case 'halo': return [...comun, ...visera, pieza(new THREE.TorusGeometry(0.17, 0.008, 7, 44), t.luz, [0, 0.27, -0.03], [1, 1, 1], [Math.PI / 2 - 0.35, 0, 0]), pieza(new THREE.OctahedronGeometry(0.02), t.luz, [0, 0.2, 0.124])];
    // En lugar de cara, una pantalla con dos ojos y una sonrisa.
    case 'pantalla': return [pieza(new THREE.BoxGeometry(0.27, 0.23, 0.25), metal, [0, 0.12, 0]), pieza(new THREE.BoxGeometry(0.23, 0.18, 0.01), OSCURO, [0, 0.125, 0.127]), ...par(pieza(new THREE.BoxGeometry(0.026, 0.05, 0.008), t.luz, [0.05, 0.145, 0.133])), pieza(tubo([[-0.055, 0.085, 0.134], [0, 0.066, 0.134], [0.055, 0.085, 0.134]] as Tres[], 0.007), t.luz, [0, 0, 0]), ...orejas.map((g, i) => g.translate(i ? -0.045 : 0.045, 0, 0)), pieza(tubo([[0.06, 0.23, 0], [0.09, 0.33, -0.02]] as Tres[], 0.006), OSCURO, [0, 0, 0]), pieza(bola(0.014, 8), t.luz, [0.09, 0.335, -0.02])];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const sombra = oscurecer(t.ropa, 0.6);
  const ropa: G[] = [
    // El pecho en placas, con las juntas oscuras.
    prenda((x, y) => (Math.abs(y - 1.05) < 0.007 || Math.abs(y - 1.27) < 0.006 || (y > 1.05 && y < 1.27 && Math.abs(Math.abs(x) - 0.085) < 0.005) ? OSCURO : y < 0.92 ? sombra : t.ropa), 0.017, 0, 'voltaje-1'),
    pieza(torno([[0, 0.02], [0.034, 0.016], [0.044, 0.004], [0.046, 0]], 20), OSCURO, [0, 1.17, pecho(0, 1.17, 0.016)], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.SphereGeometry(0.03, 14, 10), t.luz, [0, 1.17, pecho(0, 1.17, 0.026)], [1, 1, 0.45]),
    pieza(new THREE.TorusGeometry(0.15, 0.013, 7, 32), OSCURO, [0, 0.96, 0], [1.05, 0.8, 1], [Math.PI / 2, 0, 0]), ...[-0.05, 0, 0.05].map((x, i) => pieza(new THREE.BoxGeometry(0.026, 0.012, 0.012), i === 1 ? t.luz : p.piel, [x, 1.085, pecho(x, 1.085, 0.02)])),
  ];
  ropa.push(...par(t.blindaje ? pieza(new THREE.BoxGeometry(0.15, 0.09, 0.19), t.ropa, [0.215, 1.33, 0], [1, 1, 1], [0, 0, -0.35]) : pieza(new THREE.SphereGeometry(0.068, 16, 12), p.piel, [0.18, 1.305, 0])));
  if (t.blindaje) ropa.push(...par(pieza(new THREE.BoxGeometry(0.13, 0.012, 0.012), t.luz, [0.222, 1.345, 0.098], [1, 1, 1], [0, 0, -0.35])));
  if (t.mochila) ropa.push(pieza(new THREE.BoxGeometry(0.24, 0.3, 0.12), sombra, [0, 1.16, -0.18]), ...[-0.06, 0.06].map((x) => pieza(new THREE.CylinderGeometry(0.036, 0.036, 0.26, 14), p.piel, [x, 1.2, -0.25])), pieza(new THREE.BoxGeometry(0.16, 0.02, 0.01), t.luz, [0, 1.04, -0.245]));
  // Una planta que le crece en el hombro.
  if (t.hojas) ropa.push(...[0, 1, 2, 3].map((i) => piel(en(esfera(0.03, 8), [0.17 + Math.cos(i * 1.7) * 0.03, 1.4 + i * 0.022, Math.sin(i * 1.7) * 0.035], [1.5, 0.35, 0.8], [0, i * 1.7, 0.5]), i % 2 ? '#7fc25a' : '#5a9a44', 0.12)));
  const piernas = pantalon((y) => (Math.abs(y - 0.5) < 0.012 || Math.abs(y - 0.3) < 0.006 ? OSCURO : y > 0.5 ? sombra : p.piel), otroComo('loza', t.ropa), 0.13).map((g, i) => juntar(g, pieza(new THREE.SphereGeometry(0.05, 14, 10), OSCURO, [i ? -0.09 : 0.09, 0.5, 0.014])));
  if (t.campana) piernas.unshift(estampa(en(paño(8, 40, (u, v) => { const a = v * Math.PI * 2, r = 0.152 + 0.17 * u ** 1.6; return [Math.cos(a) * r, -u * 0.42, Math.sin(a) * r * 0.9]; }), [0, 0.95, 0]), (_x, y) => (y < 0.55 ? t.luz : Math.abs(y - 0.72) < 0.008 ? OSCURO : t.ropa), 0.04, 'voltaje-0'));
  return { tela: 'loza', cabeza: cabeza(t.cabeza, p.piel, t), ropa, piernas, manga: t.blindaje ? t.ropa : p.piel, puno: OSCURO };
}
export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n), metal = METAL[n % METAL.length]!;
  return { id: rol.id, nombre: '', cara: null, bioma: 'voltaje', ropa: t.ropa, piel: metal, pelo: metal, ojos: OSCURO, llama: t.luz, voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
