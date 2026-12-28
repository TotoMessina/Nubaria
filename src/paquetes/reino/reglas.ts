import type { Columna } from './castillo';
import type { Juego } from '../../motor/juego';
import type { Color, Vec3 } from '../../motor/tipos';

/* ---- Rangos ---- */
export const RANGOS = [
  { nombre: 'Forastero', trae: '' },
  { nombre: 'Escudero', trae: 'Ya podés correr justas, y la Corona te da una lanza' },
  { nombre: 'Caballero', trae: 'La Corona te da un caballo y un silbato para llamarlo' },
  { nombre: 'Señor de tus tierras', trae: 'Tu castillo tiene guardia propia y junta un tributo todos los días' },
] as const;
export type Rango = 0 | 1 | 2 | 3;
export const DISCIPLINAS = ['arco', 'espada', 'justa'] as const;
export type Disciplina = (typeof DISCIPLINAS)[number];
export const NOMBRE: Readonly<Record<Disciplina, string>> = { arco: 'Tiro con arco', espada: 'Combate con espada', justa: 'Justa a caballo' };

export interface Guardado {
  rango: Rango;
  /** Cuál de los `BLASONES`. */
  blason: number;
  monstruos: number;
  /** Armas forjadas que salieron bien templadas o mejor. */
  buenas: number;
  /** Rivales vencidos en cada disciplina, de 0 a 3. */
  ganados: Record<Disciplina, number>;
  /** Disciplinas en las que hoy ya se cobró. */
  hoy: Disciplina[];
  /** El mejor castillo que se tuvo, de 0 a 3. */
  castillo: number;
  caballo: { pos: [number, number, number]; quieto: boolean } | null;
  /** De dónde se salió para una justa: si se cierra el juego en el medio, se vuelve ahí. */
  vuelta?: [number, number, number];
}
export const nuevo = (): Guardado => ({ rango: 0, blason: 0, monstruos: 0, buenas: 0, ganados: { arco: 0, espada: 0, justa: 0 }, hoy: [], castillo: 0, caballo: null });
export const leer = (d: Partial<Guardado> | null | undefined): Guardado => { const n = nuevo(); return { ...n, ...d, ganados: { ...n.ganados, ...d?.ganados } }; };
export const victorias = (g: Guardado): number => DISCIPLINAS.reduce((s, d) => s + g.ganados[d], 0);

export interface Prueba { texto: string; hay: number; de: number }
/** Lo que falta para el rango que sigue. Vacío si ya no hay otro. */
export function pruebas(g: Guardado, conEscudo: boolean): Prueba[] {
  switch (g.rango) {
    case 0: return [{ texto: 'Vencer monstruos', hay: g.monstruos, de: 5 }, { texto: 'Venir con un escudo puesto', hay: Number(conEscudo), de: 1 }, { texto: 'Ganar con el arco o la espada', hay: victorias(g), de: 1 }];
    case 1: return [{ texto: 'Vencer monstruos', hay: g.monstruos, de: 20 }, { texto: 'Forjar un arma bien templada', hay: g.buenas, de: 1 }, { texto: 'Ganar una justa', hay: g.ganados.justa, de: 1 }, { texto: 'Rivales vencidos en los torneos', hay: victorias(g), de: 4 }];
    case 2: return [{ texto: 'Levantar un castillo', hay: Number(g.castillo >= 2), de: 1 }, { texto: 'Rivales vencidos en las justas', hay: g.ganados.justa, de: 2 }, { texto: 'Rivales vencidos en los torneos', hay: victorias(g), de: 7 }];
    default: return [];
  }
}
export const listo = (l: readonly Prueba[]): boolean => l.length > 0 && l.every((p) => p.hay >= p.de);

