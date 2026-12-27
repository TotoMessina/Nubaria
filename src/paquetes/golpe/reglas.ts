import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Ciudad, Edificio } from '../ciudades/tipos';
import { adentro, en, TIPOS } from '../propiedades/catalogo';
import { alcanzar, celdaDe } from '../pueblo/caminos';

/** Cómo se entra. `ve` es la parte de la vista de los guardias que queda, y `distrae`, los segundos que miran para otro lado. */
export interface Modo { id: 'sombra' | 'disfraz' | 'cohetes'; nombre: string; cuesta: number; ve: number; distrae: number; dice: string }
export const MODOS: readonly Modo[] = [
  { id: 'sombra', nombre: 'En silencio', cuesta: 0, ve: 1, distrae: 0, dice: 'Agachado y por donde no miran. No cuesta nada, pero hay que tener paciencia.' },
  { id: 'disfraz', nombre: 'Con uniforme', cuesta: 40, ve: 0.5, distrae: 0, dice: 'Vestido de guardia, sólo de cerca se dan cuenta.' },
  { id: 'cohetes', nombre: 'Con cohetes', cuesta: 30, ve: 1, distrae: 40, dice: 'Unos cohetes del otro lado de la ciudad, y por cuarenta segundos no queda casi nadie.' },
];
export const modoDe = (id: string | undefined): Modo => MODOS.find((x) => x.id === id) ?? MODOS[0]!;
/** Lo que piden las ganzúas, o las monedas para comprarlas hechas. */
export const GANZUAS = ['maquinas:lingote-hierro', 2] as const, HECHAS = 20;
/** Monedas por el primer golpe, por cada uno más hasta el quinto, y la parte que se suma si nadie lo vio. */
const PAGA = 220, MAS = 40, HASTA = 5;
export const LIMPIO = 0.4;
/** Días que hay que esperar después de uno que salió bien. */
export const DESCANSO = 3;
export const pagaDe = (hechos: number, limpio: boolean): number => Math.round((PAGA + MAS * Math.min(HASTA, hechos)) * (limpio ? 1 + LIMPIO : 1));
/** Los que cuidan: uno más después del segundo y del cuarto. */
export const cuidan = (hechos: number): number => 2 + Number(hechos >= 2) + Number(hechos >= 4);

/* ---- La vista de los guardias ---- */
/** Metros que ven de pie, media abertura en radianes, y desde dónde oyen a quien no va agachado. */
export const ALCANCE = 9, ABRE = 0.62, OYEN = 2.2;
export const alcanceDe = (agachado: boolean, modo: Modo): number => ALCANCE * (agachado ? 0.6 : 1) * modo.ve;
/** La sospecha va de 0 a 1: de cerca sube en medio segundo, de lejos tarda más, y sola se va. */
export const sospechar = (era: number, lejos: number | null, alcance: number, dt: number): number => Math.max(0, Math.min(1, era + dt * (lejos === null ? -0.3 : 0.5 + 1.5 * (1 - lejos / alcance))));

/* ---- La cerradura ---- */
/** Por cada traba: vueltas por segundo de la aguja y qué tan ancha es la marca, de 0 a 1. */
export const TRABAS = [[0.42, 0.24], [0.55, 0.19], [0.7, 0.15]] as const;
/** Dónde está la aguja, de 0 a 1: va y vuelve. */
export const aguja = (t: number, traba: number): number => { const f = (t * TRABAS[traba]![0]) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };
export const marcaDe = (semilla: number, traba: number): number => { const a = TRABAS[traba]![1] / 2; return a + 0.05 + ((Math.abs(semilla * 7919 + traba * 3571) % 1000) / 1000) * (0.9 - a * 2); };
export const acierta = (t: number, traba: number, marca: number): boolean => Math.abs(aguja(t, traba) - marca) <= TRABAS[traba]![1] / 2;

/* ---- El lugar ---- */
export interface Sitio { ciudad: string; /** El edificio, por su lugar. */ edificio: string; lugar: string; caja: Vec3; /** Hacia dónde mira la caja. */ mira: [number, number]; mirar: Vec3[]; ronda: Vec3[]; adentro: Vec3[]; entrega: Vec3 }
/** Los que ya tienen su propia historia o su gente de noche. */
const NO = ['taberna', 'observatorio', 'memoria', 'abuelo', 'madre', 'anillos', 'salon'];
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Celdas mínimas adentro, y lo hondo que tiene que quedar la caja. */
const AMPLIO = 14, HONDO = 3;

