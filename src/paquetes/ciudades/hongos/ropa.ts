import * as THREE from 'three';
import { barba, melena, moño, trenza } from '../../habitantes/cabellera';
import type { Color } from '../../../motor/tipos';
import { cuelga } from '../../habitantes/talle';
import { en, esfera, paño, par, piel } from '../../../render/animales';
import { estampa } from '../../../render/estampa';
import { como } from '../../../render/materias';
import { pieza, torno, tubo, type Tres } from '../../../render/piezas';
import { frente, oscurecer, pantalon, pecho, pelo, prenda, type Ropa } from '../../habitantes/persona';
import type { Personaje } from '../../habitantes/personajes';
import { accesorio, arreglo, delRopero, detalles, type Variante } from '../../habitantes/vestuario';
import { juntar, rollo } from '../escarcha/ropa';
import type { Cultura, Rol } from '../tipos';

type G = THREE.BufferGeometry;
type Cabeza = 'seta' | 'capucha' | 'bocina' | 'caido' | 'rodete' | 'casco' | 'panuelo';
/** Con lo que deja la espalda despejada, puede asomar el pelo. */
const DESPEJADAS: readonly Cabeza[] = ['bocina', 'seta'];
interface Traje extends Variante { ropa: Color; bajo: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; /** Color del sombrero o del pañuelo. */ tela?: Color; /** Manto corto, con el borde ondulado como el de un hongo. */ manto?: Color; delantal?: Color; falda?: true; barba?: number; pelo?: Color }

const PIEL: Color[] = ['#e0b491', '#c58f6c', '#8f6044', '#eac8ab', '#6f4832', '#b27e5c'], PELO: Color[] = ['#5a4a42', '#2b2320', '#8a7a6c', '#7a4a38', '#b8a58c', '#4a3550'], OJOS: Color[] = ['#5a5a6a', '#3a2a24', '#6a5a7a', '#5f6f5a'];
const CREMA = '#eee3c8', LATON = como('metal', '#d9ae58'), CUERO = como('cuero', '#5f4a3a'), LAMINA = '#d5dcae';
/** Cómo se viste cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { ropa: '#6d5480', bajo: '#4a3a58', cabeza: 'bocina', manto: '#cbb8d8', falda: true, pelo: '#d9d2cc' }, mercader: { ropa: '#b8803a', bajo: '#5a4a3a', cabeza: 'seta', tela: '#d29a45' }, escriba: { ropa: '#47586e', bajo: '#38424f', cabeza: 'caido', tela: '#8a6a3a', manto: '#7a6a8c', barba: 0.12, pelo: '#cfc8bf' },
  tabernera: { ropa: '#a8473a', bajo: '#6a3a34', cabeza: 'seta', tela: '#b8402f', delantal: CREMA, falda: true }, tamborero: { ropa: '#9a5a3c', bajo: '#4f4038', cabeza: 'panuelo', tela: '#c4543e', delantal: '#c9a578', barba: 0.05 }, farolero: { ropa: '#5d5a4a', bajo: '#403c34', cabeza: 'casco', manto: '#7a6a4a' },
  criadora: { ropa: '#7f9a78', bajo: '#55644e', cabeza: 'seta', tela: '#4d8f86', delantal: '#cfc49a', falda: true }, bodeguero: { ropa: '#7a4a56', bajo: '#4a3a3a', cabeza: 'caido', tela: '#6a3a48', delantal: '#8a6a4a', barba: 0.09 }, tintorera: { ropa: '#e3d6c0', bajo: '#8a5aa0', cabeza: 'panuelo', tela: '#7d5699', delantal: '#9a6ab0', falda: true },
  destilador: { ropa: '#5f8f8a', bajo: '#3f5a58', cabeza: 'capucha', tela: '#4d7f7a', delantal: '#d8ccb0' }, cavadora: { ropa: '#a08058', bajo: '#5f4c3a', cabeza: 'casco', delantal: CUERO }, nina: { ropa: '#d29a45', bajo: '#8a5aa0', cabeza: 'seta', tela: '#7d5699', falda: true }, nino: { ropa: '#6f9088', bajo: '#5a4a3a', cabeza: 'caido', tela: '#b8402f' },
  vecino: { ropa: '#8a7a5a', bajo: '#4a443a', cabeza: 'seta', tela: '#8f5f3a', barba: 0.06 }, vecina: { ropa: '#94648a', bajo: '#5a4358', cabeza: 'rodete', manto: '#e0cfa8', falda: true },
};
/** Otros trajes para los que no tienen un oficio a la vista: así dos vecinos rara vez van iguales. */
const OTROS: Record<string, readonly Traje[]> = {
  vecina: [{ ropa: '#6a8a94', bajo: '#44585f', cabeza: 'seta', tela: '#c4864a', falda: true, extra: 'chal', tonoExtra: '#a8473a' }, { ropa: '#b0704a', bajo: '#6a4434', cabeza: 'peinado', falda: true, delantal: CREMA }, { ropa: '#7a8a5a', bajo: '#4f5a3f', cabeza: 'caido', tela: '#8a5aa0', falda: true, extra: 'collar', tonoExtra: LAMINA }],
  vecino: [{ ropa: '#5f6f8a', bajo: '#3f4452', cabeza: 'caido', tela: '#4d8f86', extra: 'bolso', tonoExtra: '#8a6a45' }, { ropa: '#9a5a4a', bajo: '#4a3a36', cabeza: 'peinado', manto: '#c9b48c' }, { ropa: '#6f7a4a', bajo: '#4a4636', cabeza: 'capucha', tela: '#565f3a', barba: 0.1 }],
  nina: [{ ropa: '#7ab0a0', bajo: '#4d6f68', cabeza: 'rodete', falda: true }, { ropa: '#c86a8a', bajo: '#6a4358', cabeza: 'peinado', falda: true }], nino: [{ ropa: '#a87a3a', bajo: '#5a4a3a', cabeza: 'seta', tela: '#4d7f9a' }, { ropa: '#7a5a8a', bajo: '#4a3f52', cabeza: 'peinado', extra: 'panuelo', tonoExtra: '#d29a45' }],
};

