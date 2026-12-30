import * as THREE from 'three';
import { barba, melena, trenza } from '../../habitantes/cabellera';
import type { Color } from '../../../motor/tipos';
import { cuelga } from '../../habitantes/talle';
import { en, paño, par, piel } from '../../../render/animales';
import { estampa } from '../../../render/estampa';
import { como } from '../../../render/materias';
import { bola, pieza, torno, tubo, type Tres } from '../../../render/piezas';
import { frente, oscurecer, pantalon, pecho, prenda, type Ropa } from '../../habitantes/persona';
import type { Personaje } from '../../habitantes/personajes';
import { accesorio, arreglo, delRopero, detalles, type Variante } from '../../habitantes/vestuario';
import { rollo } from '../escarcha/ropa';
import type { Cultura, Rol } from '../tipos';
import { rueda } from '../volcan/modelos';

type G = THREE.BufferGeometry;
type Cabeza = 'ala' | 'galera' | 'gorra' | 'antiparras' | 'rodete' | 'trenzas';
/** Con lo que deja la espalda despejada, puede asomar el pelo. */
const DESPEJADAS: readonly Cabeza[] = ['ala', 'gorra', 'antiparras'];
interface Traje extends Variante { ropa: Color; bajo: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; tela?: Color; chaleco?: Color; /** Gabán largo, abierto adelante. */ gaban?: Color; panuelo?: Color; falda?: true; delantal?: Color; estrella?: true; bandolera?: true; barba?: number; pelo?: Color }

const PIEL: Color[] = ['#d8a07a', '#b87a54', '#93603f', '#6f452e', '#e4b793', '#a56c48'], PELO: Color[] = ['#2a1c14', '#5a3a22', '#8a5a34', '#3c2a20', '#a89c8c'], OJOS: Color[] = ['#4a3018', '#6a5a2e', '#3f5a4a', '#2c1e14'];
const CUERO = como('cuero', '#6b4429'), BRONCE = como('metal', '#d0a052'), COBRE = como('metal', '#b8693f'), HIERRO = como('hierro', '#54575e'), CREMA = '#eadcc0';
/** Cómo se viste cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { ropa: CREMA, bajo: '#33304a', cabeza: 'galera', tela: '#2f2c46', gaban: '#3b3760', chaleco: '#8a3a34', falda: true, pelo: '#6a4028' }, mercader: { ropa: '#d8cba8', bajo: '#5a4430', cabeza: 'ala', tela: '#8a6238', chaleco: '#7a5a2e', barba: 0.05 }, tabernera: { ropa: '#a8433a', bajo: '#4a2c28', cabeza: 'rodete', delantal: CREMA, falda: true },
  comisario: { ropa: '#cdbb94', bajo: '#4a4038', cabeza: 'ala', tela: '#3a2c22', chaleco: '#3f342a', estrella: true, panuelo: '#a8322a', barba: 0.03 }, jinete: { ropa: '#8a7a5a', bajo: '#5a4632', cabeza: 'ala', tela: '#5f4630', gaban: '#6b5138', panuelo: '#b8452e', bandolera: true }, herrero: { ropa: '#9a8a70', bajo: '#3c3630', cabeza: 'antiparras', delantal: CUERO, barba: 0.1 },
  telegrafista: { ropa: CREMA, bajo: '#4a5a4a', cabeza: 'gorra', tela: '#3f5a4c', chaleco: '#4f6e5c', falda: true }, aguatera: { ropa: '#5f86a0', bajo: '#4a4a52', cabeza: 'ala', tela: '#b99a62', panuelo: '#e0d2ae' }, buscador: { ropa: '#b0763f', bajo: '#4a5468', cabeza: 'ala', tela: '#7a6a50', bandolera: true, barba: 0.15, pelo: '#c9c2b6' },
  nino: { ropa: '#c9a05a', bajo: '#5a4a3a', cabeza: 'gorra', tela: '#6a5a4a', panuelo: '#3f7a8a' }, nina: { ropa: '#d8743a', bajo: '#5a3a2a', cabeza: 'trenzas', falda: true, panuelo: CREMA }, vecino: { ropa: '#a89a78', bajo: '#4f4436', cabeza: 'ala', tela: '#94703f', chaleco: '#5f4a34', barba: 0.07 }, vecina: { ropa: '#7a5a8a', bajo: '#45344e', cabeza: 'ala', tela: '#5a3f6a', falda: true, panuelo: '#e0b85a' },
};
/** Otros trajes para los que no tienen un oficio a la vista: así dos vecinos rara vez van iguales. */
const OTROS: Record<string, readonly Traje[]> = {
  vecina: [{ ropa: '#c98a5a', bajo: '#6a4430', cabeza: 'peinado', falda: true, chaleco: '#5a3f34', extra: 'collar', tonoExtra: '#3f7a8a' }, { ropa: '#6a8a80', bajo: '#3f524c', cabeza: 'peinado', gorro: 'campana', tela: '#a8433a', falda: true, extra: 'bolso', tonoExtra: '#8a5f3e' }, { ropa: '#e0cfa8', bajo: '#8a4a3a', cabeza: 'ala', tela: '#d8b878', falda: true, delantal: '#b8694a' }],
  vecino: [{ ropa: '#7f93a0', bajo: '#4a4a52', cabeza: 'gorra', tela: '#5a5048', panuelo: '#a8433a' }, { ropa: CREMA, bajo: '#5a4430', cabeza: 'galera', tela: '#3a2f28', chaleco: '#6a7a4a', barba: 0.04 }, { ropa: '#a8603c', bajo: '#454c5a', cabeza: 'peinado', extra: 'herramientas' }, { ropa: '#94865e', bajo: '#4a3f34', cabeza: 'ala', tela: '#4a3a2e', gaban: '#7a6248' }],
  nino: [{ ropa: '#8fa8b0', bajo: '#5a4a3a', cabeza: 'ala', tela: '#b99a62' }, { ropa: '#b8553a', bajo: '#454c5a', cabeza: 'peinado' }], nina: [{ ropa: '#e0b85a', bajo: '#7a4a3a', cabeza: 'peinado', falda: true }, { ropa: '#7fa89a', bajo: '#4a5a50', cabeza: 'ala', tela: '#c9a86a', falda: true }],
};

