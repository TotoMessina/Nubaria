import { crearAzar } from '../../motor/azar';
import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Isla, Vec3 } from '../../motor/tipos';
import { epoca } from '../fauna/epoca';
import { claro, apoyar } from '../fauna/lugares';
import type { Especie as Cuerpo } from '../fauna/suelo';

export type Especie = 'vacas' | 'ovejas' | 'cabras';
export const ESPECIES: readonly Especie[] = ['vacas', 'ovejas', 'cabras'];
/** Segundos que tarda en crecer una cría, y qué parte adelanta cada comida. */
export const CRECE = 420, ADELANTA = 0.15;
/** Segundos que esperan pareja, de descanso entre crías y que dura bien comida, y metros a los que se encuentran. */
export const BUSCA = 45, DESCANSA = 180, CONTENTA = 300, SE_VEN = 10;
/** Cuántas propias puede haber de cada especie: cada una se dibuja aparte. */
export const TOPE = 12;
/** Lo más que puede rendir un animal. */
export const MEJOR = 5;
/** Probabilidad de que una cría salga del color raro, y de que rinda uno más o uno menos que sus padres. */
const RARA = 0.06, MEJORA = 0.3, EMPEORA = 0.1;

/** El último color de cada lista es raro: no hay silvestres así, sólo nace de vez en cuando. */
export const COLORES: Record<Especie, readonly string[]> = {
  vacas: ['blanca y negra', 'marrón', 'colorada', 'negra', 'dorada'],
  ovejas: ['blanca', 'gris', 'marrón', 'negra', 'rosa'],
  cabras: ['blanca', 'canela', 'gris', 'negra', 'dorada'],
};
/** Lo que da una oveja de cada color. */
export const LANAS = ['base:nubita', 'granja:lana-gris', 'granja:lana-marron', 'granja:lana-negra', 'granja:lana-rosa'] as const;
export const LECHE = 'granja:leche';
/** Segundos entre una vez y otra que se puede ordeñar o esquilar, sin mejoras. */
const CADA: Record<Especie, number> = { vacas: 240, ovejas: 300, cabras: 200 };

const quieta = { susto: [0, 0, 0] as const };
export const CUERPOS: Record<Especie, Cuerpo> = {
  vacas: { ...quieta, medio: 0.42, alto: 1.2, pasea: 0.7, corre: 3.6, ronda: 6 },
  ovejas: { ...quieta, medio: 0.32, alto: 0.85, pasea: 0.8, corre: 4, ronda: 6 },
  cabras: { ...quieta, medio: 0.28, alto: 0.9, pasea: 1.1, corre: 5, ronda: 7 },
};
const VACA = new Set(['jardin:trigo', 'jardin:maiz']), OVEJA = new Set(['jardin:trigo', 'jardin:nabo', 'jardin:soplo']);
/** Las cabras comen casi cualquier cosa. */
const CABRA = new Set(['trigo', 'maiz', 'nabo', 'soplo', 'baya', 'papa', 'calabaza', 'tomate', 'frutilla'].map((id) => `jardin:${id}`).concat('base:fronda'));
export const come: Record<Especie, (id: string) => boolean> = { vacas: (id) => VACA.has(id), ovejas: (id) => OVEJA.has(id), cabras: (id) => CABRA.has(id) };
export const comeAlguna = (id: string): boolean => ESPECIES.some((e) => come[e](id));

export interface Res {
  especie: Especie; color: number; /** 1 es lo común. */ tam: number; /** De 1 a `MEJOR`. */ rinde: number;
  pos: Vec3; /** Donde se queda paseando. */ casa: Vec3; edad: number; descanso: number; busca: number;
  /** Segundos hasta que se la pueda ordeñar o esquilar, y segundos que le quedan de estar bien comida. */
  falta: number; contenta: number;
  mia: boolean;
}
export const esCria = (a: Res) => a.edad < CRECE;
export const lista = (a: Res) => !esCria(a) && a.falta <= 0;
export const cada = (a: Res) => CADA[a.especie] / (0.8 + 0.2 * a.rinde);
export const estrellas = (n: number) => '★'.repeat(n) + '☆'.repeat(MEJOR - n);

/** Hereda el color de uno de los dos, un tamaño intermedio y lo que rinden, a veces un poco más. */
export function criar(a: Res, b: Res, azar: () => number): Res {
  const color = azar() < RARA ? COLORES[a.especie].length - 1 : (azar() < 0.5 ? a : b).color, suerte = azar();
  const rinde = (azar() < 0.5 ? a : b).rinde + (suerte < MEJORA ? 1 : suerte > 1 - EMPEORA ? -1 : 0);
  const pos = a.pos.map((v, i) => (i === 1 ? Math.max(v, b.pos[1]) : (v + b.pos[i]!) / 2)) as Vec3;
  return { especie: a.especie, color, tam: Math.max(0.85, Math.min(1.2, (a.tam + b.tam) / 2 + (azar() - 0.5) * 0.1)), rinde: Math.max(1, Math.min(MEJOR, rinde)), pos, casa: [...a.casa], edad: 0, descanso: 0, busca: 0, falta: 0, contenta: 0, mia: true };
}

