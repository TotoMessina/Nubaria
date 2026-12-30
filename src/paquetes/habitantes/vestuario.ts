import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, esfera, miembro, paño, par, piel, type Tono } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { como, completar, type Materia } from '../../render/materias';
import { lamina, pieza, torno, tubo, vuelta, type Tres } from '../../render/piezas';
import { rollo } from '../ciudades/escarcha/ropa';
import { barba, barbita, calva, cola, coletas, coronaTrenzada, cresta, espiga, jopo, melena, moño, rizos, trenza, trenzasLargas } from './cabellera';
import { boton, bufanda, falda, frente, oscurecer, pantalon, pecho, pelo, prenda as delTronco, type Ropa } from './persona';
import type { Personaje } from './personajes';
import { azarDe, canas, deTexto, esSuave } from './rasgos';
import { cuelga } from './talle';

/** El ropero de todos: de acá salen las prendas de quien juega, las de la gente de los pueblos y lo que suman las ciudades. */
type G = THREE.BufferGeometry;
const CIERRE = como('metal', '#c9ccd2'), ORO = como('metal', '#e8bf4c'), PLATA = como('metal', '#c4cad2'), CUERO = como('cuero', '#6b4a32'), CLARA = '#efe6d4', PAJA = '#d9bd74';
const mas = (c: Color, k: number) => oscurecer(c, k);
/** Un número propio de esa persona para cada cosa: el pelo no depende de la ropa. */
const suerte = (p: Personaje, que: string) => azarDe(deTexto(`${que}:${p.id}:${p.nombre}:${p.semilla ?? `${p.piel}${p.pelo}${p.ojos}`}`));
const una = <T>(l: readonly T[], azar: () => number): T => l[Math.floor(azar() * l.length)]!;

/* ---- El pelo ---- */
export type Peinado = 'corto' | 'flequillo' | 'melenita' | 'largo' | 'ondas' | 'rodete' | 'rodetes' | 'cola' | 'coletas' | 'trenzas' | 'espiga' | 'corona' | 'costado' | 'rulos' | 'jopo' | 'rapado' | 'calva' | 'cresta';
const SUAVES: readonly Peinado[] = ['largo', 'melenita', 'flequillo', 'ondas', 'rodete', 'rodetes', 'cola', 'trenzas', 'espiga', 'corona', 'costado', 'rulos', 'corto'], FIRMES: readonly Peinado[] = ['corto', 'corto', 'jopo', 'melenita', 'cola', 'rodete', 'rulos', 'rapado', 'calva', 'cresta', 'flequillo'];
const DE_CHICAS: readonly Peinado[] = ['coletas', 'trenzas', 'flequillo', 'rodetes', 'rulos', 'cola', 'melenita'], DE_CHICOS: readonly Peinado[] = ['corto', 'flequillo', 'rulos', 'jopo', 'rapado'];
/** Los que entran debajo de un sombrero. */
const BAJO_SOMBRERO: readonly Peinado[] = ['corto', 'flequillo', 'melenita', 'largo', 'trenzas', 'espiga', 'costado', 'rulos', 'rapado', 'calva'];
const nuca = (alto: number, baja: number) => (a: number) => (a < 0.75 ? alto : a < 1.3 ? alto - ((a - 0.75) / 0.55) * (alto - baja) : baja - (a - 1.3) * 0.035);
/** `tez`: de qué color es la piel, que se adivina debajo de lo rapado. */
export function peinar(c: Color, corte: Peinado, tapado = false, tez: Color = c): G[] {
  const g = tapado ? 0.007 : 0.012, corto = () => melena(c, frente(0.186, 0.106, 0.042), g), alRas = (borde: number) => completar(piel(pelo(frente(0.186, 0.1, borde), 0.0022, 5), `#${new THREE.Color(tez).lerp(new THREE.Color(c), 0.5).getHexString()}`, 0.12), 'pelo'), recogido = () => melena(c, frente(0.187, 0.12, 0.045), Math.min(g, 0.009)), atadura = (x: number, y: number, z: number, r = 0.016) => pieza(new THREE.TorusGeometry(r, 0.006, 7, 14), mas(c, 0.45), [x, y, z], [1, 1, 1], [0.35, 0, 0]);
  switch (corte) {
    case 'corto': return [corto()];
    case 'flequillo': return [melena(c, (a) => (a < 0.62 ? 0.17 : a < 1.0 ? 0.17 - ((a - 0.62) / 0.38) * 0.09 : 0.08 - (a - 1.0) * 0.03), g)];
    case 'melenita': return [melena(c, nuca(0.184, 0.028), g)];
    case 'largo': return [melena(c, nuca(0.182, -0.13), g)];
    // Más largo de un lado, con volumen.
    case 'ondas': return [melena(c, nuca(0.18, -0.085), 0.017)];
    case 'rodete': return [recogido(), moño(c, [0, 0.262, -0.062], 0.046)];
    case 'rodetes': return [recogido(), ...[-1, 1].map((k) => moño(c, [k * 0.078, 0.238, -0.03], 0.037))];
    case 'cola': return [recogido(), cola(c), atadura(0, 0.183, -0.102)];
    case 'coletas': return [recogido(), coletas(c)];
    case 'trenzas': return [corto(), ...trenzasLargas(c)];
    case 'espiga': return [corto(), espiga(c)];
    case 'corona': return [recogido(), coronaTrenzada(c)];
    case 'costado': return [melena(c, frente(0.186, 0.09, 0.02), g), ...trenza(0.084, 9, c)];
    case 'rulos': return rizos(c, frente(0.187, 0.1, 0.02), 0.012, { tapado });
    case 'jopo': return jopo(c);
    case 'rapado': return [alRas(0.05)];
    case 'calva': return [calva(c)];
    case 'cresta': return [alRas(0.05), cresta(c)];
  }
}
/** El corte de esa persona, siempre el mismo. */
export function peinadoDe(p: Personaje, tapado = false): Peinado {
  const azar = suerte(p, 'pelo'), suave = esSuave(p), l = p.nino ? (suave ? DE_CHICAS : DE_CHICOS) : suave ? SUAVES : FIRMES, sirven = tapado ? l.filter((x) => BAJO_SOMBRERO.includes(x)) : l;
  // A los viejos se les cae.
  if (!suave && !p.nino && canas(p.pelo) && azar() < 0.4) return 'calva';
  return una(sirven, azar);
}