function cabeza(tipo: Cabeza, c: Color, tela: Color): G[] {
  const corto = (grueso = 0.012) => melena(c, frente(0.183, 0.092, 0.0), grueso), cinta = oscurecer(tela, 0.55), aro = (y: number, r: number, g: number, tono: Color) => pieza(new THREE.TorusGeometry(r, g, 6, 34), tono, [0, y, -0.002], [0.98, 1.14, 1], [Math.PI / 2, 0, 0]);
  /** Ala que se levanta a los costados. Va dos veces, para que se vea de arriba y de abajo. */
  const ala = (ancho: number, levanta: number) => [1, -1].map((s) => piel(paño(7, 48, (u, v) => { const a = s * v * Math.PI * 2, r = 0.097 + u * ancho; return [Math.sin(a) * r * 0.98, 0.186 + s * -0.004 + Math.sin(a) ** 2 * levanta * u ** 1.5 - Math.cos(a) ** 2 * 0.018 * u, Math.cos(a) * r * 1.13]; }), tela, 0.07));
  // Dos vidrios redondos con marco de bronce, sobre la frente.
  const lentes = (y: number, z: number) => [aro(y, 0.104, 0.008, CUERO), ...par(pieza(new THREE.TorusGeometry(0.028, 0.008, 7, 18), BRONCE, [0.036, y, z], [1, 1, 1], [-0.2, 0.25, 0])), ...par(pieza(new THREE.CylinderGeometry(0.025, 0.025, 0.008, 16), '#7fc8c0', [0.036, y, z], [1, 1, 1], [Math.PI / 2 - 0.2, 0, -0.25]))];
  switch (tipo) {
    // Copa hundida arriba, de sombrero de campo.
    case 'ala': return [corto(), ...ala(0.125, 0.075), pieza(torno([[0, 0.29], [0.035, 0.296], [0.066, 0.312], [0.082, 0.3], [0.094, 0.23], [0.1, 0.184]], 30), tela, [0, 0, 0], [0.97, 1, 1.13]), aro(0.198, 0.098, 0.009, cinta)];
    case 'galera': return [corto(), melena(c, (a) => (a < 0.9 ? 0.18 : 0.18 - (a - 0.9) * 0.16), 0.016), ...ala(0.06, 0.02), pieza(torno([[0, 0.375], [0.098, 0.378], [0.104, 0.37], [0.094, 0.28], [0.1, 0.184]], 32), tela, [0, 0, 0], [0.97, 1, 1.13]), aro(0.2, 0.1, 0.012, BRONCE), ...lentes(0.232, 0.116), rueda(0.026, 8, COBRE, 0.01).translate(0.075, 0.255, 0.085)];
    case 'gorra': return [corto(0.006), pieza(torno([[0, 0.262], [0.09, 0.256], [0.12, 0.232], [0.1, 0.196], [0.098, 0.174]], 30), tela, [0, 0, -0.004], [1, 1, 1.12], [-0.05, 0, 0]), piel(paño(5, 16, (u, v) => { const a = (v - 0.5) * 2.1; return [Math.sin(a) * (0.1 + u * 0.006), 0.178 - u * 0.018, Math.cos(a) * (0.11 + u * 0.06)]; }), cinta, 0.05), piel(paño(5, 16, (u, v) => { const a = (0.5 - v) * 2.1; return [Math.sin(a) * (0.1 + u * 0.006), 0.174 - u * 0.018, Math.cos(a) * (0.11 + u * 0.06)]; }), cinta, 0.05)];
    case 'antiparras': return [corto(), ...lentes(0.19, 0.115)];
    case 'rodete': return [corto(), pieza(new THREE.SphereGeometry(0.05, 14, 10), c, [0, 0.262, -0.045], [1, 0.85, 1]), pieza(tubo([[-0.08, 0.29, -0.05], [0.08, 0.25, -0.04]] as Tres[], 0.005, 0.5, 4, 5), BRONCE, [0, 0, 0]), pieza(bola(0.016, 8), '#d8404a', [0.07, 0.2, 0.05])];
    case 'trenzas': return [corto(), ...[-1, 1].flatMap((k) => trenza(k * 0.084, 7, c))];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const sombra = oscurecer(t.ropa, 0.75), encima = t.chaleco;
  const ropa: G[] = [
    // Camisa a rayas finas, y el chaleco abierto en ve si hay.
    prenda((x, y, z) => (encima && !(z > 0 && Math.abs(x) < (y - 1.0) * 0.2) ? (Math.abs(y - 0.92) < 0.01 ? oscurecer(encima, 0.6) : encima) : Math.sin(x * 190) > 0.8 ? sombra : t.ropa), 0.014, 0, `vapor-3-${!!encima}`),
    rollo(0.143, 0.018, 0.96, 0, CUERO, 1.06, 0.8), pieza(new THREE.BoxGeometry(0.052, 0.042, 0.012), BRONCE, [0, 0.96, 0.138]),
  ];
  if (encima) ropa.push(...[1.03, 1.1].map((y) => pieza(bola(0.008, 7), BRONCE, [0.012, y, pecho(0.012, y, 0.017)])), pieza(tubo([[-0.02, 1.09, pecho(0.02, 1.09, 0.02)], [-0.06, 1.06, pecho(0.06, 1.06, 0.024)], [-0.1, 1.085, pecho(0.1, 1.085, 0.02)]] as Tres[], 0.004), BRONCE, [0, 0, 0]));
  if (t.panuelo) { const tono = t.panuelo; ropa.push(rollo(0.078, 0.02, 1.4, 0.004, tono, 1.12, 0.95), estampa(paño(8, 10, (u, v) => { const x = (v - 0.5) * 0.17 * (1 - u); return [x, 1.385 - u * 0.13, pecho(x, 1.31, 0.03) + 0.012]; }), (x, y) => (Math.sin(x * 160) * Math.sin(y * 160) > 0.7 ? CREMA : tono), 0.06, 'vapor-2')); }
  if (t.gaban) { const tono = t.gaban; for (const s of [1, -1]) ropa.push(estampa(paño(18, 34, (u, v) => { const a = s * (v - 0.5) * 5.0, r = (s > 0 ? 0.166 : 0.162) + u * 0.075; return [-Math.sin(a) * r * 1.08, 1.37 - u * 0.9, -Math.cos(a) * r * 0.84 - Math.cos(a * 7) * 0.007 * u]; }), (_x, y) => (y < 0.5 ? oscurecer(tono, 0.7) : y > 1.33 ? oscurecer(tono, 0.6) : tono), 0.08, `vapor-1-${s}`)); }
  if (t.estrella) { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.014 : 0.034; if (i) f.lineTo(Math.cos(a) * r, Math.sin(a) * r); else f.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ropa.push(pieza(new THREE.ExtrudeGeometry(f, { depth: 0.008, bevelEnabled: false }), BRONCE, [0.085, 1.24, pecho(0.085, 1.24, 0.016)])); }
  if (t.bandolera) ropa.push(...[1, -1].map((s) => pieza(tubo([[0.12, 1.37, s * 0.05], [0.04, 1.22, s * 0.165], [-0.07, 1.08, s * 0.165], [-0.155, 0.98, s * 0.05]] as Tres[], 0.016, 1, 16, 6), CUERO, [0, 0, 0])), ...[0, 1, 2, 3].map((i) => pieza(new THREE.CapsuleGeometry(0.008, 0.026, 2, 6), BRONCE, [0.06 - i * 0.036, 1.25 - i * 0.047, 0.178])));
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(piel(paño(18, 12, (u, v) => { const y = 1.24 - u * 0.62, x = (v - 0.5) * (0.17 + u * 0.13); return [x, y, t.falda && y < 0.98 ? pecho(x, 0.98, 0.03) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, 0.03) : pecho(x, 0.84, 0.03) + (0.84 - y) * 0.16]; }), tono, 0.07))); }
  const piernas = pantalon((y) => (y > 0.27 && y < 0.3 ? BRONCE : t.bajo), CUERO, 0.27);
  if (t.falda) piernas.unshift(estampa(en(paño(12, 72, (u, v) => { const a = v * Math.PI * 2, r = (0.152 + 0.12 * u) * (1 + Math.cos(a * 12) * 0.05 * u); return [Math.cos(a) * r, -u * 0.7, Math.sin(a) * r * 0.88]; }), [0, 0.95, 0]), (_x, y) => (y < 0.3 ? CREMA : y < 0.34 ? HIERRO : t.delantal ? t.ropa : t.bajo), 0.07, 'vapor-0'));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? CUERO, 0.017, !!t.falda));
  return { cabeza: [...(t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.tela ?? '#7a5a3a') : [...cabeza(t.cabeza, p.pelo, t.tela ?? '#7a5a3a'), ...detalles(p, DESPEJADAS.includes(t.cabeza))]), ...(t.barba ? [barba(p.pelo, t.barba)] : [])], ropa, piernas, manga: t.gaban ?? t.ropa, puno: t.gaban ? oscurecer(t.gaban, 0.7) : CUERO };
}
export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n);
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: 'vapor', ropa: t.ropa, piel: PIEL[n % PIEL.length]!, pelo: t.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: OJOS[(n >> 6) % OJOS.length]!, llama: '#ffb05a', voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