export type Comida = { que: 'crece' | 'propia' | 'busca' | 'llena' | 'tope' } | { que: 'nace'; cria: Res };
/** Le da de comer a mano. La primera vez se queda con quien juega; después busca pareja. */
export function alimentar(a: Res, todas: readonly Res[], azar: () => number = Math.random): Comida {
  if (!a.mia) {
    if (cuantas(a.especie, todas) >= TOPE) return { que: 'tope' };
    a.mia = true;
    a.casa = [...a.pos];
    a.contenta = CONTENTA;
    const b = esCria(a) ? undefined : pareja(a, todas);
    if (b && cuantas(a.especie, todas) < TOPE) return juntarse(a, b, azar);
    if (!esCria(a)) a.busca = BUSCA;
    return { que: 'propia' };
  }
  if (esCria(a)) { a.edad += CRECE * ADELANTA; return { que: 'crece' }; }
  if (a.descanso > 0 || a.busca > 0) return { que: 'llena' };
  if (cuantas(a.especie, todas) >= TOPE) return { que: 'tope' };
  a.contenta = CONTENTA;
  const b = pareja(a, todas);
  if (!b) { a.busca = BUSCA; return { que: 'busca' }; }
  return juntarse(a, b, azar);
}
/** Otra de la misma especie que comió hace poco y está cerca. */
const pareja = (a: Res, todas: readonly Res[]) => todas.find((x) => x !== a && x.mia && x.especie === a.especie && !esCria(x) && x.busca > 0 && Math.hypot(...x.pos.map((v, i) => v - a.pos[i]!)) < SE_VEN);
function juntarse(a: Res, b: Res, azar: () => number): Comida {
  for (const x of [a, b]) { x.busca = 0; x.descanso = DESCANSA; }
  return { que: 'nace', cria: criar(a, b, azar) };
}
const cuantas = (e: Especie, todas: readonly Res[]) => todas.filter((x) => x.mia && x.especie === e).length;
/** Lo que come sola del comedero: la mantiene contenta y a las crías las hace crecer. */
export function pastar(a: Res): void { a.contenta = CONTENTA; if (esCria(a)) a.edad += CRECE * ADELANTA; }
/** Pasa el tiempo. Bien comida, da el doble de rápido. Devuelve true justo cuando una cría se hace grande. */
export function pasar(a: Res, dt: number): boolean {
  const cria = esCria(a);
  if (cria) a.edad += dt; else a.falta = Math.max(0, a.falta - dt * (a.contenta > 0 ? 2 : 1));
  a.contenta = Math.max(0, a.contenta - dt);
  a.descanso = Math.max(0, a.descanso - dt * epoca.crias());
  a.busca = Math.max(0, a.busca - dt);
  return cria && !esCria(a);
}
/** Leche o lana, si ya está. Vuelve a empezar la cuenta. */
export function juntar(a: Res): [id: string, cantidad: number] | null {
  if (!lista(a)) return null;
  a.falta = cada(a);
  return a.especie === 'ovejas' ? [LANAS[a.color] ?? LANAS[0], 1 + Math.ceil(a.rinde / 2)] : [LECHE, a.rinde >= 4 ? 2 : 1];
}

/* ---- Dónde hay silvestres ---- */
const VIVEN: Record<Especie, readonly string[]> = { vacas: ['bosque', 'cerezos', 'sabana'], ovejas: ['bosque', 'cerezos', 'escarcha', 'sabana'], cabras: ['escarcha', 'volcan', 'hongos', 'canon'] };
/** Manadas de cada especie por archipiélago, y animales en cada una. */
const MANADAS = 2, JUNTAS = 3;

/** Los animales sueltos de un archipiélago recién conocido. No cambia el mundo: anda también en partidas empezadas. */
export function manadas(m: Mundo, r: Registro, islas: readonly Isla[], semilla: number): Res[] {
  const azar = crearAzar((semilla ^ 0x5ca1ab1e) | 0), todas: Res[] = [], usadas = new Map<Isla, number>();
  for (const especie of ESPECIES) {
    const conSuelo = islas.filter((I) => I.bioma && I.tipo !== 'central'), suyas = conSuelo.filter((I) => VIVEN[especie].includes(I.bioma!.id));
    // Las islas con menos manadas primero, y las más grandes entre ésas.
    const orden = (l: Isla[]) => l.map((I) => ({ I, n: (usadas.get(I) ?? 0) * 100 - I.r + azar() * 12 })).sort((a, b) => a.n - b.n).map(({ I }) => I);
    let hechas = 0;
    for (const I of [...orden(suyas), ...(suyas.length ? [] : orden(conSuelo))]) {
      if (hechas >= MANADAS) break;
      const centro = claro(m, r, I, azar, 0.75, 1) ?? claro(m, r, I, azar, 0.75);
      if (!centro) continue;
      hechas++;
      usadas.set(I, (usadas.get(I) ?? 0) + 1);
      for (let k = 0; k < JUNTAS; k++) {
        const a = k * 2.1 + azar(), p = apoyar(m, [centro[0] + Math.cos(a) * 1.8, centro[1], centro[2] + Math.sin(a) * 1.8]);
        todas.push({
          especie, color: Math.floor(azar() * (COLORES[especie].length - 1)), tam: 0.92 + azar() * 0.16, rinde: azar() < 0.3 ? 2 : 1, pos: p && Math.abs(p[1] - centro[1]) < 2 ? p : [...centro], casa: [...centro],
          edad: CRECE, descanso: 0, busca: 0, falta: 0, contenta: 0, mia: false,
        });
      }
    }
  }
  return todas;
}
