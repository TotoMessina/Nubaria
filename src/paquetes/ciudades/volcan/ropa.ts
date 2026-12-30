import * as THREE from 'three';
import { barba, cresta, melena, moño, trenza } from '../../habitantes/cabellera';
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
import { rueda } from './modelos';

type G = THREE.BufferGeometry;
type Cabeza = 'careta' | 'panuelo' | 'casco' | 'rodete' | 'cresta' | 'gorra' | 'capucha' | 'trenzas';
/** Con lo que deja la espalda despejada, puede asomar el pelo. */
const DESPEJADAS: readonly Cabeza[] = ['gorra', 'careta'];
interface Traje extends Variante { ropa: Color; bajo: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; tela?: Color; delantal?: Color; /** Hombrera de cobre, de un solo lado. */ hombrera?: true; /** Capa de cuero que cae atrás. */ capa?: Color; falda?: true; herramientas?: true; barba?: number; pelo?: Color }

const PIEL: Color[] = ['#b87a56', '#8f5c3e', '#6f4630', '#d09a74', '#54362a', '#a86f50'], PELO: Color[] = ['#1a1412', '#4a2018', '#7a3a1e', '#2a2422', '#a04a22'], OJOS: Color[] = ['#4a2d1a', '#7a4a1e', '#2f2018', '#5a5a48'];
const COBRE = como('metal', '#b8693f'), BRONCE = como('metal', '#c2914a'), HIERRO = como('hierro', '#6a6d74'), OSCURO = '#34363b', CUERO = como('cuero', '#5a3a28'), FUEGO = '#d9762f';
/** Cómo se viste cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { ropa: '#8f2f22', bajo: '#2e2a2c', cabeza: 'rodete', hombrera: true, capa: '#3a2a26', delantal: CUERO, falda: true, pelo: '#b9b2ac' }, mercader: { ropa: '#c78a3a', bajo: '#4a3a30', cabeza: 'gorra', tela: '#5a3a28', herramientas: true, barba: 0.07 }, archivera: { ropa: '#5a6470', bajo: '#33383f', cabeza: 'rodete', capa: '#454d58', falda: true },
  tabernera: { ropa: '#a8502e', bajo: '#4a3028', cabeza: 'panuelo', tela: '#d9b04a', delantal: '#d8c8a8', falda: true }, velador: { ropa: '#3e3a40', bajo: '#28262a', cabeza: 'casco', capa: '#7a2a20', hombrera: true }, herrero: { ropa: '#6b5a4c', bajo: '#33302e', cabeza: 'cresta', delantal: '#4a3022', hombrera: true, barba: 0.12 },
  fundidora: { ropa: '#7c7a78', bajo: '#3a3838', cabeza: 'careta', delantal: '#6e4630', hombrera: true }, tornero: { ropa: '#4f6a72', bajo: '#33404a', cabeza: 'gorra', tela: '#39505a', delantal: CUERO, herramientas: true }, fuellera: { ropa: FUEGO, bajo: '#3a2e2a', cabeza: 'panuelo', tela: '#8f2f22', herramientas: true },
  nina: { ropa: '#d9a03a', bajo: '#5a3428', cabeza: 'trenzas', delantal: CUERO, falda: true }, nino: { ropa: '#a8502e', bajo: '#4a4038', cabeza: 'careta', delantal: '#6e4630' }, aprendiz: { ropa: '#9a8a70', bajo: '#4a4038', cabeza: 'panuelo', tela: '#5d6168', delantal: '#6a5240', herramientas: true },
  vecina: { ropa: '#b06a45', bajo: '#4a3830', cabeza: 'casco', herramientas: true }, vecino: { ropa: '#46423e', bajo: '#2c2a2a', cabeza: 'capucha', tela: '#38342f', herramientas: true, barba: 0.09 },
};
/** Otros trajes para los que no tienen un oficio a la vista: así dos vecinos rara vez van iguales. */
const OTROS: Record<string, readonly Traje[]> = {
  vecina: [{ ropa: '#7f5a6a', bajo: '#3f3038', cabeza: 'peinado', delantal: CUERO, falda: true }, { ropa: '#5f7a7a', bajo: '#36464a', cabeza: 'peinado', gorro: 'panuelo', tela: '#c78a3a', herramientas: true }, { ropa: '#c78a3a', bajo: '#5a3a28', cabeza: 'rodete', falda: true, extra: 'chal', tonoExtra: '#6a4a44' }],
  vecino: [{ ropa: '#7a4a34', bajo: '#33302e', cabeza: 'gorra', tela: '#3e3a40', herramientas: true, barba: 0.04 }, { ropa: '#6a7480', bajo: '#33383f', cabeza: 'peinado', delantal: '#6e4630' }, { ropa: '#a8623a', bajo: '#3f3833', cabeza: 'casco', extra: 'panuelo', tonoExtra: '#d9b04a' }],
  nina: [{ ropa: '#8f4a5a', bajo: '#4a3038', cabeza: 'peinado', falda: true }, { ropa: '#5f8a8a', bajo: '#3f4a4a', cabeza: 'panuelo', tela: '#d9b04a', delantal: CUERO, falda: true }], nino: [{ ropa: '#c78a3a', bajo: '#4a3a30', cabeza: 'gorra', tela: '#6a4a34' }, { ropa: '#5a6a72', bajo: '#33404a', cabeza: 'peinado', herramientas: true }],
};

