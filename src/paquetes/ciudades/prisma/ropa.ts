import * as THREE from 'three';
import { barba, melena, trenza } from '../../habitantes/cabellera';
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
type Cabeza = 'turbante' | 'velo' | 'diadema' | 'paja' | 'antiparras' | 'casquete' | 'gorra';
/** Con lo que deja la espalda despejada, puede asomar el pelo. */
const DESPEJADAS: readonly Cabeza[] = ['diadema', 'antiparras', 'paja'];
interface Traje extends Variante { ropa: Color; bajo: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; tela?: Color; /** Capa corta de un hombro al otro. */ capa?: Color; delantal?: Color; /** Túnica hasta los tobillos. */ tunica?: true; banda?: Color; bolso?: Color; barba?: number; pelo?: Color }

const PIEL: Color[] = ['#bd8560', '#a06c48', '#8a5a3c', '#d3a07a', '#6b4530', '#c4906a'], PELO: Color[] = ['#17120f', '#2b1d16', '#3a2a22', '#52382a', '#1d1a22'], OJOS: Color[] = ['#4a2d1a', '#2f2018', '#5a6a48', '#6a4a28'];
const LATON = como('metal', '#d9ae58'), CREMA = '#f2e6d0', CUERO = como('cuero', '#7a5138'), NOCHE = '#2c3963';
/** Cómo se viste cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { ropa: NOCHE, bajo: '#26304f', cabeza: 'diadema', capa: '#e9d9b6', tunica: true, banda: '#c4654f', pelo: '#cfc7c2' }, mercader: { ropa: '#c4654f', bajo: '#5a3d33', cabeza: 'turbante', tela: '#e2b858', banda: '#3f8f8a', barba: 0.06 }, calculista: { ropa: '#e6dcc6', bajo: '#8a7a64', cabeza: 'casquete', tela: NOCHE, tunica: true, banda: NOCHE, barba: 0.13, pelo: '#b8b0a8' },
  tabernera: { ropa: '#3f8f8a', bajo: '#2f5f60', cabeza: 'velo', tela: '#e5a08a', delantal: CREMA, tunica: true, banda: LATON }, velador: { ropa: '#3a4c7c', bajo: '#2a3454', cabeza: 'turbante', tela: '#26304f', capa: '#26304f', banda: LATON }, vidriero: { ropa: '#b98a5c', bajo: '#5a4234', cabeza: 'antiparras', delantal: CUERO, banda: '#8f5140', barba: 0.05 },
  pulidora: { ropa: '#d8a7b4', bajo: '#7a5a66', cabeza: 'antiparras', delantal: '#e6dcc6', banda: '#8a5a78' }, cartero: { ropa: '#4f7f9a', bajo: '#38506a', cabeza: 'gorra', tela: '#33607e', bolso: '#8a5f3e', banda: LATON }, maestro: { ropa: '#7f6a9a', bajo: '#4a4058', cabeza: 'casquete', tela: '#c4654f', tunica: true, banda: '#e2b858', barba: 0.08 },
  jardinera: { ropa: '#8fa06a', bajo: '#5a5a40', cabeza: 'paja', delantal: '#cfb98a', banda: '#c4654f' }, nina: { ropa: '#e2b858', bajo: '#c4654f', cabeza: 'velo', tela: '#58a8a0', tunica: true, banda: '#c4654f' }, nino: { ropa: '#58a8a0', bajo: '#8a6a4a', cabeza: 'casquete', tela: '#e2b858', banda: '#c4654f' }, cartografa: { ropa: '#a85a6a', bajo: '#5f3a48', cabeza: 'diadema', bolso: '#b98f5f', banda: '#e6dcc6' },
  vecino: { ropa: '#cdb48c', bajo: '#6a5644', cabeza: 'paja', banda: '#3f7fa6', barba: 0.05 }, vecina: { ropa: '#3f7fa6', bajo: '#2f5070', cabeza: 'turbante', tela: '#f2e6d0', tunica: true, banda: '#e2b858' },
};
/** Otros trajes para los que no tienen un oficio a la vista: así dos vecinos rara vez van iguales. */
const OTROS: Record<string, readonly Traje[]> = {
  vecina: [{ ropa: '#c97a5a', bajo: '#5f3f34', cabeza: 'velo', tela: '#f0dcb0', tunica: true, banda: '#3f8f8a', extra: 'collar', tonoExtra: '#58a8a0' }, { ropa: '#7a9a8a', bajo: '#4a5f54', cabeza: 'peinado', tunica: true, banda: '#c4654f' }, { ropa: '#e0c48c', bajo: '#7a5a44', cabeza: 'diadema', tunica: true, banda: '#8a5a78', capa: '#a85a6a' }],
  vecino: [{ ropa: '#5f8f9a', bajo: '#3f5560', cabeza: 'turbante', tela: '#c4654f', banda: '#e2b858', bolso: '#8a5f3e' }, { ropa: '#a8705a', bajo: '#5a4238', cabeza: 'casquete', tela: '#3f7fa6', tunica: true, banda: CREMA, barba: 0.1 }, { ropa: '#8a94b0', bajo: '#454c66', cabeza: 'peinado', banda: '#c4654f', extra: 'herramientas' }],
  nina: [{ ropa: '#c96a7a', bajo: '#6a3f4a', cabeza: 'peinado', tunica: true, banda: '#e2b858' }, { ropa: '#6f9ac0', bajo: '#c4654f', cabeza: 'peinado', gorro: 'vincha', tela: '#e2b858', tunica: true, banda: CREMA }], nino: [{ ropa: '#d08a4a', bajo: '#5a4a3a', cabeza: 'turbante', tela: '#f2e6d0', banda: '#3f8f8a' }, { ropa: '#7a8a5a', bajo: '#5a4a3a', cabeza: 'peinado', banda: '#c4654f' }],
};