/** Desde dónde se camina por la ciudad. */
export function entradaDe(m: Mundo, c: Ciudad): Vec3 | null {
  const [x, y, z] = c.centro;
  for (const [a, b] of [[2, 0], [0, 2], [-2, 0], [0, -2], [3, 3], [-3, 3], [3, -3], [-3, -3], [5, 0], [0, 5]] as const) { const p = celdaDe(m, [x + a + 0.5, y, z + b + 0.5]); if (p && alcanzar(m, p, 200).lugares.length > 150) return p; }
  return null;
}
/** Dónde está la caja esta vez, y todo lo que hace falta para el golpe. null si en esa ciudad no hay un lugar que sirva. */
export function armarSitio(m: Mundo, c: Ciudad, mio: (p: Vec3) => boolean, azar: () => number): Sitio | null {
  const inicio = entradaDe(m, c);
  if (!inicio) return null;
  const pies = alcanzar(m, inicio, 30000).lugares, ocupados = [...Object.values(c.lugares).flat(), ...c.camas], van = c.edificios.filter((e) => !NO.includes(e.plano)).map((e) => [azar(), e] as const).sort((a, b) => a[0] - b[0]).map(([, e]) => e);
  // Primero, uno donde esté todo cómodo; en una ciudad chica o con galerías, el que haya.
  for (const justo of [false, true]) for (const e of van) { const s = sitioEn(m, c, e, pies, ocupados, mio, justo); if (s) return s; }
  return null;
}
function sitioEn(m: Mundo, c: Ciudad, e: Edificio, pies: readonly Vec3[], ocupados: readonly Vec3[], mio: (p: Vec3) => boolean, justo: boolean): Sitio | null {
  const cerca = justo ? 0.9 : 1.5, dentro = pies.filter((p) => adentro(e, p)), puerta = en(e, 0, 1, -1), tipo = TIPOS[c.cultura]?.[e.plano], umbral = pies.filter((p) => !adentro(e, p) && plano(p, puerta) < 1.5 && Math.abs(p[1] - puerta[1]) <= 1)[0];
  if (dentro.length < AMPLIO || !umbral || dentro.some(mio)) return null;
  // La caja va en el rincón más hondo, contra una pared, donde no corte el paso.
  const suyas = new Set(dentro.map(String)), a = alcanzar(m, umbral, 1500), rincones = a.lugares.filter((p) => suyas.has(String(p)) && plano(p, e.pos) >= HONDO && !ocupados.some((o) => plano(o, p) < cerca && Math.abs(o[1] - p[1]) < 2)).reverse();
  for (const caja of rincones) {
    const de = a.ruta(caja).at(-2), solo = alcanzar(m, umbral, 1500, undefined, (x, y, z) => x === caja[0] && y === caja[1] && z === caja[2]).lugares.length;
    if (!de || de[1] !== caja[1] || solo < a.lugares.length - 1) continue;
    const afuera = pies.filter((p) => !adentro(e, p)), medio = en(e, 0, 1, e.fondo / 2), vueltas = (n: number, desde: number, hasta: number, corre: number): Vec3[] => Array.from({ length: n }, (_, i) => {
      const g = corre + (i / n) * Math.PI * 2;
      return afuera.filter((p) => { const d = plano(p, medio); return d > desde && d < hasta && Math.abs(p[1] - e.pos[1]) < 4; }).map((p) => { const x = Math.atan2(p[2] - medio[2], p[0] - medio[0]) - g; return [Math.abs(Math.atan2(Math.sin(x), Math.cos(x))), p] as const; }).sort((p, q) => p[0] - q[0])[0];
    }).filter((p): p is readonly [number, Vec3] => !!p && p[0] < (justo ? 1.6 : 0.7)).map(([, p]) => p).filter((p, i, l) => l.indexOf(p) === i);
    const radio = Math.max(e.ancho, e.fondo) / 2, ronda = vueltas(6, radio + 1.5, radio + (justo ? 14 : 7), 0.3), mirar = vueltas(3, radio + 1, radio + (justo ? 14 : 9), Math.atan2(puerta[2] - medio[2], puerta[0] - medio[0])).filter((p, i, l) => l.findIndex((q) => plano(q, p) < 3) === i);
    const lejos = afuera.filter((p) => { const d = plano(p, e.pos); return d > 24 && d < 55; }).sort((p, q) => Math.abs(plano(p, e.pos) - 38) - Math.abs(plano(q, e.pos) - 38))[0];
    if (ronda.length < 3 || mirar.length < 2 || !lejos) continue;
    return { ciudad: c.clave, edificio: e.pos.join(), lugar: tipo?.clase === 'negocio' ? tipo.nombre : 'una casa', caja, mira: [de[0] - caja[0], de[2] - caja[2]], mirar, ronda, adentro: [umbral, de], entrega: lejos };
  }
  return null;
}

export type Etapa = 'plan' | 'lista' | 'huida';
export interface Plan { sitio: Sitio; etapa: Etapa; modo?: Modo['id']; ganzuas: boolean; /** Lo que ya se miró del lugar. */ visto: number[]; /** Si la guardia lo descubrió esta noche. */ sono: boolean }
export interface Guardado { dia: number; hechos: number; /** Desde qué día hay otro. */ desde: number; plan: Plan | null; /** El día del último intento que salió mal. */ mal: number }
export const nuevo = (): Guardado => ({ dia: 0, hechos: 0, desde: 0, plan: null, mal: -9 });
/** Lo que falta para poder salir de noche. */
export const falta = (p: Plan): string[] => [p.visto.length < p.sitio.mirar.length ? 'mirar el lugar' : '', p.ganzuas ? '' : 'conseguir ganzúas', p.modo ? '' : 'elegir cómo entrar'].filter(Boolean);
