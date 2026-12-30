import * as THREE from 'three';
import { barba, melena, moño, trenza } from '../../habitantes/cabellera';
import type { Color } from '../../../motor/tipos';
import { cuelga } from '../../habitantes/talle';
import { en, paño, par, piel } from '../../../render/animales';
import { estampa } from '../../../render/estampa';
import { como } from '../../../render/materias';
import { lamina, pieza, torno, tubo, vuelta } from '../../../render/piezas';
import { frente, oscurecer, pantalon, pecho, pelo, prenda, type Ropa } from '../../habitantes/persona';
import type { Personaje } from '../../habitantes/personajes';
import { accesorio, arreglo, delRopero, detalles, type Variante } from '../../habitantes/vestuario';
import { juntar } from '../escarcha/ropa';
import type { Cultura, Rol } from '../tipos';

type G = THREE.BufferGeometry;
type Cabeza = 'flores' | 'punta' | 'paja' | 'pluma' | 'ramas' | 'rodete' | 'vincha';
/** Con lo que deja la espalda despejada, puede asomar el pelo. */
const DESPEJADAS: readonly Cabeza[] = ['flores', 'paja', 'pluma', 'ramas'];
interface Traje extends Variante { ropa: Color; bajo: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; /** Capa hecha de hojas cosidas. */ hojas?: Color; delantal?: Color; arco?: true; falda?: true; barba?: number; pelo?: Color }

const PIEL: Color[] = ['#8a5a3a', '#c08a64', '#6b452e', '#dcaa88', '#a5714a', '#4f3323'], PELO: Color[] = ['#3a251a', '#6b3f22', '#1f1712', '#8f5a2c', '#a8602e', '#54402c'], OJOS: Color[] = ['#5a7a4a', '#3a2314', '#7a5a2a', '#4f6f5a'];
const CUERO = como('cuero', '#7a5535'), ORO = como('metal', '#d1a24c'), HOJA = '#5f8a45', CREMA = '#eadfc2', PASTO = '#d9bd74';
/** Cómo se viste cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { ropa: '#c4b47e', bajo: '#6f7f45', cabeza: 'flores', hojas: '#5b7f3d', falda: true, pelo: '#cfc8b8' }, mercader: { ropa: '#b5763a', bajo: '#5d5138', cabeza: 'paja' }, lector: { ropa: '#7c6a94', bajo: '#4f4660', cabeza: 'ramas', hojas: '#8a6a3a', barba: 0.15, pelo: '#d8d2c6' },
  tabernera: { ropa: '#c9824a', bajo: '#7a5a34', cabeza: 'rodete', delantal: CREMA, falda: true }, boticaria: { ropa: '#6f9a86', bajo: '#3f6254', cabeza: 'punta', delantal: '#d9cfa4', falda: true }, tallador: { ropa: '#8f9a5c', bajo: '#5d5138', cabeza: 'vincha', delantal: CUERO, barba: 0.04 },
  guardia: { ropa: '#4f6f42', bajo: '#4a4230', cabeza: 'punta', hojas: '#3f5f34', arco: true }, tejedora: { ropa: '#d2a64f', bajo: '#8a5f34', cabeza: 'flores', falda: true }, jardinero: { ropa: '#a3b072', bajo: '#6b5a3c', cabeza: 'paja', delantal: '#8a6a45' },
  apicultora: { ropa: '#e3b04a', bajo: '#6a5030', cabeza: 'paja', falda: true }, vigia: { ropa: '#7fa0a0', bajo: '#4a5a52', cabeza: 'pluma', hojas: '#6f8f45' }, puentera: { ropa: '#b0603c', bajo: '#54503a', cabeza: 'vincha', arco: true },
  nina: { ropa: '#e0925a', bajo: '#8c9a5a', cabeza: 'flores', falda: true }, nino: { ropa: '#7fa24a', bajo: '#6b5a3c', cabeza: 'pluma' }, vecino: { ropa: '#9a7f4a', bajo: '#4f5a3a', cabeza: 'vincha', barba: 0.08 }, vecina: { ropa: '#a86a7a', bajo: '#6a4a52', cabeza: 'rodete', falda: true },
};
/** Otros trajes para los que no tienen un oficio a la vista: así dos vecinos rara vez van iguales. */
const OTROS: Record<string, readonly Traje[]> = {
  vecina: [{ ropa: '#6f8a7a', bajo: '#4a5a44', cabeza: 'paja', falda: true, extra: 'chal', tonoExtra: '#c9824a' }, { ropa: '#c08a4a', bajo: '#6a5030', cabeza: 'peinado', gorro: 'panuelo', falda: true, delantal: CREMA }, { ropa: '#7a6a9a', bajo: '#4f4660', cabeza: 'peinado', falda: true, extra: 'collar', tonoExtra: '#c8543a' }],
  vecino: [{ ropa: '#6a7f8a', bajo: '#4a4230', cabeza: 'paja', extra: 'herramientas' }, { ropa: '#a8603c', bajo: '#54503a', cabeza: 'peinado', extra: 'panuelo', tonoExtra: '#5f8a45', barba: 0.04 }, { ropa: '#5f7a4a', bajo: '#4a3f30', cabeza: 'punta', hojas: '#8a6a3a' }],
  nina: [{ ropa: '#c96a7a', bajo: '#6a5a3c', cabeza: 'peinado', falda: true }, { ropa: '#5f9a8a', bajo: '#8c9a5a', cabeza: 'punta', falda: true }], nino: [{ ropa: '#c08a3a', bajo: '#5d5138', cabeza: 'peinado', extra: 'panuelo', tonoExtra: '#c8543a' }, { ropa: '#6a8aa0', bajo: '#5a4a34', cabeza: 'punta' }],
};
const hoja = (pos: [number, number, number], giro: [number, number, number], tono: Color, largo: number) => pieza(lamina(largo, largo * 0.45, 0.2, 0.3), tono, pos, [1, 1, 1], giro);