function cabeza(tipo: Cabeza, c: Color, tela: Color): G[] {
  const corto = () => melena(c, frente(0.185, 0.09, 0.02), 0.014), largo = () => melena(c, (a) => (a < 0.75 ? 0.184 : a < 1.25 ? 0.184 - ((a - 0.75) / 0.5) * 0.33 : -0.15 - (a - 1.25) * 0.05), 0.017);
  const aro = (y: number, r: number, g: number, tono: Color) => pieza(new THREE.TorusGeometry(r, g, 6, 34), tono, [0, y, -0.002], [0.98, 1.16, 1], [Math.PI / 2 - 0.08, 0, 0]);
  switch (tipo) {
    // Un sombrero de hongo, con pintas y las láminas a la vista por debajo.
    case 'seta': return [corto(),
      pieza(torno([[0, 0.335], [0.07, 0.325], [0.135, 0.29], [0.185, 0.235], [0.205, 0.185], [0.198, 0.172]], 36), tela, [0, 0, -0.004], [1, 1, 1.08], [-0.05, 0, 0]), pieza(torno([[0.198, 0.172], [0.15, 0.196], [0.09, 0.2]], 36), LAMINA, [0, 0, -0.004], [1, 1, 1.08], [-0.05, 0, 0]),
      ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = 0.04 + (i % 3) * 0.055, y = 0.33 - (r / 0.2) ** 2 * 0.125; return pieza(new THREE.SphereGeometry(0.019 - (i % 3) * 0.003, 9, 7), CREMA, [Math.cos(a) * r, y, Math.sin(a) * r * 1.08 + (y - 0.2) * -0.05], [1, 0.5, 1]); })];
    case 'capucha': return [corto(), piel(pelo((a) => (a < 0.9 ? 0.205 : a < 1.2 ? 0.205 - ((a - 0.9) / 0.3) * 0.26 : -0.06), 0.024, 5), tela, 0.1), rollo(0.1, 0.022, -0.03, 0, oscurecer(tela, 0.75))];
    // Dos bocinas de cobre para oír mejor, en una vincha.
    case 'bocina': return [largo(), aro(0.176, 0.094, 0.009, LATON), ...[-1, 1].flatMap((k) => [
      piel(en(torno([[0.012, 0], [0.018, 0.04], [0.032, 0.085], [0.066, 0.12], [0.07, 0.122], [0.064, 0.126], [0.026, 0.09], [0.01, 0.05]], 20), [k * 0.095, 0.115, 0], [1, 1, 1], [0.35, 0, -k * 1.15]), (x) => (Math.abs(x) > 0.195 ? LATON : '#b5763f'), 0.08), pieza(new THREE.SphereGeometry(0.018, 9, 7), LATON, [k * 0.095, 0.115, 0])])];
    // Gorro largo que se cae de costado, con un cascabel en la punta.
    case 'caido': return [corto(), piel(pelo(() => 0.176, 0.022, 7), tela, 0.1), rollo(0.1, 0.014, 0.182, 0, oscurecer(tela, 0.7), 1, 1.12), piel(tubo([[0, 0.23, -0.01], [0.06, 0.3, -0.05], [0.15, 0.26, -0.09], [0.19, 0.13, -0.1]], 0.08, 0.2, 14, 12), tela, 0.1), pieza(new THREE.SphereGeometry(0.016, 10, 8), LATON, [0.19, 0.118, -0.1])];
    case 'rodete': return [melena(c, frente(0.186, 0.1, 0.03), 0.013), ...[-1, 1].flatMap((k) => [moño(c, [k * 0.085, 0.235, -0.03], 0.042, [1, 0.9, 1]), pieza(new THREE.TorusGeometry(0.034, 0.007, 6, 18), LATON, [k * 0.077, 0.217, -0.028], [1, 1, 1], [Math.PI / 2, k * 0.5, 0])])];
    // Casco de cuero con un farolito adelante, para andar por las galerías.
    case 'casco': return [corto(), piel(pelo(() => 0.17, 0.024, 7), CUERO, 0.08), aro(0.172, 0.104, 0.012, '#8a6a45'), pieza(new THREE.CylinderGeometry(0.03, 0.035, 0.03, 14), LATON, [0, 0.215, 0.118], [1, 1, 1], [Math.PI / 2 - 0.3, 0, 0]), pieza(new THREE.SphereGeometry(0.024, 10, 8), '#fff0b8', [0, 0.219, 0.132], [1, 1, 0.7])];
    case 'panuelo': return [corto(), piel(pelo((a) => (a < 0.8 ? 0.178 : 0.178 - Math.min(1, (a - 0.8) / 0.6) * 0.1), 0.019, 5), tela, 0.1), ...[-1, 1].map((k) => pieza(tubo([[k * 0.01, 0.09, -0.115], [k * 0.05, 0.04, -0.15], [k * 0.07, -0.04, -0.14]], 0.02, 0.5, 10, 8), tela, [0, 0, 0])), ...trenza(0.082, 5, c)];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const sombra = oscurecer(t.ropa, 0.72), clara = `#${new THREE.Color(t.ropa).multiplyScalar(1.3).getHexString()}` as Color;
  const cinto: Tres[] = [[-0.13, 1.0, 0.06], [0, 0.98, 0.128], [0.13, 1.0, 0.06], [0.13, 1.0, -0.05], [0, 1.0, -0.11], [-0.13, 1.0, -0.05], [-0.13, 1.0, 0.06]];
  const ropa: G[] = [
    // Blusón con aros tejidos, como los del pie de un hongo.
    prenda((_x, y) => (y > 1.335 ? CREMA : y < 0.9 ? sombra : Math.floor((y - 0.9) / 0.055) % 3 === 0 ? clara : t.ropa), 0.012, 0, 'hongos-3'),
    pieza(tubo(cinto, 0.015, 1, 30, 7), CUERO, [0, 0, 0], [1.13, 1, 1]), pieza(new THREE.TorusGeometry(0.022, 0.006, 6, 18), LATON, [0, 0.98, 0.145]),
    // Una bolsita y una cuchara de cavar colgadas del cinto.
    piel(en(esfera(0.045, 10), [-0.135, 0.915, 0.075], [0.8, 1.1, 0.7]), '#a58a66', 0.12), pieza(tubo([[0.13, 0.97, 0.09], [0.14, 0.86, 0.1]], 0.008, 1, 4, 6), '#a8845a', [0, 0, 0]), pieza(new THREE.SphereGeometry(0.02, 9, 7), LATON, [0.142, 0.84, 0.1], [0.9, 1.3, 0.5]),
  ];
  if (t.manto) {
    const tono = t.manto;
    // Cae desde los hombros y termina ondulado, con láminas por dentro.
    ropa.push(estampa(paño(16, 72, (u, v) => { const a = v * Math.PI * 2, r = 0.085 + 0.17 * u ** 0.75, o = Math.cos(a * 9) * 0.016 * u; return [Math.cos(a) * (r + o) * 1.12, 1.405 - u * 0.24 - (u > 0.9 ? 0.012 : 0), Math.sin(a) * (r + o) * 0.82 - 0.012]; }), (_x, y) => (y < 1.185 ? CREMA : tono), 0.1, 'hongos-2'), pieza(new THREE.SphereGeometry(0.018, 10, 8), LATON, [0, 1.36, 0.105]));
  }
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(estampa(paño(16, 12, (u, v) => { const y = 1.2 - u * 0.52, x = (v - 0.5) * (0.17 + u * 0.1); return [x, y, t.falda && y < 0.98 ? pecho(x, 0.98, 0.026) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, 0.026) : pecho(x, 0.84, 0.026) + (0.84 - y) * 0.16]; }), (x, y) => (y < 0.72 || Math.abs(x) > 0.115 ? oscurecer(tono, 0.78) : tono), 0.07, `hongos-1-${!!t.falda}`))); }
  const patas = pantalon(t.bajo, CUERO, 0.2), polainas = par(piel(paño(4, 26, (u, v) => { const a = v * Math.PI * 2; return [0.093 + Math.cos(a) * (0.052 + Math.sin(u * 14) * 0.005), 0.29 - u * 0.13, Math.sin(a) * 0.056 - 0.004]; }), '#c9b794', 0.12));
  const piernas = patas.map((g, i) => juntar(g, polainas[i]!));
  // Falda redonda, abultada como una campanilla.
  if (t.falda) piernas.unshift(estampa(en(paño(14, 80, (u, v) => { const a = v * Math.PI * 2, r = (0.15 + 0.125 * Math.sin(Math.min(1, u * 1.15) * 1.75)) * (1 + Math.cos(a * 16) * 0.025 * u); return [Math.cos(a) * r, -u * 0.52, Math.sin(a) * r * 0.82]; }), [0, 0.95, 0]), (_x, y) => (y < 0.47 ? CREMA : y < 0.56 ? t.bajo : sombra), 0.08, 'hongos-0'));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? CUERO, 0.017, !!t.falda));
  return { tela: 'lino', cabeza: [...(t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.tela ?? t.ropa) : [...cabeza(t.cabeza, p.pelo, t.tela ?? t.ropa), ...detalles(p, DESPEJADAS.includes(t.cabeza))]), ...(t.barba ? [barba(p.pelo, t.barba)] : [])], ropa, piernas, manga: t.ropa, puno: CREMA };
}
export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n);
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: 'hongos', ropa: t.ropa, piel: PIEL[n % PIEL.length]!, pelo: t.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: OJOS[(n >> 6) % OJOS.length]!, llama: '#b98fd0', voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