/* ---- La cabeza ---- */
/** Una copa con ala, torneada y apenas inclinada. */
const alado = (perfil: [number, number][], c: Color): G => pieza(torno(perfil, 32), c, [0, 0.005, -0.004], [1, 1, 1.12], [-0.07, 0, 0]);
/** Tejido sólo el gorro: los demás son de paño, sea como sea el abrigo. */
export const sombrero = (id: string, c: Color): G[] => deCabeza(id, c).map((g) => completar(g, id === 'gorro' ? 'lana' : 'algodon'));
function deCabeza(id: string, c: Color): G[] {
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
    // Ancho, con la paja trenzada y una cinta.
    case 'paja': return [
      alado([[0, 0.292], [0.05, 0.29], [0.084, 0.27], [0.1, 0.205], [0.15, 0.19], [0.212, 0.174], [0.214, 0.165], [0.15, 0.178], [0.096, 0.186]], c), ...[0.13, 0.17, 0.2].map((r) => pieza(new THREE.TorusGeometry(r, 0.003, 5, 32), mas(c, 0.78), [0, 0.2 - (r - 0.1) * 0.22, -0.002], [1, 1.12, 1], [Math.PI / 2 - 0.07, 0, 0])),
      pieza(torno([[0.1, 0.2], [0.104, 0.202], [0.1, 0.226], [0.096, 0.226]], 32), '#8a4a45', [0, 0.005, -0.004], [1.01, 1, 1.13], [-0.07, 0, 0]),
    ];
    // De fieltro, redondo, con el ala caída y una flor al costado.
    case 'campana': return [
      alado([[0, 0.284], [0.045, 0.279], [0.082, 0.252], [0.099, 0.205], [0.104, 0.172], [0.13, 0.142], [0.127, 0.137], [0.099, 0.166]], c), pieza(torno([[0.102, 0.176], [0.106, 0.178], [0.103, 0.2], [0.098, 0.2]], 32), mas(c, 0.55), [0, 0.005, -0.004], [1.01, 1, 1.13], [-0.07, 0, 0]),
      ...vuelta(5, (co, s) => piel(en(esfera(0.013, 8), [0.108, 0.195 + s * 0.014, 0.03 + co * 0.014], [0.5, 1, 1]), CLARA, 0.05)), piel(en(esfera(0.008, 8), [0.113, 0.195, 0.03]), '#d8a63a', 0),
    ];
    // Atado atrás, con las dos puntas.
    case 'panuelo': return [
      estampa(pelo((a) => (a < 0.8 ? 0.186 : 0.186 - Math.min(1, (a - 0.8) / 0.7) * 0.075), 0.017, 7), (x, y) => (Math.sin(x * 90) * Math.sin(y * 90) > 0.74 ? CLARA : c), 0.06, 'panuelo'), piel(en(esfera(0.018, 9), [0, 0.13, -0.128]), c, 0.05),
      ...[-1, 1].flatMap((k) => [0, 1].map((s) => piel(paño(6, 3, (u, v) => [k * (0.01 + u * 0.045) + ((s ? 1 - v : v) - 0.5) * 0.034, 0.13 - u * 0.1, -0.132 - Math.sin(u * 2.4) * 0.03]), c, 0.08))),
    ];
    case 'vincha': return [rollo(0.097, 0.0085, 0.192, -0.002, c, 1, 1.13, 0.1), piel(en(esfera(0.017, 9), [0.07, 0.212, 0.078], [1, 0.8, 0.7]), c, 0.05), ...[0.7, -0.9].map((g) => piel(en(esfera(0.02, 8), [0.07 + Math.cos(g) * 0.02, 0.215 + Math.sin(g) * 0.02, 0.078], [1.3, 0.55, 0.5], [0, 0, g]), c, 0.05))];
    case 'flores': return [
      pieza(new THREE.TorusGeometry(0.097, 0.006, 6, 34), '#5f8a45', [0, 0.196, -0.002], [0.98, 1.15, 1], [Math.PI / 2 - 0.1, 0, 0]),
      ...vuelta(12, (co, s, a, i) => (i % 2 ? pieza(lamina(0.045, 0.02, 0.006), '#7da350', [co * 0.1, 0.198 + s * 0.01, s * 0.115], [1, 1, 1], [0.3, -a, 0.5]) : piel(en(esfera(0.0155, 9), [co * 0.101, 0.202 + s * 0.01, s * 0.116]), i % 4 ? CLARA : c, 0.05))),
    ];
    // Plana, con visera corta.
    case 'visera': return [
      pieza(torno([[0, 0.256], [0.08, 0.252], [0.118, 0.232], [0.106, 0.2], [0.098, 0.18]], 30), c, [0, 0, 0.002], [1, 1, 1.12], [0.05, 0, 0]), rollo(0.098, 0.006, 0.182, -0.002, mas(c, 0.7), 0.98, 1.13),
      ...[1, -1].map((s) => piel(paño(5, 16, (u, v) => { const a = s * (v - 0.5) * 1.9; return [Math.sin(a) * (0.1 + u * 0.006), 0.186 - u * 0.02 - (s < 0 ? 0.004 : 0), Math.cos(a) * (0.11 + u * 0.055)]; }), mas(c, 0.8), 0.05)),
    ];
    default: return [];
  }
}
export function lentes(c: Color, sol: boolean): G[] {
  const marco = par(piel(en(new THREE.TorusGeometry(0.0215, 0.0024, 6, 22), [0.031, 0.117, 0.107], [1.05, 0.95, 1], [0, 0.18, 0]), c, 0));
  return [
    ...marco, ...par(piel(miembro([[0.053, 0.121, 0.102, 0.002], [0.074, 0.12, 0.05, 0.002], [0.08, 0.116, -0.004, 0.002]], 5), c, 0)),
    piel(miembro([[-0.009, 0.12, 0.11, 0.0018], [0, 0.123, 0.113, 0.0018], [0.009, 0.12, 0.11, 0.0018]], 5), c, 0),
    ...(sol ? par(piel(en(new THREE.CircleGeometry(0.0225, 20), [0.031, 0.117, 0.1085], [1.05, 0.95, 1], [0, 0.18, 0]), (_x, y) => (y > 0.123 ? '#17161c' : '#3a3644'), 0)) : []),
  ];
}
export type Sombrero = 'gorra' | 'gorro' | 'boina' | 'sombrero' | 'galera' | 'paja' | 'campana' | 'panuelo' | 'vincha' | 'flores' | 'visera';
const NO_TAPAN: readonly Sombrero[] = ['vincha', 'flores'];