/** Dos colores y cómo se llaman. */
export const BLASONES: readonly { nombre: string; a: Color; b: Color }[] = [
  { nombre: 'Rojo y oro', a: '#b23a34', b: '#e0b354' }, { nombre: 'Azul y plata', a: '#345a96', b: '#dfe5ea' }, { nombre: 'Verde y crema', a: '#3f7a4c', b: '#efe3c4' }, { nombre: 'Violeta y oro', a: '#6a4a94', b: '#e0b354' }, { nombre: 'Negro y rojo', a: '#33313a', b: '#c8453a' },
];
export const blason = (n: number) => BLASONES[n % BLASONES.length]!;

/* ---- El castillo ---- */
export const NIVELES = [{ desde: 0, nombre: 'En obra' }, { desde: 30, nombre: 'Fortín' }, { desde: 55, nombre: 'Castillo' }, { desde: 80, nombre: 'Gran castillo' }] as const;
/** Lo que se cuenta de lo construido. */
export interface Medidas { /** Piso del salón. */ piso: number; /** Qué parte del horizonte tapa la muralla, de 0 a 1. */ cerco: number; torres: number; almenas: number; pendones: number; luces: number }
export type Parte = 'salon' | 'muralla' | 'torres' | 'detalles';
export const PARTES: Readonly<Record<Parte, { nombre: string; tope: number }>> = { salon: { nombre: 'Salón', tope: 25 }, muralla: { nombre: 'Muralla', tope: 35 }, torres: { nombre: 'Torres', tope: 25 }, detalles: { nombre: 'Detalles', tope: 15 } };
const PISO = 40, CERCO = 0.88, TORRES = 4, ALMENAS = 12, PENDONES = 4, LUCES = 6;
const parte = (hay: number, de: number, tope: number) => Math.round(Math.min(1, hay / de) * tope);
export interface Nota { partes: Record<Parte, number>; total: number; nivel: number }
export function puntuar(m: Medidas): Nota {
  const partes = { salon: parte(m.piso, PISO, 25), muralla: parte(m.cerco, CERCO, 35), torres: parte(m.torres, TORRES, 25), detalles: parte(m.almenas, ALMENAS, 5) + parte(m.pendones, PENDONES, 5) + parte(m.luces, LUCES, 5) };
  const total = partes.salon + partes.muralla + partes.torres + partes.detalles;
  return { partes, total, nivel: NIVELES.reduce((n, x, i) => (total >= x.desde ? i : n), 0) };
}
/** Lo que más puntos daría ahora. */
export function consejo(m: Medidas): string {
  const { partes: p } = puntuar(m), falta = (Object.keys(PARTES) as Parte[]).sort((a, b) => PARTES[b].tope - p[b] - (PARTES[a].tope - p[a]))[0]!;
  if (p[falta] >= PARTES[falta].tope) return '';
  if (falta === 'salon') return `un salón más grande: tiene ${m.piso} de piso y con ${PISO} está completo`;
  if (falta === 'muralla') return m.cerco ? `cerrar la muralla: por ahora rodea el ${Math.round(m.cerco * 100)} %. Para la entrada se puede dejar un hueco` : 'una muralla alrededor, de 3 bloques de alto o más, separada del salón';
  if (falta === 'torres') return `torres de 7 bloques de alto o más, separadas entre sí: hay ${m.torres} de ${TORRES}`;
  return m.almenas < ALMENAS ? 'almenas: un bloque sí y uno no arriba de la muralla' : m.pendones < PENDONES ? `pendones con tus colores: hay ${m.pendones} de ${PENDONES}` : `más lámparas: hay ${m.luces} de ${LUCES}`;
}
/** Monedas por día según el nivel, días que se juntan y guardias. */
export const TRIBUTO = [0, 8, 16, 26] as const, JUNTA = 5, GUARDIAS = [0, 1, 2, 4] as const;
export const cobrar = (caja: number, nivel: number): number => Math.max(caja, Math.min(caja + TRIBUTO[nivel]!, TRIBUTO[nivel]! * JUNTA));

