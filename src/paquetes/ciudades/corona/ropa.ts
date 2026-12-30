import * as THREE from 'three';
import { barba, melena, trenza } from '../../habitantes/cabellera';
import type { Color } from '../../../motor/tipos';
import { cuelga } from '../../habitantes/talle';
import { en, esfera, paño, par, piel } from '../../../render/animales';
import { estampa } from '../../../render/estampa';
import { como } from '../../../render/materias';
import { bola, pieza, torno, tubo, vuelta, type Tres } from '../../../render/piezas';
import { frente, oscurecer, pantalon, pecho, pelo, prenda, type Ropa } from '../../habitantes/persona';
import type { Personaje } from '../../habitantes/personajes';
import { accesorio, arreglo, delRopero, detalles, type Variante } from '../../habitantes/vestuario';
import { juntar, rollo } from '../escarcha/ropa';
import type { Cultura, Rol } from '../tipos';

type G = THREE.BufferGeometry;
type Cabeza = 'corona' | 'yelmo' | 'cofia' | 'pluma' | 'suelto' | 'trenzas' | 'diadema' | 'cascabeles';
/** Con lo que deja la espalda despejada, puede asomar el pelo. */
const DESPEJADAS: readonly Cabeza[] = ['suelto', 'cofia', 'pluma', 'diadema'];
interface Traje extends Variante { ropa: Color; bajo: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; /** El otro color de la túnica, partida al medio. */ mitad?: Color; tela?: Color; capa?: Color; armadura?: true; falda?: true; delantal?: Color; barba?: number; pelo?: Color }

const PIEL: Color[] = ['#ecc8ac', '#d8a582', '#b9835c', '#8f5f40', '#6d4732', '#e0b494'], PELO: Color[] = ['#5a3a22', '#a8703a', '#2c1e17', '#c9a05a', '#8a3f22', '#3f2c20'], OJOS: Color[] = ['#4a6f8a', '#4d6b3c', '#3a2517', '#6a5a3a'];
const ORO = como('metal', '#e0b24a'), PLATA = como('metal', '#b9c0c9'), ACERO = como('metal', '#8f98a3'), CUERO = como('cuero', '#5c4030'), ROJO = '#a32a34';
/** Cómo se viste cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { ropa: ROJO, bajo: '#4a1f26', cabeza: 'corona', capa: '#7a1c28', falda: true, pelo: '#7a4a28' }, mercader: { ropa: '#3f6b58', bajo: '#4a3a2c', cabeza: 'pluma', tela: '#2f5144', barba: 0.05 }, tabernera: { ropa: '#8a4f3a', bajo: '#4f3828', cabeza: 'cofia', delantal: '#efe6d2', falda: true },
  caballero: { ropa: ROJO, bajo: ACERO, cabeza: 'yelmo', mitad: '#efe3c8', armadura: true }, herrero: { ropa: '#5b5650', bajo: '#38322c', cabeza: 'suelto', delantal: CUERO, barba: 0.1 }, cronista: { ropa: '#4b4a7a', bajo: '#33325a', cabeza: 'diadema', capa: '#3a3966', falda: true },
  panadero: { ropa: '#e8dcc0', bajo: '#6a543c', cabeza: 'cofia', delantal: '#ffffff' }, vigia: { ropa: '#4f6b3a', bajo: '#4a3a2c', cabeza: 'pluma', tela: '#3d5530', capa: '#3d5530' }, juglar: { ropa: '#d8a63a', bajo: '#7a2f5a', cabeza: 'cascabeles', mitad: '#7a2f5a', tela: '#7a2f5a' },
  noble: { ropa: '#5a2f6a', bajo: '#2f2438', cabeza: 'pluma', tela: '#46244f', capa: '#3a2f55', barba: 0.04 }, nina: { ropa: '#5f8f6a', bajo: '#6a4a3a', cabeza: 'trenzas', falda: true }, nino: { ropa: '#b0763a', bajo: '#4a4a3a', cabeza: 'suelto' },
  vecina: { ropa: '#6f8a4a', bajo: '#5a4632', cabeza: 'cofia', falda: true, delantal: '#d9ccae' }, vecino: { ropa: '#7a6a4a', bajo: '#4a3f30', cabeza: 'suelto', barba: 0.06 },
};
/** Otros trajes para los que no tienen un oficio a la vista: así dos vecinos rara vez van iguales. */
const OTROS: Record<string, readonly Traje[]> = {
  vecina: [{ ropa: '#a8604a', bajo: '#5a4632', cabeza: 'peinado', gorro: 'panuelo', tela: '#d9c08a', falda: true, extra: 'chal', tonoExtra: '#5f6f8a' }, { ropa: '#5a7a8f', bajo: '#4a3f38', cabeza: 'peinado', falda: true, delantal: '#e6dcc4' }, { ropa: '#8a5a7a', bajo: '#4a3a44', cabeza: 'peinado', gorro: 'flores', tela: '#d87a8a', falda: true, extra: 'collar', tonoExtra: '#a32a34' }],
  vecino: [{ ropa: '#5f7a5a', bajo: '#4a3a2c', cabeza: 'peinado', gorro: 'boina', tela: '#7a3a34', extra: 'bolso', tonoExtra: '#7a5a3a' }, { ropa: '#94603a', bajo: '#3f3a36', cabeza: 'peinado', gorro: 'paja', tela: '#d9bd74', extra: 'herramientas', barba: 0.03 }, { ropa: '#5a5f7a', bajo: '#38343c', cabeza: 'pluma', tela: '#3a3f58', mitad: '#8a8fa8' }],
  nina: [{ ropa: '#c98a4a', bajo: '#6a4a3a', cabeza: 'peinado', gorro: 'flores', tela: '#e8a0b0', falda: true }, { ropa: '#7a6fa8', bajo: '#4a4058', cabeza: 'peinado', falda: true }], nino: [{ ropa: '#5f7f9a', bajo: '#4a4038', cabeza: 'peinado', gorro: 'boina', tela: '#a32a34' }, { ropa: '#8a9a4a', bajo: '#5a4632', cabeza: 'peinado', mitad: '#d8b45a' }],
};

