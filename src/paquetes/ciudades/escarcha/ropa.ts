import * as THREE from 'three';
import { barba, melena, trenza } from '../../habitantes/cabellera';
import type { Color } from '../../../motor/tipos';
import { cuelga } from '../../habitantes/talle';
import { en, esfera, miembro, paño, par, piel } from '../../../render/animales';
import { estampa } from '../../../render/estampa';
import { como } from '../../../render/materias';
import { pieza, torno, tubo, vuelta, unir } from '../../../render/piezas';
import { bufanda, frente, oscurecer, pantalon, pecho, pelo, prenda, type Ropa } from '../../habitantes/persona';
import type { Personaje } from '../../habitantes/personajes';
import { accesorio, arreglo, delRopero, detalles, type Variante } from '../../habitantes/vestuario';
import type { Cultura, Rol } from '../tipos';

type G = THREE.BufferGeometry;
type Cabeza = 'trenzas' | 'capucha' | 'gorro' | 'barba' | 'casco' | 'suelto';
/** Con lo que deja la espalda despejada, puede asomar el pelo. */
const DESPEJADAS: readonly Cabeza[] = ['suelto'];
interface Traje extends Variante { ropa: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; capa?: Color; piel?: Color; delantal?: Color; lanza?: true; falda?: true; pelo?: Color }

const PIEL: Color[] = ['#e8c0a4', '#dcaa88', '#c08a64', '#9a6643', '#7d5136', '#5d3a27'], PELO: Color[] = ['#c79a5c', '#8a5a33', '#7a2f1d', '#d9c9a4', '#3a251a', '#a8602e'], OJOS: Color[] = ['#5f8fae', '#5a7a4a', '#3a2314', '#6f7f8c'];
const GRIS = como('pelaje', '#cfc7ba'), PARDO = como('pelaje', '#7d6853'), CUERO = como('cuero', '#5a3f2b'), HIERRO = como('hierro', '#7a818a'), ORO = como('metal', '#c99a45'), AZUL = '#2f4f7a';
/** Cómo se viste cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { ropa: '#e3dccd', cabeza: 'trenzas', capa: AZUL, piel: '#f0ebe0', falda: true, pelo: '#d8d4cc' }, mercader: { ropa: '#7a3f35', cabeza: 'gorro', piel: PARDO }, tabernera: { ropa: '#5f6f4e', cabeza: 'trenzas', delantal: '#e6dcc6', falda: true },
  herrero: { ropa: '#4c4a48', cabeza: 'barba', delantal: CUERO }, cronista: { ropa: '#54466e', cabeza: 'capucha', capa: '#453a5c', piel: GRIS, falda: true }, tejedora: { ropa: '#3f7470', cabeza: 'suelto', delantal: '#d9c79c', falda: true },
  pescador: { ropa: '#47566b', cabeza: 'gorro', piel: '#8f8272' }, lenador: { ropa: '#8a4a35', cabeza: 'barba', piel: PARDO }, guardia: { ropa: AZUL, cabeza: 'casco', capa: '#3c4a5c', piel: PARDO, lanza: true }, vigia: { ropa: '#5b6f8c', cabeza: 'capucha', capa: '#4d5a6a', piel: GRIS },
  vecina: { ropa: '#8c6a3f', cabeza: 'suelto', piel: GRIS, falda: true }, vecino: { ropa: '#5b7285', cabeza: 'barba', piel: PARDO }, nina: { ropa: '#a5503f', cabeza: 'trenzas', piel: GRIS, falda: true }, nino: { ropa: '#4f6f58', cabeza: 'gorro', piel: PARDO },
};
/** Otros trajes para los que no tienen un oficio a la vista: así dos vecinos rara vez van iguales. */
const OTROS: Record<string, readonly Traje[]> = {
  vecina: [{ ropa: '#7a4a5f', cabeza: 'peinado', gorro: 'gorro', falda: true, delantal: '#e0d4bc' }, { ropa: '#4a6f8a', cabeza: 'peinado', falda: true, extra: 'chal', tonoExtra: '#d8cdb8' }, { ropa: '#6a7a54', cabeza: 'capucha', capa: '#55653f', piel: GRIS, falda: true }],
  vecino: [{ ropa: '#8a5a3c', cabeza: 'gorro', piel: GRIS, extra: 'bolso', tonoExtra: '#5a3f2b' }, { ropa: '#4c6a5c', cabeza: 'peinado', piel: PARDO, extra: 'herramientas' }, { ropa: '#6a5078', cabeza: 'capucha', capa: '#54405f', piel: PARDO }, { ropa: '#a0603a', cabeza: 'peinado', gorro: 'gorro' }],
  nina: [{ ropa: '#4f86a0', cabeza: 'peinado', gorro: 'gorro', piel: GRIS, falda: true }, { ropa: '#c08a3a', cabeza: 'peinado', falda: true }], nino: [{ ropa: '#a5503f', cabeza: 'peinado', piel: PARDO }, { ropa: '#3f6a8a', cabeza: 'capucha', piel: GRIS }],
};

