import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { corteEn, en, esfera, miembro, paño, par, piel, type Tono } from '../../render/animales';
import type { Tela } from '../../render/brazo';
import { pieza, torno, unir, vuelta } from '../../render/piezas';
import { barba, rollo } from '../ciudades/escarcha/ropa';
import { boton, bufanda, CABEZA, falda, frente, mechado, oscurecer, pantalon, pecho, pelo, Persona, prenda, type Ropa } from '../habitantes/persona';
import type { Personaje } from '../habitantes/personajes';
import type { Traje } from './viva';
import { OJOS, PELOS, PIELES, type Aspecto, type Atuendo } from './prendas';

type G = THREE.BufferGeometry;
const ORO = '#e8bf4c', CLARA = '#efe6d4', SUELA = '#efe9dc';
const mas = (c: Color, k: number) => oscurecer(c, k);
const corta = (p: string) => p.slice(5);

/* ---- La cabeza ---- */
/** Al ras: sigue la mandíbula y rodea la boca. */
const barbita = (c: Color): G => piel(paño(14, 40, (u, v) => {
  const a = (v - 0.5) * 3, arriba = 0.03 + Math.min(1, Math.abs(a) / 0.45) ** 2 * 0.035 + Math.max(0, Math.abs(a) - 0.9) * 0.06, y = arriba + (0.002 - arriba) * u, [, z, an, fo] = corteEn(CABEZA, Math.max(0.004, y)), g = 0.0055 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.15));
  return [Math.sin(a) * (an + g), y, z + Math.cos(a) * (fo + g)];
}), mechado(c), 0.2);
/** De atrás de la oreja al pecho, por delante del hombro, con su moño. */
const trenza = (c: Color): G => {
  const camino = new THREE.CatmullRomCurve3([[0.074, 0.075, -0.035], [0.094, 0.005, -0.012], [0.104, -0.045, 0.04], [0.1, -0.095, 0.1], [0.092, -0.17, 0.142], [0.086, -0.25, 0.15]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  return unir(...Array.from({ length: 19 }, (_, i) => { const p = camino.getPointAt(i / 18), k = i > 16 ? 0.6 : 1; return piel(en(esfera(0.0185 * k, 9), [p.x + (i % 2 ? 0.006 : -0.006) * k, p.y, p.z], [1, 1.05, 0.85], [0, 0, i % 2 ? 0.5 : -0.5]), mechado(c), 0.2); }), pieza(new THREE.TorusGeometry(0.012, 0.006, 8, 14), mas(c, 0.45), [0.087, -0.225, 0.15], [1, 1, 1], [Math.PI / 2, 0, 0]));
};
function cabellera(a: Aspecto, tapado: boolean): G[] {
  const c = PELOS[a.pelo]!, corto = () => piel(pelo(frente(0.183, 0.092, 0.02), 0.012, 21), mechado(c), 0.17);
  const l: G[] = a.barba === 'sin' ? [] : [a.barba === 'corta' ? barbita(c) : barba(c, 0.1)];
  if (a.corte === 'rapado') l.push(piel(pelo(frente(0.183, 0.1, 0.03), 0.0025, 5), c, 0.1));
  else if (a.corte === 'corto') l.push(corto());
  else if (a.corte === 'rodete') l.push(corto(), piel(en(esfera(0.045, 14), tapado ? [0, 0.12, -0.13] : [0, 0.262, -0.07], [1, 0.86, 1]), mechado(c), 0.2));
  else if (a.corte === 'cola') l.push(corto(), piel(miembro([[0, 0.185, -0.092, 0.014], [0, 0.175, -0.128, 0.024], [0, 0.11, -0.15, 0.027], [0, 0.02, -0.142, 0.022], [0, -0.07, -0.128, 0.006]], 14), mechado(c), 0.2), pieza(new THREE.TorusGeometry(0.016, 0.006, 8, 16), mas(c, 0.45), [0, 0.183, -0.102], [1, 1, 1], [0.35, 0, 0]));
  else if (a.corte === 'trenzas') l.push(piel(pelo(frente(0.188, 0.11, 0.03), 0.013, 25), mechado(c), 0.16), ...par(trenza(c)));
  else if (a.corte === 'cresta') l.push(
    piel(pelo(frente(0.183, 0.1, 0.05), 0.002, 5), `#${new THREE.Color(PIELES[a.piel]!).lerp(new THREE.Color(c), 0.4).getHexString()}`, 0.1),
    // Mechones parados, de la frente a la nuca. Con sombrero, sólo queda lo rapado.
    ...(tapado ? [] : Array.from({ length: 24 }, (_, i) => { const t = -0.95 + i * 0.13, y = 0.145 + Math.cos(t) * 0.098, z = -0.008 - Math.sin(t) * 0.09, alto = 0.034 * Math.sin(Math.PI * (0.2 + (i / 23) * 0.68)) + 0.016, d = Math.sin(i * 2.4) * 0.004; return piel(en(esfera(0.03, 10), [d, y + Math.cos(t) * alto * 0.6, z - Math.sin(t) * alto * 0.6], [0.55, alto / 0.026, 0.62], [-t, 0, d * 20]), mechado(c), 0.25); })),
  );
  else if (a.corte === 'largo') l.push(piel(pelo((g) => (g < 0.75 ? 0.182 : g < 1.3 ? 0.182 - ((g - 0.75) / 0.55) * 0.31 : -0.13 - (g - 1.3) * 0.045), 0.013, 27), mechado(c), 0.16));
  else {
    const borde = frente(0.187, 0.11, 0.035);
    l.push(piel(pelo(borde, 0.012), mechado(c), 0.2), ...Array.from({ length: 96 }, (_, i) => {
      // Repartidos por toda la cabeza. Debajo de un sombrero, sólo asoman por los costados.
      const g = i * 2.4, de = borde(Math.abs(Math.atan2(Math.sin(g), Math.cos(g)))) + 0.008, h = de + (((i * 0.618) % 1) ** 0.8) * Math.max(0, (tapado ? 0.15 : 0.25) - de), [, z, an, fo] = corteEn(CABEZA, Math.min(0.246, h));
      return tapado && de > 0.15 ? null : piel(en(esfera(0.021 + (i % 3) * 0.003, 8), [Math.sin(g) * (an + 0.012), h + 0.006, z + Math.cos(g) * (fo + 0.012)], [1, 0.85, 1]), mechado(c), 0.25);
    }).filter((g): g is G => !!g));
  }
  return l;
}
/** Una copa con ala, torneada y apenas inclinada. */
const alado = (perfil: [number, number][], c: Color): G => pieza(torno(perfil, 32), c, [0, 0.005, -0.004], [1, 1, 1.12], [-0.07, 0, 0]);
function sombrero(id: string, c: Color): G[] {
  switch (id) {
    case 'gorra': return [
      piel(pelo((a) => (a < 0.6 ? 0.178 : 0.166), 0.02, 0), c, 0.05),
      // La visera, curva y hacia adelante.
      piel(paño(8, 16, (u, v) => { const a = (v - 0.5) * 2.1; return [Math.sin(a) * (0.1 - u * 0.012), 0.196 - u * 0.034 - Math.sin(a) ** 2 * 0.02, 0.012 + Math.cos(a) * (0.1 + u * 0.1)]; }), mas(c, 0.78), 0.05),
      pieza(new THREE.SphereGeometry(0.01, 8, 6), mas(c, 0.78), [0, 0.274, -0.01]),
    ];
    case 'gorro': return [piel(pelo(() => 0.165, 0.02, 30), c, 0.1), rollo(0.097, 0.018, 0.176, -0.002, mas(c, 0.8), 0.96, 1.12), piel(en(esfera(0.03, 12), [0, 0.285, -0.012]), CLARA, 0.25)];
    case 'boina': return [
      piel(en(new THREE.SphereGeometry(0.125, 26, 14), [0.018, 0.222, -0.014], [1.08, 0.36, 1.12], [-0.08, 0, -0.16]), c, 0.08),
      rollo(0.094, 0.008, 0.186, -0.002, mas(c, 0.7), 0.97, 1.13), pieza(new THREE.CylinderGeometry(0.004, 0.005, 0.022, 6), mas(c, 0.7), [0.024, 0.272, -0.014]),
    ];
    case 'sombrero': return [
      alado([[0, 0.29], [0.04, 0.297], [0.075, 0.288], [0.09, 0.25], [0.098, 0.19], [0.13, 0.182], [0.172, 0.187], [0.174, 0.18], [0.13, 0.174], [0.09, 0.178]], c),
      pieza(torno([[0.096, 0.187], [0.1, 0.19], [0.097, 0.213], [0.093, 0.213]], 32), mas(c, 0.5), [0, 0.005, -0.004], [1.01, 1, 1.13], [-0.07, 0, 0]),
    ];
    case 'galera': return [
      alado([[0, 0.37], [0.092, 0.372], [0.1, 0.362], [0.091, 0.28], [0.097, 0.192], [0.125, 0.184], [0.148, 0.194], [0.15, 0.187], [0.125, 0.176], [0.09, 0.178]], c),
      pieza(torno([[0.098, 0.188], [0.102, 0.19], [0.097, 0.222], [0.093, 0.222]], 32), c === '#2a2830' ? '#8c2f3c' : '#2a2830', [0, 0.005, -0.004], [1.01, 1, 1.13], [-0.07, 0, 0]),
    ];
    case 'corona': return [
      pieza(torno([[0.1, 0.19], [0.106, 0.19], [0.108, 0.225], [0.102, 0.225]], 32), ORO, [0, 0, -0.004], [0.96, 1, 1.12]),
      ...vuelta(8, (x, z, _a, i) => [
        pieza(new THREE.ConeGeometry(0.02, 0.05, 4), ORO, [x * 0.101, 0.245, z * 0.118 - 0.004]), pieza(new THREE.SphereGeometry(0.008, 8, 6), ORO, [x * 0.101, 0.274, z * 0.118 - 0.004]),
        // Las piedras son del color elegido.
        pieza(new THREE.SphereGeometry(0.009, 8, 6), i % 2 ? c : CLARA, [x * 0.104, 0.207, z * 0.121 - 0.004]),
      ]).flat(),
    ];
    default: return [];
  }
}
function lentes(c: Color, sol: boolean): G[] {
  const marco = par(piel(en(new THREE.TorusGeometry(0.0215, 0.0024, 6, 22), [0.031, 0.117, 0.107], [1.05, 0.95, 1], [0, 0.18, 0]), c, 0));
  return [
    ...marco, ...par(piel(miembro([[0.053, 0.121, 0.102, 0.002], [0.074, 0.12, 0.05, 0.002], [0.08, 0.116, -0.004, 0.002]], 5), c, 0)),
    piel(miembro([[-0.009, 0.12, 0.11, 0.0018], [0, 0.123, 0.113, 0.0018], [0.009, 0.12, 0.11, 0.0018]], 5), c, 0),
    ...(sol ? par(piel(en(new THREE.CircleGeometry(0.0225, 20), [0.031, 0.117, 0.1085], [1.05, 0.95, 1], [0, 0.18, 0]), (_x, y) => (y > 0.123 ? '#17161c' : '#3a3644'), 0)) : []),
  ];
}
/** Va por el pecho, con el nudo abajo del cuello. */
const corbata = (c: Color, afuera: number): G[] => [
  piel(paño(16, 4, (u, v) => { const y = 1.36 - u * 0.33, x = (v - 0.5) * (0.026 + 0.034 * Math.min(1, u * 1.3)) * (u > 0.9 ? (1 - u) * 10 : 1); return [x, y, pecho(x, y, afuera) + 0.004]; }), (_x, y) => (Math.sin(y * 150) > 0.72 ? mas(c, 0.6) : c), 0.04),
  pieza(new THREE.SphereGeometry(0.019, 10, 8), c, [0, 1.368, pecho(0, 1.36, afuera) + 0.002], [1, 0.9, 0.6]),
];

/* ---- El cuerpo ---- */
interface Arriba { ropa: G[]; manga: Color; puno: Color; costura?: Color; corta?: boolean; afuera: number; piernas?: G[] }
const solapas = (c: Color, afuera: number): G[] => par(piel(paño(8, 3, (u, v) => { const y = 1.17 + u * 0.21, x = 0.006 + u * 0.055 + v * 0.052 * Math.sin(Math.PI * (0.2 + u * 0.6)); return [x, y, pecho(x, y, afuera + 0.006)]; }), mas(c, 0.78), 0.06));
/** Abierto adelante en V: se ve lo de abajo hasta el primer botón. */
const abierto = (c: Color, abajo: Color): Tono => (x, y, z) => (z > 0.03 && y > 1.15 && Math.abs(x) < (y - 1.15) * 0.3 + 0.004 ? abajo : z > 0.03 && Math.abs(x) < 0.004 && y < 1.15 ? mas(c, 0.6) : c);
function arriba(id: string, c: Color): Arriba {
  const cuello = (tono: Color, a = 0.012) => rollo(0.066, a, 1.4, -0.004, tono, 1.1, 1);
  switch (id) {
    case 'remera': return { ropa: [prenda((_x, y) => (y < 0.855 ? mas(c, 0.86) : c), 0.004), cuello(mas(c, 0.86), 0.007)], manga: c, puno: c, corta: true, afuera: 0.004 };
    case 'rayas': return { ropa: [prenda((_x, y) => ((y * 21) % 1 < 0.5 ? c : CLARA), 0.004), cuello(c, 0.007)], manga: c, puno: c, corta: true, afuera: 0.004 };
    case 'buzo': return { ropa: [prenda((x, y, z) => (y < 0.89 ? mas(c, 0.7) : Math.sin(Math.atan2(x, z) * 34) > 0.55 ? mas(c, 0.86) : c), 0.017), cuello(mas(c, 0.8), 0.018)], manga: c, puno: mas(c, 0.7), costura: mas(c, 0.86), afuera: 0.017 };
    case 'chaleco': return { ropa: [prenda(abierto(c, CLARA), 0.01), ...[0.94, 1.01, 1.08, 1.14].map((y) => boton(y, pecho(0.014, y, 0.012), 0.014)), cuello(CLARA)], manga: CLARA, puno: '#fbf6ea', afuera: 0.01 };
    case 'campera': return { ropa: [
      prenda((x, y, z) => (z > 0.03 && y > 1.24 && Math.abs(x) < (y - 1.24) * 0.32 ? CLARA : z > 0.03 && Math.abs(x) < 0.0045 ? '#c9ccd2' : y < 0.9 ? mas(c, 0.7) : c), 0.018), ...solapas(c, 0.02), cuello(mas(c, 0.8), 0.016),
      ...par(piel(paño(3, 6, (u, v) => { const x = 0.05 + v * 0.065, y = 1.21 + u * 0.006 + v * 0.012; return [x, y, pecho(x, y, 0.021)]; }), '#c9ccd2', 0)),
    ], manga: c, puno: mas(c, 0.7), costura: '#c9ccd2', afuera: 0.018 };
    case 'saco': return { ropa: [prenda(abierto(c, CLARA), 0.016), ...solapas(c, 0.017), cuello(CLARA), ...[1.02, 1.12].map((y) => boton(y, pecho(0.012, y, 0.018), 0.012)), pieza(new THREE.BoxGeometry(0.036, 0.018, 0.004), CLARA, [0.078, 1.235, pecho(0.078, 1.235, 0.019)], [1, 1, 1], [0, 0.45, 0.12])], manga: c, puno: CLARA, costura: ORO, afuera: 0.017 };
    case 'tapado': return { ropa: [
      prenda(abierto(c, CLARA), 0.02), ...solapas(c, 0.022), rollo(0.078, 0.022, 1.392, -0.006, mas(c, 0.6), 1.2, 1),
      pieza(new THREE.TorusGeometry(0.163, 0.014, 8, 30), mas(c, 0.55), [0, 0.99, 0], [1.02, 0.77, 1.6], [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.018, 0.005, 6, 14), ORO, [0, 0.99, 0.136]),
    ], manga: c, puno: mas(c, 0.6), costura: ORO, afuera: 0.021, piernas: [piel(en(falda(0.168, 0.222, 0.52, 9), [0, 0.99, 0]), c, 0.07)] };
    // La camisa de siempre, con puños de cuero.
    default: return { ropa: [prenda((_x, y, z) => (y < 0.9 ? mas(c, 0.75) : z > 0.03 && Math.abs(_x) < 0.012 ? mas(c, 0.86) : c), 0.006), cuello(mas(c, 1.12)), ...[1.0, 1.09, 1.18, 1.27].map((y) => boton(y, pecho(0, y, 0.008))), pieza(new THREE.TorusGeometry(0.152, 0.012, 8, 30), '#4b3226', [0, 0.95, 0], [1.02, 0.77, 1.6], [Math.PI / 2, 0, 0])], manga: c, puno: '#8a6a48', costura: '#d9c79c', afuera: 0.006 };
  }
}
function abajo(id: string, c: Color, tez: Color, pie: { color: Color; alta: number }): G[] {
  const { color, alta } = pie;
  if (id === 'corto') return pantalon((y) => (y > 0.5 ? c : tez), color, alta);
  if (id === 'pollera') return [piel(en(falda(0.15, 0.24, 0.46, 13), [0, 0.95, 0]), (_x, y) => (y < 0.52 ? mas(c, 0.75) : c), 0.07), ...pantalon((y) => (y > 0.7 ? c : tez), color, alta)];
  // Con costura al costado el jean, y con raya planchada el de vestir.
  return pantalon(id === 'jean' ? (y) => (y > 0.86 || Math.abs(y - alta - 0.02) < 0.012 ? mas(c, 1.3) : c) : c, color, alta);
}
const calzado = (id: string, c: Color): { color: Color; alta: number } => (id === 'zapatillas' ? { color: c, alta: 0.075 } : id === 'zapatos' ? { color: c, alta: 0.06 } : id === 'altas' ? { color: c, alta: 0.42 } : { color: c, alta: 0.2 });

/** Quien juega, de pie y con lo que lleva puesto. */
export function vestir(t: Atuendo, a: Aspecto, traje?: Pick<Traje, 'armar' | 'tela' | 'ancho'>): Persona {
  const p: Omit<Personaje, 'pinta'> = { id: 'yo', nombre: '', bioma: '', ropa: t.torso.color, piel: traje?.tela().piel ?? PIELES[a.piel]!, pelo: PELOS[a.pelo]!, ojos: OJOS[a.ojos]!.color, cejas: { finas: 0.6, normales: 1, gruesas: 1.55 }[a.cejas], ...(a.marca === 'ninguna' ? {} : { marca: a.marca }), llama: '#ffd9a0', voz: 300, techo: '', misiones: [], despedida: [] };
  const yo = new Persona({ ...p, pinta: traje?.armar ?? ((): Ropa => {
    const s = arriba(corta(t.torso.id), t.torso.color), pie = calzado(corta(t.pies.id), t.pies.color), gorro = corta(t.cabeza.id), d = corta(t.detalle.id), tapa = !['sin-gorro', 'corona'].includes(gorro);
    const ropa = [...s.ropa, ...(d === 'bufanda' ? bufanda(t.detalle.color) : d === 'corbata' ? corbata(t.detalle.color, s.afuera) : [])], piernas = [...(s.piernas ?? []), ...abajo(corta(t.piernas.id), t.piernas.color, p.piel, pie)];
    if (corta(t.pies.id) === 'zapatillas') ropa.push(...par(pieza(new THREE.BoxGeometry(0.094, 0.02, 0.22), SUELA, [0.094, 0.011, 0.035])));
    return { cabeza: [...cabellera(a, tapa), ...sombrero(gorro, t.cabeza.color), ...(d.startsWith('anteojos') ? lentes(t.detalle.color, d === 'anteojos-sol') : [])], ropa, piernas, manga: s.manga, puno: s.puno, ...(s.corta ? { corta: p.piel } : {}) };
  }) });
  yo.ensanchar({ fina: 0.92, media: 1, ancha: 1.12 }[a.cuerpo] * (traje?.ancho ?? 1));
  return yo;
}
/** Lo que se ve en los brazos al jugar. */
export function telaDe(t: Atuendo, a: Aspecto): Tela & { piel: Color } {
  const s = arriba(corta(t.torso.id), t.torso.color);
  for (const g of s.ropa) g.dispose();
  return { manga: corta(t.torso.id) === 'rayas' ? (_x, _y, z) => ((z * 9) % 1 < 0.5 ? s.manga : CLARA) : s.manga, puno: s.puno, costura: s.costura ?? s.puno, corta: !!s.corta, piel: PIELES[a.piel]! };
}