function cabeza(tipo: Cabeza, c: Color, tela: Color): G[] {
  const corto = (grueso = 0.013) => melena(c, frente(0.183, 0.092, 0.0), grueso), largo = () => melena(c, (a) => (a < 0.75 ? 0.182 : a < 1.3 ? 0.182 - ((a - 0.75) / 0.55) * 0.31 : -0.14 - (a - 1.3) * 0.04), 0.014);
  const aro = (y: number, r: number, g: number, tono: Color) => pieza(new THREE.TorusGeometry(r, g, 6, 34), tono, [0, y, -0.002], [0.98, 1.16, 1], [Math.PI / 2 - 0.08, 0, 0]);
  switch (tipo) {
    case 'suelto': return [corto()];
    case 'trenzas': return [corto(), ...[-1, 1].flatMap((k) => trenza(k * 0.084, 8, c))];
    // Corona de cinco puntas, con piedras.
    case 'corona': return [largo(), pieza(torno([[0.098, 0.205], [0.106, 0.205], [0.112, 0.245], [0.104, 0.245], [0.098, 0.205]], 30), ORO, [0, 0, -0.002], [0.98, 1, 1.15]), ...vuelta(7, (co, s, _a, i) => [pieza(new THREE.ConeGeometry(0.022, 0.066, 5), ORO, [co * 0.106, 0.272, s * 0.122]), pieza(bola(0.011, 7), i % 2 ? '#d8404a' : '#7fd0ff', [co * 0.113, 0.225, s * 0.13])]).flat()];
    case 'diadema': return [largo(), aro(0.198, 0.099, 0.006, PLATA), pieza(new THREE.OctahedronGeometry(0.016), '#7fb0ff', [0, 0.192, 0.118])];
    // Yelmo con visera levantada y un penacho.
    case 'yelmo': return [
      corto(0.003), pieza(torno([[0, 0.302], [0.03, 0.295], [0.07, 0.268], [0.098, 0.22], [0.104, 0.188], [0.095, 0.188]], 32), PLATA, [0, 0, -0.022], [0.97, 1, 1.02]), piel(paño(4, 30, (u, v) => { const a = 0.95 + v * (Math.PI * 2 - 1.9), r = 0.104 + u * 0.006; return [Math.sin(a) * r * 0.97, 0.19 - u * 0.13, Math.cos(a) * r * 1.02 - 0.022]; }), PLATA, 0.05), piel(paño(6, 18, (u, v) => { const a = (v - 0.5) * 2.7, r = 0.114 + Math.sin(u * Math.PI) * 0.012; return [Math.sin(a) * r, 0.2 + u * 0.062, Math.cos(a) * r * 1.12 - 0.004 - u * 0.02]; }), (_x, y) => (Math.abs(y - 0.23) < 0.006 ? '#3a3f46' : ACERO), 0.05),
      piel(paño(16, 5, (u, v) => { const a = -0.4 + u * 2.5; return [(v - 0.5) * 0.032, 0.17 + Math.cos(a) * (0.15 + 0.02 * Math.sin(u * 26) ** 2), -Math.sin(a) * 0.16 - 0.02]; }), ROJO, 0.2), piel(paño(16, 5, (u, v) => { const a = -0.4 + u * 2.5; return [(0.5 - v) * 0.032, 0.17 + Math.cos(a) * (0.15 + 0.02 * Math.sin(u * 26) ** 2), -Math.sin(a) * 0.16 - 0.02]; }), ROJO, 0.2),
    ];
    case 'cofia': return [corto(0.008), piel(pelo(frente(0.188, 0.12, -0.02), 0.024, 13), '#f3ecdc', 0.06), aro(0.19, 0.105, 0.008, '#ddd2ba')];
    // Bonete de ala caída con una pluma larga.
    case 'pluma': return [corto(), pieza(torno([[0, 0.266], [0.08, 0.262], [0.122, 0.236], [0.126, 0.215], [0.1, 0.19], [0.098, 0.176]], 30), tela, [0.008, 0, -0.008], [1.04, 1, 1.12], [-0.05, 0, -0.1]), aro(0.186, 0.101, 0.008, oscurecer(tela, 0.7)), piel(paño(12, 4, (u, v) => { const g = (v - 0.5) * 0.05 * Math.sin(Math.PI * Math.min(1, u + 0.12)); return [-0.1 - u * 0.05, 0.2 + Math.sin(u * 1.9) * 0.14 + g, 0.04 - u * 0.2]; }), '#f0ead8', 0.1), piel(paño(12, 4, (u, v) => { const g = (0.5 - v) * 0.05 * Math.sin(Math.PI * Math.min(1, u + 0.12)); return [-0.101 - u * 0.05, 0.2 + Math.sin(u * 1.9) * 0.14 + g, 0.04 - u * 0.2]; }), '#f0ead8', 0.1)];
    // Gorro de tres puntas que terminan en cascabel.
    case 'cascabeles': return [corto(), estampa(pelo(frente(0.2, 0.115, 0.0), 0.022, 7), (x) => (x > 0 ? ORO : tela), 0.08, 'corona-4'), ...([[-1, 0], [1, 0], [0, -1]] as const).flatMap(([a, b], i) => [pieza(tubo([[a * 0.05, 0.22, b * 0.05], [a * 0.13, 0.27, b * 0.13], [a * 0.19, 0.2, b * 0.2]] as Tres[], 0.04, 0.35, 9, 9), i % 2 ? tela : ORO, [0, 0, 0]), pieza(bola(0.018, 9), PLATA, [a * 0.195, 0.185, b * 0.205])])];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const sombra = oscurecer(t.ropa, 0.72), otra = t.mitad ?? t.ropa;
  const ropa: G[] = [prenda((x, y) => (y < 0.9 ? sombra : Math.abs(y - 1.32) < 0.012 ? ORO : x > 0 ? t.ropa : otra), 0.013, 0, 'corona-3'), rollo(0.142, 0.017, 0.98, 0, CUERO, 1.06, 0.8), pieza(new THREE.TorusGeometry(0.02, 0.007, 6, 14), ORO, [0, 0.98, 0.135])];
  if (t.armadura) ropa.push(...par(piel(en(new THREE.SphereGeometry(0.086, 16, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), [0.185, 1.3, 0], [1, 0.95, 1.05], [0, 0, -0.5]), PLATA, 0.05)), pieza(new THREE.ConeGeometry(0.045, 0.03, 4), ORO, [0, 1.16, pecho(0, 1.16, 0.02)], [1, 1, 1], [Math.PI / 2, Math.PI / 4, 0]),
    pieza(new THREE.BoxGeometry(0.03, 0.66, 0.012), '#dfe4ea', [0.19, 0.66, -0.02], [1, 1, 1], [0.16, 0, 0.06]), pieza(new THREE.BoxGeometry(0.035, 0.03, 0.15), ORO, [0.172, 1.0, 0.035]), pieza(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), CUERO, [0.168, 1.06, 0.045]));
  if (t.capa) { const tono = t.capa; ropa.push(estampa(paño(18, 28, (u, v) => { const a = (v - 0.5) * 2.9, r = 0.15 + u * 0.12; return [Math.sin(a) * r * 1.2, 1.38 - u * 1.02, -Math.cos(a) * r * 0.85 - 0.02 - Math.sin(v * 30) * 0.01 * u]; }), (_x, y) => (y < 0.41 ? ORO : tono), 0.08, 'corona-2'), piel(paño(18, 28, (u, v) => { const a = (0.5 - v) * 2.9, r = 0.147 + u * 0.12; return [Math.sin(a) * r * 1.2, 1.38 - u * 1.02, -Math.cos(a) * r * 0.85 - 0.018 - Math.sin((1 - v) * 30) * 0.01 * u]; }), oscurecer(tono, 0.6), 0.08), rollo(0.11, 0.018, 1.375, 0, ORO, 1.2, 0.95)); }
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(piel(paño(16, 12, (u, v) => { const y = 1.24 - u * 0.62, x = (v - 0.5) * (0.17 + u * 0.12); return [x, y, t.falda && y < 0.98 ? pecho(x, 0.98, 0.026) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, 0.026) : pecho(x, 0.84, 0.026) + (0.84 - y) * 0.2 + 0.03]; }), tono, 0.06))); }
  const piernas = pantalon(t.bajo, t.armadura ? PLATA : CUERO, t.armadura ? 0.46 : 0.22);
  if (t.armadura) piernas.forEach((g, i) => { piernas[i] = juntar(g, piel(en(esfera(0.052, 10), [i ? -0.09 : 0.09, 0.5, 0.03], [1, 1, 0.9]), ACERO, 0.05)); });
  // Faldón de la túnica, hasta medio muslo.
  if (!t.falda) piernas.unshift(estampa(paño(8, 44, (u, v) => { const a = v * Math.PI * 2, r = (0.156 + u * 0.05) * (1 + Math.cos(a * 9) * 0.03 * u); return [Math.cos(a) * r, 0.96 - u * 0.3, Math.sin(a) * r * 0.82]; }), (x, y) => (y < 0.69 ? ORO : x > 0 ? t.ropa : otra), 0.06, 'corona-1'));
  if (t.falda) piernas.unshift(estampa(en(paño(12, 72, (u, v) => { const a = v * Math.PI * 2, r = (0.152 + 0.13 * u) * (1 + Math.cos(a * 11) * 0.045 * u); return [Math.cos(a) * r, -u * 0.86, Math.sin(a) * r * 0.86]; }), [0, 0.96, 0]), (_x, y) => (y < 0.15 ? ORO : y < 0.2 ? sombra : t.ropa), 0.07, 'corona-0'));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? CUERO, 0.017, !!t.falda));
  return { tela: t.armadura ? 'metal' : t.capa ? 'terciopelo' : 'algodon', cabeza: [...(t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.tela ?? t.ropa) : [...cabeza(t.cabeza, p.pelo, t.tela ?? t.ropa), ...detalles(p, DESPEJADAS.includes(t.cabeza))]), ...(t.barba ? [barba(p.pelo, t.barba)] : [])], ropa, piernas, manga: t.armadura ? PLATA : t.mitad ?? t.ropa, puno: t.armadura ? ACERO : t.capa ? ORO : sombra };
}
export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n);
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: 'corona', ropa: t.ropa, piel: PIEL[n % PIEL.length]!, pelo: t.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: OJOS[(n >> 6) % OJOS.length]!, llama: '#ffd27a', voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