function cabeza(tipo: Cabeza, c: Color, tela: Color): G[] {
  const corto = (grueso = 0.012) => melena(c, frente(0.183, 0.092, 0.02), grueso), aro = (y: number, r: number, g: number, tono: Color) => pieza(new THREE.TorusGeometry(r, g, 6, 34), tono, [0, y, -0.002], [0.98, 1.16, 1], [Math.PI / 2 - 0.08, 0, 0]);
  switch (tipo) {
    // Careta de soldar levantada sobre la frente, con su vidrio oscuro.
    case 'careta': return [corto(), aro(0.182, 0.098, 0.009, CUERO), piel(paño(12, 16, (u, v) => { const a = (v - 0.5) * 2.3, y = 0.19 + u * 0.17, r = 0.116 - Math.abs(u - 0.5) * 0.02; return [Math.sin(a) * r, y, Math.cos(a) * r * 1.05 + 0.015 + u * 0.035]; }), HIERRO, 0.1), pieza(new THREE.BoxGeometry(0.095, 0.045, 0.012), '#2c4a3a', [0, 0.282, 0.163], [1, 1, 1], [-0.2, 0, 0]), ...[-1, 1].map((k) => pieza(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 12), BRONCE, [k * 0.1, 0.19, 0.02], [1, 1, 1], [0, 0, Math.PI / 2]))];
    // Pañuelo atado atrás, con dos puntas.
    case 'panuelo': return [piel(pelo(frente(0.186, 0.12, 0.02), 0.02, 9), tela, 0.08), rollo(0.098, 0.011, 0.186, -0.002, oscurecer(tela, 0.82), 1, 1.13, 0.12), pieza(new THREE.SphereGeometry(0.02, 9, 7), tela, [0, 0.15, -0.125]), ...[-1, 1].map((k) => piel(paño(6, 3, (u, v) => [k * (0.01 + u * 0.05) + (v - 0.5) * 0.03, 0.15 - u * 0.12, -0.128 - Math.sin(u * 2.6) * 0.03]), tela, 0.1)), ...trenza(0.08, 3, c)];
    // Casco de hierro con una lamparita.
    case 'casco': return [corto(), piel(en(torno([[0, 0.285], [0.05, 0.278], [0.09, 0.245], [0.108, 0.19], [0.135, 0.176], [0.133, 0.168], [0.1, 0.172]], 30), [0, 0, -0.004], [1, 1, 1.12], [-0.05, 0, 0]), HIERRO, 0.1), piel(paño(3, 16, (u, v) => { const a = (v - 0.5) * 3, s = 0.012 * (u - 0.5); return [s, 0.19 + Math.cos(a) * 0.105, Math.sin(a) * 0.128 - 0.006]; }), COBRE, 0.05), pieza(new THREE.CylinderGeometry(0.026, 0.03, 0.03, 14), BRONCE, [0, 0.222, 0.122], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.SphereGeometry(0.022, 10, 7), '#ffdf9a', [0, 0.222, 0.138], [1, 1, 0.5])];
    // Rodete sujeto con un punzón.
    case 'rodete': return [corto(), moño(c, [0, 0.235, -0.085], 0.052, [1, 0.85, 1]), pieza(tubo([[-0.1, 0.262, -0.1], [0.1, 0.212, -0.07]] as Tres[], 0.006, 0.4, 5, 6), BRONCE, [0, 0, 0]), pieza(new THREE.SphereGeometry(0.012, 8, 6), FUEGO, [-0.102, 0.263, -0.1])];
    // Cresta corta, con los costados rapados.
    case 'cresta': return [piel(pelo(frente(0.176, 0.08, 0.02), 0.003, 5), oscurecer(c, 1.2), 0.1), cresta(c), ...[-1, 1].map((k) => pieza(new THREE.TorusGeometry(0.014, 0.004, 6, 12), BRONCE, [k * 0.086, 0.045, 0.005], [1, 1, 1], [0, Math.PI / 2, 0]))];
    case 'gorra': return [corto(0.006), pieza(torno([[0, 0.262], [0.085, 0.258], [0.116, 0.235], [0.1, 0.196], [0.098, 0.174]], 30), tela, [0, 0, -0.006], [1, 1, 1.12], [-0.06, 0, 0]), piel(paño(5, 14, (u, v) => { const a = (v - 0.5) * 2; return [Math.sin(a) * (0.098 + u * 0.01), 0.18 - u * 0.022, Math.cos(a) * (0.11 + u * 0.06)]; }), oscurecer(tela, 0.7), 0.05), rueda(0.022, 8, BRONCE, 0.008).translate(0, 0.214, 0.118)];
    case 'capucha': return [corto(), piel(pelo((a) => (a < 0.85 ? 0.205 : a < 1.35 ? 0.205 - ((a - 0.85) / 0.5) * 0.36 : -0.155), 0.03, 6), tela, 0.12), rollo(0.105, 0.02, -0.07, 0, oscurecer(tela, 0.85), 1.05, 1.05)];
    case 'trenzas': return [melena(c, frente(0.187, 0.11, 0.03), 0.013), ...[-1, 1].flatMap((k) => [...trenza(k * 0.084, 7, c), rueda(0.018, 7, BRONCE, 0.008).translate(k * 0.086, -0.15, 0.13)])];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const sombra = oscurecer(t.ropa, 0.74), correa = (l: Tres[], g = 0.013) => pieza(tubo(l, g, 1, 16, 6), CUERO, [0, 0, 0]);
  const ropa: G[] = [
    // Camisa gruesa con costuras, y un cinturón ancho con hebilla.
    prenda((x, y, z) => (y > 1.35 ? sombra : z > 0.03 && Math.abs(x) < 0.008 ? OSCURO : Math.abs(Math.abs(x) - 0.13) < 0.006 ? sombra : y < 0.9 ? sombra : t.ropa), 0.013, 0, 'volcan-3'),
    rollo(0.143, 0.021, 0.97, 0, CUERO, 1.06, 0.8), pieza(new THREE.BoxGeometry(0.06, 0.05, 0.014), BRONCE, [0, 0.97, 0.14]), pieza(new THREE.BoxGeometry(0.036, 0.026, 0.018), OSCURO, [0, 0.97, 0.141]),
  ];
  if (t.hombrera) ropa.push(...[0, 1, 2].map((i) => piel(en(new THREE.SphereGeometry(0.105 - i * 0.012, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), [0.19 + i * 0.022, 1.318 - i * 0.034, 0], [1, 0.95, 1], [0, 0, -0.55 - i * 0.14]), i % 2 ? oscurecer(COBRE, 0.8) : COBRE, 0.1)), correa([[0.13, 1.37, 0.05], [0, 1.24, 0.128], [-0.13, 1.08, 0.095]]), correa([[0.13, 1.37, -0.04], [0, 1.24, -0.125], [-0.13, 1.08, -0.08]]));
  if (t.capa) { const tono = t.capa; ropa.push(estampa(paño(18, 26, (u, v) => { const a = (v - 0.5) * 2.7, r = 0.15 + u * 0.09; return [Math.sin(a) * r * 1.2, 1.37 - u * 0.72, -Math.cos(a) * r * 0.78 - 0.02 - Math.sin(v * 26) * 0.008 * u]; }), (_x, y) => (y < 0.69 ? COBRE : tono), 0.09, 'volcan-2'), rollo(0.088, 0.02, 1.385, -0.012, oscurecer(tono, 0.85), 1.25, 1)); }
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(estampa(paño(18, 12, (u, v) => { const y = 1.24 - u * 0.62, x = (v - 0.5) * (0.17 + u * 0.13); return [x, y, t.falda && y < 0.98 ? pecho(x, 0.98, 0.03) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, 0.03) : pecho(x, 0.84, 0.03) + (0.84 - y) * 0.14]; }), (x, y) => (Math.sin(x * 60) * Math.sin(y * 34) > 0.86 ? OSCURO : Math.abs(x) > 0.13 || y < 0.645 ? oscurecer(tono, 0.76) : tono), 0.1, `volcan-1-${!!t.falda}`)), ...[-1, 1].map((k) => correa([[k * 0.075, 1.23, pecho(0.075, 1.23, 0.026)], [k * 0.09, 1.38, 0.05], [k * 0.07, 1.37, -0.06]], 0.009))); }
  // Tenaza y martillito al cinturón.
  if (t.herramientas) ropa.push(pieza(tubo([[0.168, 1.0, 0.02], [0.182, 0.76, 0.03]] as Tres[], 0.011, 1, 5, 6), '#8a6a4c', [0, 0, 0]), pieza(new THREE.BoxGeometry(0.036, 0.04, 0.09), HIERRO, [0.166, 1.01, 0.02]), ...[-1, 1].map((k) => pieza(tubo([[-0.168, 0.98, 0.02], [-0.178, 0.86, 0.02 + k * 0.022], [-0.182, 0.76, 0.02 + k * 0.012]] as Tres[], 0.007, 1, 7, 5), OSCURO, [0, 0, 0])));
  // Botas con puntera de hierro.
  const punteras = par(piel(en(esfera(0.047, 11), [0.093, 0.048, 0.118], [0.95, 0.85, 1.05]), HIERRO, 0.08)), piernas = pantalon(t.bajo, CUERO, 0.2).map((g, i) => juntar(g, punteras[i]!));
  if (t.falda) piernas.unshift(estampa(en(paño(14, 72, (u, v) => { const a = v * Math.PI * 2, r = (0.15 + 0.1 * u) * (1 + Math.cos(a * 10) * 0.04 * u); return [Math.cos(a) * r, -u * 0.55, Math.sin(a) * r * 0.88]; }), [0, 0.95, 0]), (_x, y) => (y < 0.44 ? COBRE : y < 0.49 ? OSCURO : sombra), 0.07, 'volcan-0'));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? CUERO, 0.017, !!t.falda));
  return { tela: 'lino', cabeza: [...(t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.tela ?? t.ropa) : [...cabeza(t.cabeza, p.pelo, t.tela ?? t.ropa), ...detalles(p, DESPEJADAS.includes(t.cabeza))]), ...(t.barba ? [barba(p.pelo, t.barba)] : [])], ropa, piernas, manga: t.ropa, puno: CUERO };
}
export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n);
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: 'volcan', ropa: t.ropa, piel: PIEL[n % PIEL.length]!, pelo: t.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: OJOS[(n >> 6) % OJOS.length]!, llama: '#ff9a4a', voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