/** Lo que comparte con otros paquetes, en `juego.datos.reino`. */
export interface ReinoVivo { readonly rango: Rango; readonly trono: Vec3 | null; /** El del castillo, de 0 a 3. */ readonly nivel: number; /** Las celdas de adentro del salón, si se lo miró. */ readonly salon: ReadonlySet<number> | null; /** La muralla y las torres, como se las vio la última vez. */ readonly muro: readonly Columna[]; /** Lo que hay juntado, con el impuesto de la gente. */ readonly caja: number; /** Saca monedas de lo juntado. */ quitar(n: number): void }
export const reinoDe = (j: Juego): ReinoVivo | undefined => j.datos.reino as ReinoVivo | undefined;

/* ---- Los torneos ---- */
export type Nivel = 0 | 1 | 2;
export const nivelDe = (ganados: number): Nivel => Math.max(0, Math.min(2, Math.floor(ganados) || 0)) as Nivel;
export const RIVALES: Readonly<Record<Disciplina, readonly [string, string, string]>> = { arco: ['Junco', 'Milana', 'Ojo de Halcón'], espada: ['Bruno el Nuevo', 'Dama Celia', 'Maese Roque'], justa: ['Tobías Barrilete', 'Dama Aurelia', 'el Caballero Gris'] };
/** Lo que paga cada nivel, una vez por día y por disciplina. */
export const PAGA = [15, 25, 40] as const;

/** Tiro: blancos por ronda, segundos para cada uno, los que hay que acertar, y cómo son. */
export const BLANCOS = 10;
export const TIRO: readonly { acertar: number; dura: number; radio: number; mueve: number; lejos: readonly [number, number] }[] = [
  { acertar: 5, dura: 7, radio: 0.75, mueve: 0, lejos: [8, 13] }, { acertar: 6, dura: 6, radio: 0.65, mueve: 1.2, lejos: [10, 16] }, { acertar: 7, dura: 5.2, radio: 0.58, mueve: 2.2, lejos: [11, 19] },
];
/** Espada: toques para ganar; segundos entre ataques, de aviso, y qué parte de tus golpes para cuando está en guardia. */
export const TOQUES = 5;
export const ESGRIMA: readonly { cada: number; avisa: number; camina: number; para: number }[] = [{ cada: 2.4, avisa: 0.8, camina: 2, para: 0.15 }, { cada: 1.9, avisa: 0.65, camina: 2.7, para: 0.5 }, { cada: 1.5, avisa: 0.5, camina: 3.4, para: 0.8 }];
/** Justa: chances del rival de pegar de lleno y de rozar, y metros que se mueve su escudo. */
export const PASADAS = 3;
export const JUSTA: readonly { lleno: number; roce: number; mueve: number }[] = [{ lleno: 0.1, roce: 0.4, mueve: 0.12 }, { lleno: 0.25, roce: 0.45, mueve: 0.26 }, { lleno: 0.4, roce: 0.45, mueve: 0.4 }];
/** Grados de error con los que se pega de lleno y con los que se roza. */
const LLENO = 2.6, ROCE = 6.5;
export const punteria = (grados: number): 0 | 1 | 2 => (grados <= LLENO ? 2 : grados <= ROCE ? 1 : 0);
/** Lo que saca el rival. Con el escudo bien puesto, un grado menos. */
export const respuesta = (n: Nivel, cubierto: boolean, azar: number): 0 | 1 | 2 => { const f = JUSTA[n]!, p = azar < f.lleno ? 2 : azar < f.lleno + f.roce ? 1 : 0; return Math.max(0, p - Number(cubierto)) as 0 | 1 | 2; };
/** Segundos antes del choque en los que hay que levantar el escudo: antes, el brazo se cansa. */
export const ALZA = 1.2;
export type Final = 'gano' | 'perdio' | 'nada';
/** Cómo terminó, o null si hay que seguir. Si empatan, se corre otra. */
export const veredicto = (pasadas: number, mios: number, suyos: number): 'gano' | 'perdio' | null => (pasadas < PASADAS || mios === suyos ? null : mios > suyos ? 'gano' : 'perdio');