/** Aros y anteojos, a quien le tocan. `detras`: además algo de pelo que asoma por la espalda, si lo que lleva puesto no lo tapa. */
export function detalles(p: Personaje, detras = false): G[] {
  // Quien manda en una ciudad se ve siempre igual, y en Tinta no hay oro ni colores.
  if (p.id === 'custodia' || p.bioma === 'tinta') return [];
  const azar = suerte(p, 'detalles'), suave = esSuave(p), l: G[] = [], [a, b, c, d] = [azar(), azar(), azar(), azar()] as [number, number, number, number];
  if (suave && !p.nino && a < 0.5) l.push(...(a < 0.25 ? par(piel(en(esfera(0.0075, 8), [0.0855, 0.066, 0.004]), b < 0.5 ? ORO : PLATA, 0)) : par(pieza(new THREE.TorusGeometry(0.011, 0.0028, 6, 14), b < 0.5 ? ORO : PLATA, [0.0865, 0.056, 0.003], [1, 1, 1], [0, Math.PI / 2, 0]))));
  if (c < (canas(p.pelo) ? 0.45 : 0.13)) l.push(...lentes(una(['#3a2c26', '#8c2f2a', '#54585f', '#a8803a'], () => d), false));
  if (detras && suave) l.push(...(d < 0.25 ? [espiga(p.pelo)] : d < 0.45 ? [cola(p.pelo).translate(0, -0.075, 0.004)] : d < 0.65 && !p.nino ? trenza(b < 0.5 ? 0.084 : -0.084, 8, p.pelo) : d < 0.8 ? trenzasLargas(p.pelo) : []));
  return l;
}
/** Peinado, sombrero si lleva, y lo que le toque de aros y anteojos. */
export function arreglo(p: Personaje, gorro?: Sombrero, tono: Color = p.ropa): G[] {
  const tapa = !!gorro && !NO_TAPAN.includes(gorro);
  return [...peinar(p.pelo, peinadoDe(p, !!gorro), tapa, p.piel), ...(gorro ? sombrero(gorro, tono) : []), ...detalles(p)];
}
/** Lo que una ciudad le puede sumar a un traje suyo. */
export interface Variante { /** Con `cabeza: 'peinado'`, qué lleva encima. */ gorro?: Sombrero; extra?: Accesorio; tonoExtra?: Color }
/** El traje de alguien: el de su oficio o, si hay más de uno para elegir, el que le tocó. */
export function delRopero<T>(trajes: Readonly<Record<string, T>>, otros: Readonly<Record<string, readonly T[]>>, rol: { id: string; ella?: true }, n: number): T {
  const l = [trajes[rol.id] ?? trajes[rol.ella ? 'vecina' : 'vecino'] ?? trajes.vecino!, ...(otros[rol.id] ?? [])];
  return l[deTexto(`${rol.id}:${n}`) % l.length]!;
}