function cabeza(tipo: Cabeza, c: Color, tela: Color): G[] {
  const corto = () => melena(c, frente(0.185, 0.09, 0.02), 0.014), largo = () => melena(c, (a) => (a < 0.75 ? 0.184 : a < 1.25 ? 0.184 - ((a - 0.75) / 0.5) * 0.33 : -0.15 - (a - 1.25) * 0.05), 0.017);
  const aro = (y: number, r = 0.09, g = 0.008, tono: Color = CUERO) => pieza(new THREE.TorusGeometry(r, g, 6, 34), tono, [0, y, -0.002], [0.98, 1.16, 1], [Math.PI / 2 - 0.1, 0, 0]);
  switch (tipo) {
    // Pelo suelto y una corona de flores y hojas.
    case 'flores': return [largo(), aro(0.186, 0.092, 0.007, HOJA), ...vuelta(11, (co, s, a, i) => { const p: [number, number, number] = [co * 0.092, 0.187 + s * 0.011, s * 0.107]; return i % 2 ? hoja(p, [0.3, -a, 0.5], '#7da350', 0.055) : en(piel(new THREE.SphereGeometry(0.017, 9, 7), i % 4 ? '#f2d9e4' : '#ffce5a'), p); })];
    // Capucha con la punta caída hacia atrás.
    case 'punta': return [corto(), piel(pelo((a) => (a < 0.9 ? 0.205 : a < 1.2 ? 0.205 - ((a - 0.9) / 0.3) * 0.26 : -0.06), 0.022, 5), tela, 0.1), piel(tubo([[0, 0.23, -0.02], [0, 0.285, -0.075], [0, 0.26, -0.16], [0, 0.17, -0.21]], 0.068, 0.12, 14, 12), tela, 0.1), pieza(new THREE.SphereGeometry(0.016, 9, 7), ORO, [0, 0.165, -0.215])];
    // Sombrero ancho de paja.
    case 'paja': return [corto(), pieza(torno([[0, 0.3], [0.05, 0.297], [0.082, 0.27], [0.1, 0.205], [0.15, 0.192], [0.225, 0.172], [0.228, 0.162], [0.15, 0.18], [0.098, 0.19]], 34), PASTO, [0, 0, -0.004], [1, 1, 1.08], [-0.06, 0, 0]), ...[0.13, 0.17, 0.205].map((r) => pieza(new THREE.TorusGeometry(r, 0.0035, 5, 34), '#b8964f', [0, 0.2 - (r - 0.1) * 0.22, 0], [1, 1.08, 1], [Math.PI / 2 - 0.06, 0, 0])), aro(0.212, 0.1, 0.01, tela), hoja([0.09, 0.225, 0.05], [0.4, 0.8, 0.9], HOJA, 0.1)];
    // Gorra de tela con una pluma larga.
    case 'pluma': return [corto(), piel(pelo(() => 0.176, 0.02, 7), tela, 0.1), aro(0.18, 0.099, 0.011, oscurecer(tela, 0.7)), hoja([0.1, 0.19, 0.01], [0, -2.1, 1.0], '#c8543a', 0.24), hoja([0.1, 0.19, -0.01], [0, -2.3, 0.8], CREMA, 0.17)];
    // Corona de ramas que se abren como astas.
    case 'ramas': return [largo(), aro(0.188, 0.093, 0.01), ...[-1, 1].flatMap((k) => [pieza(tubo([[k * 0.078, 0.2, 0.03], [k * 0.13, 0.27, 0], [k * 0.15, 0.36, -0.03]], 0.011, 0.4), CUERO, [0, 0, 0]), pieza(tubo([[k * 0.125, 0.265, 0], [k * 0.18, 0.3, 0.02]], 0.008, 0.4), CUERO, [0, 0, 0]), hoja([k * 0.15, 0.35, -0.03], [0.3, k, 0.8], HOJA, 0.07), hoja([k * 0.18, 0.3, 0.02], [0.3, k * 2, 0.6], '#c98b4a', 0.06)])];
    case 'rodete': return [melena(c, frente(0.186, 0.1, 0.03), 0.013), moño(c, [0, 0.262, -0.055], 0.05, [1, 0.85, 1]), pieza(tubo([[-0.085, 0.275, -0.05], [0.085, 0.25, -0.06]], 0.006), CUERO, [0, 0, 0]), hoja([0.08, 0.252, -0.06], [0.2, 0, 0.5], HOJA, 0.07)];
    case 'vincha': return [corto(), ...[-1, 1].flatMap((k) => trenza(k * 0.082, 6, c)), aro(0.172, 0.095, 0.012, tela), hoja([-0.06, 0.2, -0.1], [0.4, 2, 1.2], '#c8543a', 0.13)];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const sombra = oscurecer(t.ropa, 0.72), rama = (x: number, y: number) => Math.abs(y - 1.24 - Math.sin(x * 38) * 0.012) < 0.007;
  const ropa: G[] = [
    // Túnica de lino con una guarda de ramita bordada.
    prenda((x, y, z) => (z > 0 && Math.abs(x) < 0.02 + Math.max(0, y - 1.22) * 0.35 && y > 1.2 ? CREMA : rama(x, y) ? HOJA : y < 0.9 ? sombra : t.ropa), 0.01, 0, 'bosque-2'),
    pieza(tubo([[-0.13, 1.0, 0.06], [0, 0.98, 0.128], [0.13, 1.0, 0.06], [0.13, 1.0, -0.05], [0, 1.0, -0.11], [-0.13, 1.0, -0.05], [-0.13, 1.0, 0.06]], 0.013, 1, 30, 7), CUERO, [0, 0, 0], [1.13, 1, 1]), pieza(tubo([[0.03, 0.98, 0.13], [0.045, 0.88, 0.14], [0.04, 0.8, 0.135]], 0.007, 0.8), CUERO, [0, 0, 0]),
    // Morral con una bellota.
    pieza(tubo([[0.1, 1.38, 0.02], [0, 1.2, pecho(0, 1.2, 0.014)], [-0.15, 0.95, 0.05]], 0.009), CUERO, [0, 0, 0]), pieza(new THREE.SphereGeometry(0.062, 12, 9), '#8f6a42', [-0.185, 0.89, 0.04], [0.6, 1, 1]), pieza(new THREE.SphereGeometry(0.014, 9, 7), ORO, [0, 1.335, pecho(0, 1.33, 0.012)], [1, 1.3, 1]),
  ];
  if (t.hojas) {
    // Capa de hojas cosidas en hileras, más largas abajo.
    const tono = t.hojas, clara = `#${new THREE.Color(tono).multiplyScalar(1.45).getHexString()}` as Color;
    ropa.push(piel(paño(22, 60, (u, v) => { const a = Math.PI / 2 + v * Math.PI, f = Math.floor(u * 7), w = u * 7 - f, dentada = Math.abs(Math.sin((v * 9 + (f % 2) * 0.5) * Math.PI)), r = 0.15 + u * 0.075 + w * 0.022 * dentada; return [Math.sin(a) * r * 1.24, 1.385 - u * 0.78 - (f === 6 ? w * 0.06 * dentada : 0), Math.cos(a) * r * 0.97 - 0.014 - u * 0.03]; }), (x, y) => { const f = Math.floor((1.385 - y) / 0.1114); return (f + Math.floor((Math.atan2(x, -1) + 4) * 6)) % 3 ? tono : clara; }, 0.18), ...[-1, 1].map((k) => hoja([k * 0.06, 1.37, 0.085], [0.9, k * 0.8, 0], clara, 0.1)));
  }
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(estampa(paño(16, 12, (u, v) => { const y = 1.2 - u * 0.52, x = (v - 0.5) * (0.17 + u * 0.1); return [x, y, t.falda && y < 0.98 ? pecho(x, 0.98, 0.024) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, 0.024) : pecho(x, 0.84, 0.024) + (0.84 - y) * 0.16]; }), (x, y) => (y < 0.72 || Math.abs(x) > 0.115 ? oscurecer(tono, 0.78) : tono), 0.07, `bosque-1-${!!t.falda}`))); }
  if (t.arco) ropa.push(pieza(tubo([[-0.2, 1.62, -0.17], [-0.1, 1.42, -0.23], [0.06, 1.12, -0.24], [0.15, 0.82, -0.2], [0.14, 0.7, -0.17]], 0.013, 0.7), '#a5713a', [0, 0, 0]), pieza(tubo([[-0.2, 1.62, -0.17], [0.14, 0.7, -0.17]], 0.003), CREMA, [0, 0, 0]), pieza(new THREE.CylinderGeometry(0.04, 0.032, 0.42, 12), CUERO, [0.07, 1.2, -0.16], [1, 1, 1], [0, 0, -0.35]), ...[-0.015, 0.01, 0.025].map((x, i) => hoja([0.15 + x, 1.42 + i * 0.02, -0.16], [0, i, 1.3], i % 2 ? '#c8543a' : CREMA, 0.08)));
  const patas = pantalon(t.bajo, CUERO, 0.2), vendas = par(piel(paño(4, 26, (u, v) => { const a = v * Math.PI * 2; return [0.093 + Math.cos(a) * (0.05 + Math.sin(u * 19) * 0.004), 0.3 - u * 0.12, Math.sin(a) * 0.054 - 0.004]; }), '#c9b283', 0.12));
  const piernas = patas.map((g, i) => juntar(g, vendas[i]!));
  // Falda de dos capas, con el borde en puntas.
  if (t.falda) piernas.unshift(estampa(en(paño(12, 80, (u, v) => { const a = v * Math.PI * 2, r = (0.158 + 0.095 * u ** 0.8) * (1 + Math.cos(a * 11) * 0.05 * u); return [Math.cos(a) * r, -u * (0.54 + Math.abs(Math.sin(a * 5)) * 0.05), Math.sin(a) * r * 0.8]; }), [0, 0.95, 0]), (_x, y) => (y > 0.72 ? sombra : y > 0.695 ? CREMA : t.bajo), 0.08, 'bosque-0'));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? CUERO, 0.017, !!t.falda));
  return { tela: 'lino', cabeza: [...(t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.hojas ?? t.ropa) : [...cabeza(t.cabeza, p.pelo, t.hojas ?? (t.cabeza === 'vincha' ? '#c8543a' : t.ropa)), ...detalles(p, DESPEJADAS.includes(t.cabeza))]), ...(t.barba ? [barba(p.pelo, t.barba)] : [])], ropa, piernas, manga: t.ropa, puno: CREMA };
}

export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n);
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: 'bosque', ropa: t.ropa, piel: PIEL[n % PIEL.length]!, pelo: t.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: OJOS[(n >> 6) % OJOS.length]!, llama: '#ffc46a', voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