/** Una estrellita bordada, un poco salida de la tela. */
const bordada = (x: number, y: number, z: number, r: number, tono: Color): G[] => [0, Math.PI / 4].map((a) => pieza(new THREE.BoxGeometry(r, r, r * 0.35), tono, [x, y, z], [1, 1, 1], [0, 0, a]));

function cabeza(tipo: Cabeza, c: Color, tela: Color): G[] {
  const corto = (grueso = 0.014) => melena(c, frente(0.185, 0.09, 0.02), grueso), largo = () => melena(c, (a) => (a < 0.75 ? 0.184 : a < 1.25 ? 0.184 - ((a - 0.75) / 0.5) * 0.33 : -0.15 - (a - 1.25) * 0.05), 0.017);
  const aro = (y: number, r: number, g: number, tono: Color) => pieza(new THREE.TorusGeometry(r, g, 6, 34), tono, [0, y, -0.002], [0.98, 1.16, 1], [Math.PI / 2 - 0.08, 0, 0]);
  switch (tipo) {
    // Vueltas de tela cruzadas, con un broche y una punta que cae atrás.
    case 'turbante': return [corto(), piel(pelo(() => 0.18, 0.018, 7), oscurecer(tela, 0.85), 0.08), rollo(0.1, 0.026, 0.186, 0, tela, 1, 1.14, 0.18), rollo(0.098, 0.025, 0.206, -0.002, oscurecer(tela, 0.9), 1, 1.12, -0.2), rollo(0.082, 0.024, 0.232, -0.004, tela, 1, 1.1, 0.1), piel(paño(8, 5, (u, v) => [(v - 0.5) * (0.05 + u * 0.03) + 0.02, 0.17 - u * 0.24, -0.118 - Math.sin(u * 3) * 0.02]), tela, 0.1), ...bordada(0, 0.205, 0.128, 0.026, LATON)];
    // Un velo liviano que cae por los hombros, sujeto con una cadenita.
    case 'velo': return [corto(), piel(pelo((a) => (a < 0.85 ? 0.196 : a < 1.3 ? 0.196 - ((a - 0.85) / 0.45) * 0.34 : -0.15 - (a - 1.3) * 0.08), 0.026, 9), tela, 0.08), aro(0.196, 0.102, 0.005, LATON), pieza(new THREE.SphereGeometry(0.011, 9, 7), LATON, [0, 0.19, 0.122])];
    case 'diadema': return [largo(), aro(0.182, 0.095, 0.007, LATON), ...bordada(0, 0.205, 0.112, 0.034, LATON), ...[-1, 1].flatMap((k) => [...bordada(k * 0.05, 0.2, 0.097, 0.02, LATON), pieza(tubo([[k * 0.078, 0.06, 0.01], [k * 0.082, 0.02, 0.012]], 0.004, 1, 3, 5), LATON, [0, 0, 0])])];
    case 'paja': return [corto(), pieza(torno([[0, 0.31], [0.05, 0.305], [0.095, 0.27], [0.11, 0.2], [0.24, 0.165], [0.238, 0.156], [0.1, 0.18]], 36), '#dcbf82', [0, 0, -0.004], [1, 1, 1.08], [-0.06, 0, 0]), aro(0.212, 0.108, 0.011, '#c4654f'), ...[0.15, 0.19, 0.225].map((r) => aro(0.196 - (r - 0.11) * 0.23, r, 0.003, '#b9985c'))];
    // Antiparras de vidriero, levantadas sobre la frente.
    case 'antiparras': return [corto(), aro(0.176, 0.097, 0.009, CUERO), ...[-1, 1].flatMap((k) => [pieza(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 16), LATON, [k * 0.036, 0.187, 0.103], [1, 1, 1], [Math.PI / 2 - 0.35, 0, 0]), pieza(new THREE.SphereGeometry(0.025, 12, 8), '#9fd6e6', [k * 0.036, 0.192, 0.117], [1, 1, 0.4])]), ...trenza(0.082, 4, c)];
    case 'casquete': return [corto(0.006), pieza(torno([[0, 0.268], [0.06, 0.262], [0.092, 0.235], [0.1, 0.178], [0.094, 0.176]], 30), tela, [0, 0, -0.012], [1, 1, 1.12], [-0.08, 0, 0]), aro(0.19, 0.1, 0.007, LATON), ...[0, 1, 2, 3, 4].flatMap((i) => { const a = (i / 5) * Math.PI - 0.0; return bordada(Math.cos(a) * 0.099, 0.216, Math.sin(a) * 0.106 - 0.012, 0.014, LATON); }), pieza(new THREE.SphereGeometry(0.014, 9, 7), LATON, [0, 0.272, -0.03])];
    // Gorra de cartero, con visera y una estrella.
    case 'gorra': return [corto(0.006), pieza(torno([[0, 0.27], [0.09, 0.268], [0.118, 0.245], [0.1, 0.2], [0.098, 0.172]], 30), tela, [0, 0, -0.006], [1, 1, 1.1], [-0.06, 0, 0]), aro(0.18, 0.099, 0.009, oscurecer(tela, 0.6)), piel(paño(5, 14, (u, v) => { const a = (v - 0.5) * 2; return [Math.sin(a) * (0.098 + u * 0.012), 0.178 - u * 0.02, Math.cos(a) * (0.11 + u * 0.06)]; }), CUERO, 0.05), ...bordada(0, 0.213, 0.118, 0.022, LATON)];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const sombra = oscurecer(t.ropa, 0.76), banda = t.banda ?? LATON;
  const ropa: G[] = [
    // Camisola con una guarda bordada en el pecho y el cuello.
    prenda((x, y, z) => (y > 1.34 ? banda : z > 0.03 && Math.abs(x) < 0.034 && y > 1.06 ? (Math.floor(y / 0.022) % 2 ? banda : CREMA) : y < 0.9 ? sombra : t.ropa), 0.012, 0, 'prisma-4'),
    ...[0, 1].map((i) => rollo(0.142, 0.014, 0.965 + i * 0.024, 0, i ? oscurecer(banda, 0.85) : banda, 1.06, 0.8, i ? -0.06 : 0.07)),
    // Las dos puntas de la faja, con flecos.
    ...[-1, 1].map((k) => estampa(paño(8, 3, (u, v) => [0.09 + k * 0.014 + (v - 0.5) * 0.032, 0.965 - u * (0.24 + k * 0.03), 0.118 + Math.sin(u * 2) * 0.018]), (_x, y) => (y < 0.755 ? LATON : banda), 0.08, 'prisma-3')),
  ];
  if (t.capa) { const tono = t.capa; ropa.push(estampa(paño(16, 60, (u, v) => { const a = v * Math.PI * 2, r = 0.088 + 0.165 * u ** 0.7; return [Math.cos(a) * r * 1.12, 1.4 - u * 0.2 - Math.max(0, -Math.sin(a)) * u * 0.2, Math.sin(a) * r * 0.84 - 0.012]; }), (x, y, z) => (y < 1.225 && z > -0.06 ? LATON : (Math.round(x * 28) + Math.round(y * 28)) % 5 === 0 ? oscurecer(tono, 0.82) : tono), 0.06, 'prisma-2'), ...bordada(0, 1.345, 0.112, 0.036, LATON)); }
  if (t.bolso) ropa.push(pieza(tubo([[-0.12, 1.36, 0.02], [0, 1.2, 0.135], [0.13, 1.0, 0.09], [0.16, 0.9, 0.03]] as Tres[], 0.011, 1, 16, 6), oscurecer(t.bolso, 0.7), [0, 0, 0]), pieza(tubo([[-0.12, 1.36, 0.0], [0, 1.22, -0.13], [0.15, 0.92, -0.03]] as Tres[], 0.011, 1, 14, 6), oscurecer(t.bolso, 0.7), [0, 0, 0]), pieza(new THREE.BoxGeometry(0.07, 0.15, 0.17), t.bolso, [0.195, 0.84, 0.01]), pieza(new THREE.BoxGeometry(0.076, 0.08, 0.176), oscurecer(t.bolso, 0.8), [0.197, 0.88, 0.01]), pieza(new THREE.BoxGeometry(0.02, 0.09, 0.12), CREMA, [0.17, 0.935, 0.01], [1, 1, 1], [0.1, 0, 0.1]));
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(estampa(paño(16, 12, (u, v) => { const y = 1.2 - u * 0.52, x = (v - 0.5) * (0.17 + u * 0.1); return [x, y, t.tunica && y < 0.98 ? pecho(x, 0.98, 0.028) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, 0.028) : pecho(x, 0.84, 0.028) + (0.84 - y) * 0.16]; }), (x, y) => (y < 0.72 || Math.abs(x) > 0.115 ? oscurecer(tono, 0.78) : tono), 0.07, `prisma-1-${!!t.tunica}`))); }
  // Babuchas con la punta levantada.
  const patas = pantalon(t.bajo, CUERO, 0.08), puntas = par(piel(en(esfera(0.028, 10), [0.093, 0.055, 0.15], [0.8, 0.9, 1.4], [-0.6, 0, 0]), banda, 0.08)), piernas = patas.map((g, i) => juntar(g, puntas[i]!));
  if (t.tunica) piernas.unshift(estampa(en(paño(16, 84, (u, v) => { const a = v * Math.PI * 2, r = (0.148 + 0.085 * u) * (1 + Math.cos(a * 12) * 0.035 * u); return [Math.cos(a) * r, -u * 0.74, Math.sin(a) * r * 0.86]; }), [0, 0.95, 0]), (x, y, z) => (y < 0.25 ? LATON : y < 0.31 ? banda : y < 0.4 && Math.floor(Math.atan2(z, x) * 5) % 2 === 0 ? CREMA : sombra), 0.06, 'prisma-0'));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? CUERO, 0.017, !!t.tunica));
  return { tela: 'lino', cabeza: [...(t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.tela ?? t.ropa) : [...cabeza(t.cabeza, p.pelo, t.tela ?? t.ropa), ...detalles(p, DESPEJADAS.includes(t.cabeza))]), ...(t.barba ? [barba(p.pelo, t.barba)] : [])], ropa, piernas, manga: t.ropa, puno: banda };
}
export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n);
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: 'prisma', ropa: t.ropa, piel: PIEL[n % PIEL.length]!, pelo: t.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: OJOS[(n >> 6) % OJOS.length]!, llama: '#ffc9a0', voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