/* ---- Lo que va encima ---- */
export type Accesorio = 'bufanda' | 'panuelo' | 'chal' | 'bolso' | 'collar' | 'delantal' | 'herramientas';
/** `afuera`: cuánto sobresale lo que lleva abajo; `pollera`: si la caída tiene que ir por encima de una. */
export function accesorio(id: Accesorio, c: Color, afuera = 0.016, pollera = false): G[] {
  switch (id) {
    case 'bufanda': return bufanda(c);
    // Atado al cuello, con la punta adelante.
    case 'panuelo': return [rollo(0.076, 0.016, 1.395, 0.002, c, 1.12, 0.95), piel(paño(7, 10, (u, v) => { const x = (v - 0.5) * 0.15 * (1 - u); return [x, 1.385 - u * 0.11, pecho(x, 1.31, afuera + 0.012) + 0.01]; }), (x, y) => (Math.sin(x * 160) * Math.sin(y * 160) > 0.7 ? CLARA : c), 0.06)];
    // Una manta tejida sobre los hombros, cerrada con un broche.
    case 'chal': return [
      completar(piel(paño(11, 60, (u, v) => { const a = v * Math.PI * 2, atras = Math.max(0, -Math.sin(a)), r = 0.088 + 0.155 * u ** 0.72; return [Math.cos(a) * r * 1.3, 1.402 - u * (0.17 + atras * 0.13) + Math.cos(a * 14) * 0.006 * u, Math.sin(a) * (r * 0.84 + afuera * 0.6) - 0.01]; }), (x, y, z) => (Math.sin(Math.atan2(z, x) * 22) > 0.3 && y < 1.26 ? mas(c, 0.72) : c), 0.1), 'lana'),
      pieza(torno([[0, 0.01], [0.018, 0.006], [0.02, 0]], 14), ORO, [0, 1.345, 0.118 + afuera * 0.6], [1, 1, 1], [Math.PI / 2, 0, 0]),
    ];
    // Cruzado, con la correa por adelante y por atrás.
    case 'bolso': { const lado = 0.012 + afuera, tapa = mas(c, 0.8); return [
      ...[1, -1].map((s) => pieza(tubo([[-0.105, 1.385 + lado * 0.5, 0], ...[[-0.095, 1.35], [-0.055, 1.28], [-0.005, 1.2], [0.05, 1.11], [0.105, 1.02]].map(([x, y]): Tres => [x!, y!, s * pecho(x!, y!, lado)]), [0.172, 0.93, s * 0.035]] as Tres[], 0.009, 1, 26, 6), tapa, [0, 0, 0])),
      piel(en(esfera(0.08, 14), [0.205, 0.87, 0.012], [0.5, 0.95, 1.05]), (_x, y) => (y > 0.885 ? tapa : c), 0.08), pieza(new THREE.SphereGeometry(0.01, 8, 6), ORO, [0.246, 0.885, 0.014]),
    ]; }
    case 'collar': return vuelta(17, (co, s, _a, i) => (s < -0.35 ? null : pieza(new THREE.SphereGeometry(i % 2 ? 0.0085 : 0.0105, 8, 6), i % 2 ? c : ORO, [co * 0.088, 1.352 - Math.max(0, s) * 0.05, s < 0 ? s * 0.07 : pecho(co * 0.088, 1.33 - s * 0.03, afuera + 0.006) * Math.min(1, 0.55 + s * 0.45)]))).filter((x): x is G => !!x);
    case 'delantal': return [cuelga(estampa(paño(16, 12, (u, v) => { const y = 1.22 - u * 0.58, x = (v - 0.5) * (0.16 + u * 0.12); return [x, y, pollera && y < 0.98 ? pecho(x, 0.98, afuera + 0.014) + (0.98 - y) * 0.3 : y > 0.84 ? pecho(x, y, afuera + 0.014) : pecho(x, 0.84, afuera + 0.014) + (0.84 - y) * 0.18]; }), (x, y) => (y < 0.67 || Math.abs(Math.abs(x) - 0.02) < 0.003 && y < 0.92 && y > 0.8 ? mas(c, 0.78) : c), 0.07)), rollo(0.143 + afuera, 0.007, 1.0, 0, mas(c, 0.78), 1.04, 0.8)];
    case 'herramientas': return [
      rollo(0.146 + afuera, 0.013, 0.965, 0, CUERO, 1.05, 0.8), pieza(new THREE.BoxGeometry(0.04, 0.032, 0.01), ORO, [0, 0.965, 0.13 + afuera]),
      piel(en(esfera(0.05, 10), [-0.14 - afuera, 0.895, 0.055], [0.7, 1.05, 0.9]), CUERO, 0.1), pieza(new THREE.CylinderGeometry(0.008, 0.01, 0.16, 8), '#a8794a', [0.158 + afuera, 0.9, 0.04], [1, 1, 1], [0.1, 0, 0.06]), pieza(new THREE.BoxGeometry(0.026, 0.028, 0.075), CIERRE, [0.153 + afuera, 0.985, 0.045]),
    ];
  }
}

/* ---- El cuerpo ---- */
export interface Arriba { /** El pantalón, si es de una sola pieza con lo de arriba. */ abajo?: Color; ropa: G[]; manga: Color; puno: Color; costura?: Color; corta?: boolean; tela?: Materia; afuera: number; piernas?: G[] }
const solapas = (c: Color, afuera: number): G[] => par(piel(paño(8, 3, (u, v) => { const y = 1.17 + u * 0.21, x = 0.006 + u * 0.055 + v * 0.052 * Math.sin(Math.PI * (0.2 + u * 0.6)); return [x, y, pecho(x, y, afuera + 0.006)]; }), mas(c, 0.78), 0.06));
/** Abierto adelante en V: se ve lo de abajo hasta el primer botón. */
const abierto = (c: Color, abajo: Color): Tono => (x, y, z) => (z > 0.03 && y > 1.15 && Math.abs(x) < (y - 1.15) * 0.3 + 0.004 ? abajo : z > 0.03 && Math.abs(x) < 0.004 && y < 1.15 ? mas(c, 0.6) : c);
/** Lo que cambia quien juega: el segundo color, el estampado (`pinta`, que también recibe si es una falda) y con qué nombre se guarda ese corte. */
export interface AGusto { segundo?: Color | undefined; clave?: string; pinta?: (t: Tono, falda: boolean) => Tono }
/** Una tira que sube por el pecho hasta `adelante`, pasa por el hombro y baja por la espalda hasta `atras`. */
const breteles = (x0: number, ancho: number, adelante: number, atras: number, fuera: number): G => paño(26, 2, (u, v) => {
  const x = x0 + (v - 0.5) * ancho, t = Math.max(-1, Math.min(1, (u - 0.5) / 0.09)), lado = u < 0.5 ? 1 : -1;
  if (Math.abs(t) < 1) return [x, 1.35 + Math.cos((t * Math.PI) / 2) * 0.062, -t * pecho(x, 1.35, fuera)];
  const y = 1.35 - ((Math.abs(u - 0.5) - 0.09) / 0.41) * (1.35 - (lado > 0 ? adelante : atras));
  return [x, y, lado * pecho(x, y, fuera)];
});