/** Rollo de piel con el borde peludo. */
export const rollo = (radio: number, grueso: number, y: number, z: number, tono: Color, ancho = 1, fondo = 1, giro = 0): G => piel(paño(12, 72, (u, v) => {
  const a = v * Math.PI * 2, b = u * Math.PI * 2, g = grueso * (1 + 0.16 * Math.sin(a * 23 + b * 3) + 0.1 * Math.sin(a * 41 - b * 2)), r = radio + Math.cos(b) * g;
  return [Math.sin(a) * r * ancho, y + Math.sin(b) * g + Math.cos(a) * r * giro, z + Math.cos(a) * r * fondo];
}), tono, 0.24);
function cabeza(tipo: Cabeza, c: Color, abrigo: Color, ropa: Color): G[] {
  const corto = () => melena(c, frente(0.18, 0.1, 0.03), 0.011);
  switch (tipo) {
    case 'trenzas': return [melena(c, frente(0.188, 0.11, 0.03), 0.013), ...[-1, 1].flatMap((k) => [...trenza(k * 0.084, 9, c), pieza(new THREE.TorusGeometry(0.014, 0.005, 6, 12), ORO, [k * 0.086, -0.2, 0.13], [1, 1, 1], [Math.PI / 2, 0, 0])]), pieza(new THREE.TorusGeometry(0.088, 0.005, 6, 34), ORO, [0, 0.178, 0], [0.98, 1.16, 1], [Math.PI / 2 - 0.12, 0, 0])];
    case 'suelto': return [melena(c, (a) => (a < 0.75 ? 0.182 : a < 1.3 ? 0.182 - ((a - 0.75) / 0.55) * 0.31 : -0.14 - (a - 1.3) * 0.04), 0.014), piel(en(esfera(0.012, 8), [0.088, 0.11, 0.03]), ORO, 0.05)];
    case 'barba': return [corto(), barba(c, 0.11), pieza(new THREE.TorusGeometry(0.02, 0.006, 6, 14), ORO, [0, -0.095, 0.135], [1, 1, 1], [Math.PI / 2 - 0.3, 0, 0])];
    // Gorro redondo con vuelta de piel y orejeras.
    case 'gorro': return [corto(), piel(pelo(() => 0.165, 0.021, 9), ropa, 0.1), rollo(0.098, 0.022, 0.172, -0.002, abrigo, 0.95, 1.12), ...par(piel(miembro([[0.092, 0.17, -0.004, 0.02], [0.095, 0.11, -0.002, 0.026], [0.088, 0.05, 0.006, 0.016]], 9), abrigo, 0.22))];
    // Capucha con el borde de piel alrededor de la cara.
    case 'capucha': return [corto(), piel(pelo((a) => (a < 0.95 ? 0.2 : a < 1.25 ? 0.2 - ((a - 0.95) / 0.3) * 0.25 : -0.05), 0.024, 5), ropa, 0.1), piel(tubo(Array.from({ length: 17 }, (_, i) => { const t = (i / 16 - 0.5) * 4.1; return [Math.sin(t) * 0.098, 0.105 + Math.cos(t) * 0.125, 0.05 - Math.cos(t) * 0.015] as [number, number, number]; }), 0.021, 1, 40, 9), abrigo, 0.26)];
    case 'casco': return [
      corto(), barba(c, 0.03), pieza(torno([[0, 0.3], [0.022, 0.285], [0.06, 0.262], [0.086, 0.225], [0.097, 0.17], [0.101, 0.168], [0.101, 0.155], [0.094, 0.155]], 28), HIERRO, [0, 0, -0.002], [0.94, 1, 1.13]), rollo(0.1, 0.014, 0.158, -0.002, abrigo, 0.94, 1.13),
      pieza(tubo([[0, 0.19, 0.116], [0, 0.13, 0.121], [0, 0.092, 0.118]], 0.008), ORO, [0, 0, 0]), ...vuelta(4, (co, s) => pieza(tubo([[co * 0.09, 0.18, s * 0.105], [co * 0.068, 0.25, s * 0.08], [0, 0.302, 0]], 0.006), ORO, [0, 0, -0.002])),
    ];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const abrigo = t.piel ?? GRIS, sombra = oscurecer(t.ropa, 0.7), guarda = (y: number) => Math.abs(y - 0.93) < 0.018 || Math.abs(y - 1.3) < 0.012;
  const ropa: G[] = [
    prenda((x, y, z) => (guarda(y) ? (Math.sin(Math.atan2(x, z) * 26) > 0 ? '#e9dfc8' : sombra) : y < 0.9 ? sombra : t.ropa), 0.012, 0, 'escarcha-3'),
    pieza(new THREE.TorusGeometry(0.157, 0.015, 8, 30), CUERO, [0, 0.99, 0], [1.02, 0.77, 1.7], [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.018, 0.006, 6, 14), ORO, [0, 0.99, 0.133]),
  ];
  // Cuello de piel sobre los hombros.
  if (t.piel) ropa.push(rollo(0.11, 0.045, 1.36, 0, abrigo, 1.25, 0.95)); else ropa.push(...bufanda(t.delantal === CUERO ? '#a8452f' : AZUL));
  if (t.capa) {
    const tono = t.capa;
    ropa.push(estampa(paño(16, 26, (u, v) => { const a = Math.PI / 2 + v * Math.PI, y = 1.37 - u * 0.98, onda = Math.sin(v * 34) * 0.012 * u, r = 0.15 + u * 0.1 + onda; return [Math.sin(a) * r * 1.22, y, Math.cos(a) * r * 0.95 - 0.02 - u * 0.04]; }), (_x, y) => (y < 0.44 ? ORO : y < 0.47 ? oscurecer(tono, 0.6) : tono), 0.08, 'escarcha-2'), pieza(torno([[0, 0.012], [0.022, 0.006], [0.024, 0]], 14), ORO, [0.07, 1.3, pecho(0.07, 1.3, 0.05)], [1, 1, 1], [Math.PI / 2, 0, 0]));
  }
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(estampa(paño(16, 12, (u, v) => { const y = 1.27 - u * 0.62, x = (v - 0.5) * (0.15 + u * 0.12); return [x, y, t.falda && y < 0.98 ? pecho(x, 0.98, 0.024) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, 0.024) : pecho(x, 0.84, 0.024) + (0.84 - y) * 0.16]; }), (x, y) => (y < 0.69 || Math.abs(x) > 0.125 ? oscurecer(tono, 0.75) : tono), 0.07, `escarcha-1-${!!t.falda}`))); }
  if (t.lanza) ropa.push(pieza(new THREE.CylinderGeometry(0.012, 0.014, 1.75, 8), '#7a5a3a', [-0.12, 1.02, -0.2], [1, 1, 1], [0, 0, 0.12]), pieza(new THREE.ConeGeometry(0.032, 0.2, 4), HIERRO, [-0.236, 1.98, -0.2], [1, 1, 0.4], [0, 0, 0.12]), pieza(torno([[0, 0.035], [0.05, 0.03], [0.19, 0.008], [0.2, 0], [0, 0]], 26), AZUL, [0.05, 1.12, -0.185], [1, 1, 1], [-Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.195, 0.01, 6, 28), HIERRO, [0.05, 1.12, -0.19]));
  const botas = pantalon(oscurecer(PARDO, 0.7), CUERO, 0.34), vueltas = par(rollo(0.062, 0.018, 0.34, 0, abrigo).translate(0.093, 0, -0.004));
  const patas = botas.map((g, i) => [g, vueltas[i]!]);
  const piernas = patas.map(([a, b]) => juntar(a!, b!));
  if (t.falda) piernas.unshift(estampa(en(paño(10, 78, (u, v) => { const a = v * Math.PI * 2, r = (0.158 + 0.085 * u ** 0.8) * (1 + Math.cos(a * 13 + Math.sin(a * 2) * 0.8) * 0.06 * u); return [Math.cos(a) * r, -u * 0.6, Math.sin(a) * r * 0.8]; }), [0, 0.95, 0]), (x, y, z) => (y < 0.4 ? '#e9dfc8' : y < 0.44 ? (Math.sin(Math.atan2(x, z) * 30) > 0 ? AZUL : ORO) : sombra), 0.07, 'escarcha-0'));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? CUERO, 0.017, !!t.falda));
  return { tela: 'lana', cabeza: t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.capa ?? t.ropa) : [...cabeza(t.cabeza, p.pelo, abrigo, t.capa ?? t.ropa), ...detalles(p, DESPEJADAS.includes(t.cabeza))], ropa, piernas, manga: t.ropa, puno: t.piel ? abrigo : sombra };
}
export const juntar = (a: G, b: G): G => { const [x, y] = [a, b].map((g) => (g.index ? g.toNonIndexed() : g)); return unir(x!, y!); };

export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n);
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: 'escarcha', ropa: t.ropa, piel: PIEL[n % PIEL.length]!, pelo: t.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: OJOS[(n >> 6) % OJOS.length]!, llama: '#ffb45a', voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