/** `metida`: la camisa va por adentro del pantalón, que es de color `otro`. */
export function arriba(id: string, c: Color, otro: Color = '#6d4a38', metida = false, { segundo, clave = '', pinta = (t) => t }: AGusto = {}): Arriba {
  const claro = segundo ?? CLARA, prenda = (tono: Tono, afuera: number) => delTronco(pinta(tono, false), afuera, 0, `${id}:${metida}${clave}`), cuello = (tono: Color, a = 0.012) => rollo(0.066, a, 1.4, -0.004, tono, 1.1, 1);
  switch (id) {
    case 'remera': return { ropa: [prenda((_x, y) => (y < 0.855 ? mas(c, 0.86) : c), 0.004), cuello(mas(c, 0.86), 0.007)], manga: c, puno: c, corta: true, afuera: 0.004 };
    case 'rayas': return { ropa: [prenda((_x, y) => ((y * 21) % 1 < 0.5 ? c : claro), 0.004), cuello(c, 0.007)], manga: c, puno: c, corta: true, afuera: 0.004 };
    case 'buzo': return { tela: 'lana', ropa: [prenda((_x, y) => (y < 0.89 ? mas(c, 0.7) : c), 0.017), cuello(mas(c, 0.8), 0.018)], manga: c, puno: mas(c, 0.7), costura: mas(c, 0.86), afuera: 0.017 };
    case 'chaleco': return { ropa: [prenda(abierto(c, claro), 0.01), ...[0.94, 1.01, 1.08, 1.14].map((y) => boton(y, pecho(0.014, y, 0.012), 0.014)), cuello(claro)], manga: claro, puno: '#fbf6ea', afuera: 0.01 };
    case 'campera': return { tela: 'cuero', ropa: [
      prenda((x, y, z) => (z > 0.03 && y > 1.24 && Math.abs(x) < (y - 1.24) * 0.32 ? claro : z > 0.03 && Math.abs(x) < 0.0045 ? CIERRE : y < 0.9 ? mas(c, 0.7) : c), 0.018), ...solapas(c, 0.02), cuello(mas(c, 0.8), 0.016),
      ...par(piel(paño(3, 6, (u, v) => { const x = 0.05 + v * 0.065, y = 1.21 + u * 0.006 + v * 0.012; return [x, y, pecho(x, y, 0.021)]; }), CIERRE, 0)),
    ], manga: c, puno: mas(c, 0.7), costura: CIERRE, afuera: 0.018 };
    case 'saco': return { tela: 'lino', ropa: [prenda(abierto(c, claro), 0.016), ...solapas(c, 0.017), cuello(claro), ...[1.02, 1.12].map((y) => boton(y, pecho(0.012, y, 0.018), 0.012)), pieza(new THREE.BoxGeometry(0.036, 0.018, 0.004), claro, [0.078, 1.235, pecho(0.078, 1.235, 0.019)], [1, 1, 1], [0, 0.45, 0.12])], manga: c, puno: claro, costura: ORO, afuera: 0.017 };
    case 'tapado': return { tela: 'lana', ropa: [
      prenda(abierto(c, claro), 0.02), ...solapas(c, 0.022), rollo(0.078, 0.022, 1.392, -0.006, mas(c, 0.6), 1.2, 1),
      pieza(new THREE.TorusGeometry(0.163, 0.014, 8, 30), mas(c, 0.55), [0, 0.99, 0], [1.02, 0.77, 1.6], [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.018, 0.005, 6, 14), ORO, [0, 0.99, 0.136]),
    ], manga: c, puno: mas(c, 0.6), costura: ORO, afuera: 0.021, piernas: [estampa(en(falda(0.168, 0.222, 0.52, 9), [0, 0.99, 0]), pinta(c, true), 0.07)] };
    // A cuadros: dos franjas que se cruzan, más oscuras donde se tapan.
    case 'cuadros': return { ropa: [prenda((x, y, z) => { const k = +(Math.sin(Math.atan2(x, z) * 11) > 0.1) + +((y * 11) % 1 < 0.45); return z > 0.03 && Math.abs(x) < 0.006 ? mas(c, 0.5) : [claro, c, mas(c, 0.62)][k]!; }, 0.01), cuello(c), ...[1.0, 1.09, 1.18, 1.27].map((y) => boton(y, pecho(0, y, 0.012)))], manga: c, puno: mas(c, 0.62), afuera: 0.01 };
    // Tejido, con una guarda en los hombros y otra abajo.
    case 'guardas': return { tela: 'lana', ropa: [prenda((x, y, z) => { const a = Math.atan2(x, z), diente = Math.sin(a * 15 + 0.1) > 0; return y < 0.875 ? mas(c, 0.7) : Math.abs(y - 1.29) < 0.01 || Math.abs(y - 1.19) < 0.01 || Math.abs(y - 0.93) < 0.011 ? claro : y > 1.2 && y < 1.28 ? (diente === y > 1.24 ? claro : mas(c, 0.6)) : c; }, 0.016), cuello(claro, 0.017)], manga: c, puno: claro, afuera: 0.016 };
    // De punto, abierto, con lo de abajo a la vista.
    case 'cardigan': return { tela: 'lana', ropa: [prenda((x, y, z) => { const d = Math.abs(Math.atan2(x, z)); return d < 0.27 ? claro : d < 0.38 ? mas(c, 0.72) : y < 0.875 ? mas(c, 0.72) : c; }, 0.017), cuello(claro, 0.009), ...[0.95, 1.03, 1.11].map((y) => boton(y, pecho(0.05, y, 0.018), 0.05))], manga: c, puno: mas(c, 0.72), afuera: 0.017 };
    // Una manta con rayas y flecos, que cae en punta adelante y atrás.
    case 'poncho': return { tela: 'lana', afuera: 0.03, manga: claro, puno: claro, ropa: [
      prenda(claro, 0.006), cuello(mas(c, 0.7), 0.016),
      ...[1, -1].map((s) => estampa(paño(18, 64, (u, v) => { const a = s * v * Math.PI * 2, punta = Math.sin(a) ** 2, r = 0.076 + (0.165 - punta * 0.02) * u ** 0.62, w = s > 0 ? 0 : 0.004; return [Math.cos(a) * (r - w) * 1.16, 1.405 - u * (0.17 + punta * 0.25) - (u > 0.97 ? Math.abs(Math.sin(a * 30)) * 0.012 : 0), Math.sin(a) * ((r - w) * 0.86) - 0.006]; }), (x, y, z) => { const q = 1.405 - y, a = Math.atan2(z, x), t = q / (0.17 + Math.sin(a) ** 2 * 0.25); return t > 0.95 ? claro : Math.abs(t - 0.82) < 0.05 ? mas(c, 0.55) : Math.abs(t - 0.66) < 0.035 ? claro : Math.abs(t - 0.5) < 0.03 ? mas(c, 0.55) : c; }, 0.09, `poncho${s}`)),
    ] };
    // Con vuelo en los hombros y una guarda de flores bordada.
    case 'blusa': return { tela: 'lino', afuera: 0.012, manga: claro, puno: c, ropa: [
      prenda((x, y, z) => { const a = Math.atan2(x, z); return y > 1.355 || Math.abs(y - 1.205) < 0.01 ? c : y > 1.225 && y < 1.34 && Math.hypot(((a * 3.4) % 1 + 1) % 1 - 0.5, (y - 1.28) * 9) < 0.34 ? c : claro; }, 0.012),
      ...par(piel(en(new THREE.SphereGeometry(0.076, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), [0.172, 1.31, 0], [1, 1, 1], [0, 0, -0.5]), claro, 0.06)), rollo(0.143, 0.02, 0.985, 0, otro, 1.05, 0.8),
    ] };
    case 'tiradores': return { afuera: 0.012, manga: claro, puno: claro, ropa: [
      prenda((x, y, z) => (y < 0.955 ? otro : z > 0.03 && Math.abs(x) < 0.007 ? mas(claro, 0.86) : Math.sin(Math.atan2(x, z) * 16) > 0.8 ? mas(claro, 0.88) : claro), 0.007), cuello(claro), ...[1.06, 1.15, 1.24].map((y) => boton(y, pecho(0, y, 0.009))),
      ...par(piel(breteles(0.07, 0.026, 0.9564, 0.9564, 0.016), c, 0.06)),
    ] };
    // De trabajo, con pechera y bolsillo.
    case 'mameluco': return { abajo: otro, afuera: 0.014, manga: c, puno: mas(c, 0.8), ropa: [
      prenda((_x, y) => (y < 1.02 ? otro : c), 0.005), cuello(mas(c, 0.86), 0.008), estampa(paño(8, 10, (u, v) => { const x = (v - 0.5) * 0.2; return [x, 1.0 + u * 0.24, 0.135 - x * x * 1.6]; }), (x, y) => (Math.abs(x) > 0.093 || y > 1.23 ? mas(otro, 1.35) : otro), 0.08), estampa(paño(4, 6, (u, v) => { const x = (v - 0.5) * 0.095; return [x, 1.1 + u * 0.08, 0.139 - x * x * 1.6]; }), (_x, y) => (y > 1.165 ? mas(otro, 1.35) : mas(otro, 1.14)), 0.08),
      ...par(piel(breteles(0.082, 0.034, 1.215, 1.0, 0.017), mas(otro, 0.86), 0.08)), ...par(boton(1.215, 0.131, 0.082)),
    ] };
    // Hasta la rodilla, de lino, con cinto y tajos.
    case 'tunica': return { tela: 'lino', afuera: 0.013, manga: c, puno: otro, costura: otro, ropa: [
      prenda((x, y, z) => (z > 0 && y > 1.22 && Math.abs(x) < 0.007 + (y - 1.22) * 0.3 ? claro : y > 1.35 || (z > 0 && y > 1.2 && Math.abs(x) < 0.02 + (y - 1.22) * 0.3) ? otro : c), 0.013), rollo(0.147, 0.013, 0.985, 0, CUERO, 1.05, 0.8), pieza(new THREE.TorusGeometry(0.017, 0.005, 6, 14), ORO, [0, 0.985, 0.136]),
    ], piernas: [estampa(en(falda(0.156, 0.21, 0.42, 7), [0, 0.96, 0]), pinta((_x, y) => (y < 0.575 ? otro : c), true), 0.07)] };
    // Con cuello, dos botones y ribete del segundo color.
    case 'chomba': return { ropa: [prenda((x, y, z) => (z > 0.03 && y > 1.25 && Math.abs(x) < 0.013 ? claro : y < 0.858 ? claro : c), 0.005), ...par(piel(paño(5, 9, (u, v) => { const a = 0.06 + v * 1.5, r = 0.07 + u * 0.036, x = Math.sin(a) * r * 1.1, y = 1.4 - u * 0.036; return [x, y, Math.max(Math.cos(a) * r, a < 0.9 ? pecho(x, y, 0.011) : 0)]; }), claro, 0.04)), ...[1.275, 1.315].map((y) => boton(y, pecho(0, y, 0.008)))], manga: c, puno: claro, corta: true, afuera: 0.005 };
    // Con capucha caída, cordones y bolsillo de adelante.
    case 'canguro': return { tela: 'algodon', ropa: [
      prenda((_x, y) => (y < 0.89 ? mas(c, 0.72) : c), 0.017), piel(en(new THREE.TorusGeometry(0.073, 0.024, 12, 34), [0, 1.392, -0.014], [1.2, 1.1, 1], [Math.PI / 2 + 0.22, 0, 0]), c, 0.05), piel(en(esfera(0.098, 18), [0, 1.335, -0.115], [1.12, 0.82, 0.56], [0.35, 0, 0]), c, 0.05), piel(en(esfera(0.07, 14), [0, 1.392, -0.105], [1.05, 0.34, 0.62], [0.3, 0, 0]), claro, 0.05),
      piel(paño(8, 12, (u, v) => { const y = 0.925 + u * 0.115, x = (v - 0.5) * (0.21 - Math.max(0, u - 0.35) * 0.11); return [x, y, pecho(x, y, 0.026 - (Math.abs(v - 0.5) > 0.45 ? 0.006 : 0))]; }), mas(c, 0.82), 0.05),
      ...par(piel(miembro([[0.026, 1.372, pecho(0.026, 1.372, 0.032), 0.0032], [0.03, 1.3, pecho(0.03, 1.3, 0.024), 0.0032], [0.031, 1.215, pecho(0.031, 1.215, 0.023), 0.0032], [0.031, 1.2, pecho(0.031, 1.2, 0.023), 0.0055]], 6, 14), claro, 0)),
    ], manga: c, puno: mas(c, 0.72), costura: claro, afuera: 0.017 };
    // Entero, con cuello claro, lazo a la cintura y dos franjas abajo.
    case 'vestido': return { afuera: 0.011, manga: c, puno: claro, ropa: [
      prenda((x, y) => (Math.sin(x * 95) * Math.sin(y * 95) > 0.86 ? claro : c), 0.011), ...par(piel(paño(5, 10, (u, v) => { const a = v * 1.35, r = 0.07 + u * 0.05, x = Math.sin(a) * r * 1.1, y = 1.395 - u * 0.045; return [x, y, Math.max(Math.cos(a) * r, a < 0.9 ? pecho(x, y, 0.016) : 0)]; }), claro, 0.04)), rollo(0.146, 0.016, 0.99, 0, mas(c, 0.55), 1.04, 0.8), piel(en(esfera(0.02, 9), [0, 0.99, -0.135]), mas(c, 0.55), 0.06),
      ...[-1, 1].map((k) => piel(paño(6, 5, (u, v) => [k * (0.008 + u * 0.085), 0.99 + (v - 0.5) * 0.08 * Math.sin(0.4 + u * 2.4), -0.132 - Math.sin(u * Math.PI) * 0.035]), mas(c, 0.55), 0.06)),
    ], piernas: [estampa(en(falda(0.15, 0.262, 0.6, 12), [0, 0.96, 0]), pinta((_x, y) => (y < 0.39 ? claro : y < 0.51 && y > 0.45 ? mas(c, 0.55) : c), true), 0.07)] };
    // La camisa de siempre, con puños de cuero.
    default: return { ropa: [prenda((_x, y, z) => (metida && y < 0.945 ? otro : y < 0.9 ? mas(c, 0.75) : z > 0.03 && Math.abs(_x) < 0.012 ? mas(c, 0.86) : c), 0.006), cuello(mas(c, 1.12)), ...[1.0, 1.09, 1.18, 1.27].map((y) => boton(y, pecho(0, y, 0.008))), pieza(new THREE.TorusGeometry(0.152, 0.012, 8, 30), '#4b3226', [0, 0.95, 0], [1.02, 0.77, 1.6], [Math.PI / 2, 0, 0])], manga: c, puno: '#8a6a48', costura: '#d9c79c', afuera: 0.006 };
  }
}
export function abajo(id: string, c: Color, tez: Color, pie: { color: Color; alta: number }): G[] {
  const { color, alta } = pie;
  if (id === 'corto') return pantalon((y) => (y > 0.5 ? c : tez), color, alta);
  if (id === 'pollera') return [estampa(en(falda(0.15, 0.24, 0.46, 13), [0, 0.95, 0]), (_x, y) => (y < 0.52 ? mas(c, 0.75) : c), 0.07), ...pantalon((y) => (y > 0.7 ? c : tez), color, alta)];
  // La larga llega al tobillo, con una franja cerca del ruedo.
  if (id === 'larga') return [estampa(en(falda(0.15, 0.265, 0.72, 12), [0, 0.95, 0]), (_x, y) => (y < 0.27 ? mas(c, 0.7) : Math.abs(y - 0.34) < 0.014 ? mas(c, 1.4) : c), 0.07), ...pantalon(mas(c, 0.7), color, alta)];
  // Con costura al costado el jean, y con raya planchada el de vestir.
  return pantalon(id === 'jean' ? (y) => (y > 0.86 || Math.abs(y - alta - 0.02) < 0.012 ? mas(c, 1.3) : c) : c, color, alta);
}

/* ---- La gente de los pueblos ---- */
const TELAS: readonly Color[] = ['#5b6f8c', '#8a4a45', '#6b7d4f', '#b08a45', '#5f4d78', '#3f7470', '#a0603d', '#47566b', '#c9a56a', '#7d8f9c', '#94566e', '#d8cbb0'], OSCURAS: readonly Color[] = ['#43608a', '#4b4a48', '#5a4632', '#3f4a3a', '#38404f', '#6d4a38', '#54404a', '#7a6a52'], CALZADO: readonly { color: Color; alta: number }[] = [{ color: '#4b3226', alta: 0.3 }, { color: '#2a2422', alta: 0.24 }, { color: '#7a4a2a', alta: 0.13 }, { color: '#5c4634', alta: 0.07 }, { color: '#3a2723', alta: 0.38 }];
const ARRIBA_TODOS = ['camisa', 'cuadros', 'rayas', 'buzo', 'guardas', 'chaleco', 'saco', 'campera', 'cardigan', 'poncho', 'tiradores', 'mameluco', 'tapado', 'tunica'] as const, ARRIBA_SUAVES = [...ARRIBA_TODOS, 'blusa', 'blusa', 'vestido', 'vestido', 'cardigan'] as const, ARRIBA_CHICOS = ['camisa', 'cuadros', 'rayas', 'remera', 'buzo', 'guardas', 'tiradores', 'mameluco'] as const;
const GORROS: readonly Sombrero[] = ['gorra', 'gorro', 'boina', 'sombrero', 'paja', 'panuelo', 'visera'], GORROS_SUAVES: readonly Sombrero[] = ['gorro', 'boina', 'sombrero', 'paja', 'campana', 'panuelo', 'vincha', 'flores'], GORROS_CHICOS: readonly Sombrero[] = ['gorra', 'gorro', 'boina', 'paja'];
const ENCIMA: readonly Accesorio[] = ['bufanda', 'panuelo', 'bolso', 'delantal', 'herramientas'], ENCIMA_SUAVES: readonly Accesorio[] = ['bufanda', 'panuelo', 'bolso', 'delantal', 'chal', 'collar'];
/** Lo que tapa todo el torso: encima no va nada. */
const ENTERAS: readonly string[] = ['poncho', 'tapado'];
export interface Conjunto { arriba: string; abajo: 'pantalon' | 'jean' | 'pollera' | 'larga' | 'corto'; gorro: Sombrero | null; encima: Accesorio | null; tonos: { arriba: Color; abajo: Color; gorro: Color; encima: Color }; pie: { color: Color; alta: number }; peinado: Peinado; barba: 'larga' | 'corta' | null }
/** Qué se pone alguien de un pueblo: siempre lo mismo, y difícil que dos coincidan. */
export function conjuntoDe(p: Personaje): Conjunto {
  const azar = suerte(p, 'ropa'), suave = esSuave(p), otro = (l: readonly Color[], no: Color) => una(l.filter((c) => c !== no), azar), arriba = una<string>(p.nino ? ARRIBA_CHICOS : suave ? ARRIBA_SUAVES : ARRIBA_TODOS, azar);
  const abajo = una<Conjunto['abajo']>(p.nino ? (suave ? ['pollera', 'pantalon', 'corto'] : ['corto', 'pantalon', 'jean']) : suave ? ['pantalon', 'jean', 'pollera', 'larga', 'larga'] : ['pantalon', 'pantalon', 'jean'], azar);
  const gorro = azar() < 0.5 ? una(p.nino ? GORROS_CHICOS : suave ? GORROS_SUAVES : GORROS, azar) : null, lleva = azar() < 0.55 && !p.nino ? una(suave ? ENCIMA_SUAVES : ENCIMA, azar) : null, encima = ENTERAS.includes(arriba) ? null : lleva;
  const tono = azar(), tela = otro(TELAS, p.ropa);
  return {
    arriba, abajo, gorro, encima, pie: una(CALZADO, azar), peinado: peinadoDe(p, !!gorro), barba: suave || p.nino || tono > 0.45 ? null : tono < 0.2 ? 'larga' : 'corta',
    tonos: { arriba: p.ropa, abajo: una(OSCURAS, azar), gorro: gorro === 'paja' ? PAJA : tela, encima: encima === 'delantal' ? una([CLARA, '#8a6a45', '#c9b48c'], azar) : encima === 'bolso' ? una([CUERO, '#8a6a45', tela], azar) : otro(TELAS, p.ropa) },
  };
}
export function vestirVecino(p: Personaje): Ropa {
  const q = conjuntoDe(p), s = arriba(q.arriba, q.tonos.arriba, q.tonos.abajo, true), entera = !!s.piernas, pollera = entera || q.abajo === 'pollera' || q.abajo === 'larga', tapa = !!q.gorro && !NO_TAPAN.includes(q.gorro);
  // Con vestido, túnica o tapado va un pantalón; el mameluco ya trae el suyo.
  const piernas = [...(s.piernas ?? []), ...abajo(entera ? 'pantalon' : s.abajo ? 'pantalon' : q.abajo, s.abajo ?? q.tonos.abajo, p.piel, q.pie)];
  for (const g of piernas.slice(-2)) completar(g, 'algodon');
  return {
    tela: s.tela, cabeza: [...peinar(p.pelo, q.peinado, tapa, p.piel), ...(q.barba ? [q.barba === 'corta' ? barbita(p.pelo) : barba(p.pelo, 0.05 + (deTexto(p.nombre) % 5) * 0.015)] : []), ...(q.gorro ? sombrero(q.gorro, q.tonos.gorro) : []), ...detalles(p)],
    ropa: [...s.ropa, ...(q.encima ? accesorio(q.encima, q.tonos.encima, s.afuera, pollera && !s.abajo) : [])], piernas, manga: s.manga, puno: s.puno, ...(s.corta ? { corta: p.piel } : {}),
  };
}
