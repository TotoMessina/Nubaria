import type { Juego } from '../../motor/juego';
import type { Color, Dialogo, Vec3 } from '../../motor/tipos';

export const BANDOS = ['corona', 'magos', 'bandada'] as const;
export type Bando = (typeof BANDOS)[number];
export const QUIENES: Readonly<Record<Bando, { nombre: string; /** "con la Corona". */ con: string; voz: string; /** A quién se le lleva algo. */ a: string; color: Color; signo: string; niveles: readonly string[]; trae: readonly string[] }>> = {
  corona: {
    nombre: 'La Corona', con: 'la Corona', voz: 'Heraldo de la Corona', a: 'al heraldo', color: '#e0b354', signo: '♛',
    niveles: ['En los carteles', 'Bajo sospecha', 'Uno más', 'Buen vecino', 'De confianza', 'Amigo de la reina'],
    trae: ['La guardia te reconoce y sale a buscarte, y no te pagan recompensas', 'Mueblerías y tiendas de ropa te cobran más, y no te toman juramento', '', 'Descuentos en ropa y muebles, y te pagan más en el tablero', 'La guardia te perdona una falta chica por día, y cobra la mitad de las multas', 'Los mejores precios, y nadie de los otros bandos se anima a molestarte en la ciudad'],
  },
  magos: {
    nombre: 'Los Candiles', con: 'los Candiles', voz: 'Celsa Candil', a: 'a Celsa Candil', color: '#b9a2f0', signo: '✦',
    niveles: ['Blanco de bromas', 'Mano torpe', 'Sin chispa', 'Aprendiz invitado', 'Amigo de la llama', 'Un candil más'],
    trae: ['Cada tanto alguien te sigue por la ciudad para echarte un hechizo de hipo', 'Lanzar hechizos te cuesta un poco más', '', 'Lanzar hechizos te cuesta un 5 % menos, y te venden sus cosas', 'Las ciudades te enseñan magia con un corazón menos de amistad, y los hechizos cuestan un 10 % menos', 'Los hechizos te cuestan un 15 % menos, y te venden lo que no muestran'],
  },
  bandada: {
    nombre: 'La Bandada', con: 'la Bandada', voz: 'Pía Urraca', a: 'a Pía Urraca', color: '#a98fd0', signo: '✒',
    niveles: ['Marcado', 'Lengua larga', 'Cara nueva', 'Conocido de la casa', 'De la Bandada', 'Mano derecha de Pía'],
    trae: ['Cada tanto te sigue un ratero por la ciudad. Si lo alcanzás, devuelve todo', 'En el taller y en el mercado te cobran más', '', 'Descuentos en vehículos y ofertas del mercado, y la guardia te pierde antes', 'Los golpes pagan más, y es más fácil esconderse', 'Uno de los que cuidan la caja de Grajo es amigo, y mira para otro lado'],
  },
};

/** Desde cuántos puntos vale cada nivel, de −2 a 3. */
const DESDE = [-100, -49, -14, 20, 50, 80] as const;
export const MAX = 100;
export type Nivel = -2 | -1 | 0 | 1 | 2 | 3;
export const nivelDe = (puntos: number): Nivel => (DESDE.reduce((n, d, i) => (puntos >= d ? i : n), 0) - 2) as Nivel;
export const nombreDe = (b: Bando, n: Nivel): string => QUIENES[b].niveles[n + 2]!;
/** Para el medio de una frase: sólo baja la primera letra. */
export const comoDe = (b: Bando, n: Nivel): string => nombreDe(b, n).replace(/^./, (l) => l.toLowerCase());
export const traeDe = (b: Bando, n: Nivel): string => QUIENES[b].trae[n + 2]!;
/** Lo que falta para el nivel que sigue, o null si ya no hay. */
export const siguiente = (puntos: number): number | null => { const d = DESDE[nivelDe(puntos) + 3]; return d === undefined ? null : d; };

/** Qué parte del nivel ya se hizo, de 0 a 1. */
export const parteDe = (puntos: number): number => { const de = DESDE[nivelDe(puntos) + 2]!, a = siguiente(puntos); return a === null ? 1 : (puntos - de) / (a - de); };

/** Parte del precio que se suma o se resta, y del pago por trabajos, según el nivel. */
const PRECIO = [0.2, 0.1, 0, -0.04, -0.08, -0.12] as const, PAGA = [-0.2, -0.1, 0, 0.05, 0.1, 0.15] as const, FULGOR = [1.1, 1.1, 1, 0.95, 0.9, 0.85] as const;
export const precioCon = (n: number, nivel: Nivel): number => (n <= 0 ? n : Math.max(1, Math.round(n * (1 + PRECIO[nivel + 2]!))));
/** Puede ser negativo: es lo que se quedan. */
export const extraCon = (n: number, nivel: Nivel): number => Math.round(n * PAGA[nivel + 2]!);
export const fulgorCon = (nivel: Nivel): number => FULGOR[nivel + 2]!;
/** Cuánto más rápido se cansa la guardia de buscar. */
export const esconditeCon = (nivel: Nivel): number => 1 + Math.max(0, nivel) * 0.25;

/* ---- Lo que se hace y a quién le importa ---- */
type Cambio = Partial<Record<Bando, number>>;
/** `dice` completa "Todavía nos acordamos de cuando…". Los `unica` cuentan una vez en la vida por cada `dato`. */
export const HECHOS = {
  torneo: { da: { corona: 3 }, dice: 'ganaste en un torneo' },
  rango: { da: { corona: 12, bandada: -4 }, dice: 'juraste ante la reina' },
  jefe: { da: { corona: 6, magos: 3 }, dice: 'bajaste a buscar a un jefe, y volviste' },
  dragon: { da: { corona: 12, magos: 4 }, dice: 'espantaste al dragón' },
  caza: { da: { corona: 3 }, dice: 'cobraste una recompensa' },
  auxilio: { da: { corona: 3 }, dice: 'ayudaste a alguien en un apuro' },
  barrer: { da: { corona: 3 }, dice: 'barriste la plaza sin que te lo repitieran' },
  multa: { da: { corona: 1 }, dice: 'pagaste la multa sin chistar' },
  lio: { da: { corona: -5, bandada: 1 }, dice: 'hubo que llamar a la guardia por vos' },
  escapo: { da: { bandada: 2 }, dice: 'dejaste a la guardia dando vueltas' },
  faro: { da: { magos: 5 }, dice: 'encendiste un faro' },
  magia: { da: { magos: 3 }, dice: 'usaste la varita como se debe' },
  proeza: { da: { magos: 8 }, dice: 'hiciste algo que ningún candil había hecho' },
  susto: { da: { magos: -4 }, dice: 'asustaste a la gente con la varita' },
  limpio: { da: { bandada: 16 }, dice: 'vaciaste la caja de Grajo y nadie vio nada' },
  ruidoso: { da: { bandada: 12, corona: -12 }, dice: 'la caja de Grajo apareció vacía, con media ciudad despierta' },
  justicia: { da: { corona: 3 }, dice: 'hiciste justicia en tus tierras' },
  injusticia: { da: { corona: -2 }, dice: 'le diste la razón a quien no la tenía' },
  asedio: { da: { corona: 5, bandada: 2 }, dice: 'aguantaste un asedio en tu castillo' },
  banquete: { da: { corona: 3 }, dice: 'diste un banquete que todavía se comenta' },
  'mesa-magos': { da: { magos: 4 }, dice: 'sentaste a Celsa a tu mesa' },
  'mesa-bandada': { da: { bandada: 4 }, dice: 'le abriste la puerta grande a Pía' },
  escolta: { da: { corona: 3 }, dice: 'cuidaste una caravana y no faltó un saco' },
  asalto: { da: { corona: -9, bandada: 7 }, dice: 'asaltaste una caravana' },
  apretar: { da: { bandada: -3 }, dice: 'apretás a tu gente con el impuesto' },
  'favor-corona': { da: { corona: 10, bandada: -4 }, dice: 'le hiciste un favor a la Corona' },
  'favor-magos': { da: { magos: 10, corona: -2 }, dice: 'les hiciste un favor a los Candiles' },
  'favor-bandada': { da: { bandada: 10, corona: -4 }, dice: 'le hiciste un favor a la Bandada' },
  dejar: { da: {}, dice: 'dejaste un favor por la mitad' },
} as const satisfies Record<string, { da: Cambio; dice: string }>;
export type Hecho = keyof typeof HECHOS;
/** Lo más que suma por día un mismo hecho a un bando. Los favores no se repiten en el día. */
export const POR_DIA = 10;
/** Lo que pierde quien entrega a otro lo que le confiaron, y lo que gana con quien lo recibe. */
export const TRAICION = -25, TRAE = 14, ABANDONO = -3;

export interface Recuerdo { dice: string; dia: number; puntos: number }
/** Lo que se pidió y todavía no se terminó. */
export interface Favor {
  bando: Bando;
  clase: 'vuelta' | 'recado';
  ciudad: string;
  /** Los lugares que faltan, y cuántos eran. En un recado es uno: donde se busca. */
  puntos: Vec3[];
  total: number;
  /** En un recado: ya se lo lleva encima. */
  lleva: boolean;
  paga: number;
}
export interface Guardado {
  dia: number;
  puntos: Record<Bando, number>;
  memoria: Record<Bando, Recuerdo[]>;
  /** Lo que hoy ya se sumó, por hecho y bando. */
  hoy: Record<string, number>;
  /** Lo que cuenta una sola vez. */
  unicas: string[];
  /** Bandos que hoy ya pidieron algo, y a quienes hoy ya persiguieron. */
  pidieron: Bando[];
  salieron: string[];
  perdono: boolean;
  favor: Favor | null;
}
const cada = <T>(f: () => T): Record<Bando, T> => ({ corona: f(), magos: f(), bandada: f() });
export const nuevo = (): Guardado => ({ dia: 0, puntos: cada(() => 0), memoria: cada(() => []), hoy: {}, unicas: [], pidieron: [], salieron: [], perdono: false, favor: null });
export function leer(d: unknown): Guardado {
  const n = nuevo(), x = (d && typeof d === 'object' ? d : {}) as Partial<Guardado>, g: Guardado = { ...n, ...x, puntos: { ...n.puntos }, memoria: { ...n.memoria } };
  for (const b of BANDOS) {
    const p = Number(x.puntos?.[b]);
    g.puntos[b] = Number.isFinite(p) ? tope(p) : 0;
    g.memoria[b] = Array.isArray(x.memoria?.[b]) ? x.memoria[b].slice(-RECUERDAN) : [];
  }
  return g;
}
const tope = (n: number) => Math.max(-MAX, Math.min(MAX, n));
/** Cosas distintas que recuerda cada bando. */
export const RECUERDAN = 6;

/** Cambia lo que piensa un bando y lo anota. Lo repetido se recuerda una vez, con la fecha nueva. */
export function mover(g: Guardado, b: Bando, puntos: number, dice: string): void {
  if (!puntos) return;
  g.puntos[b] = tope(g.puntos[b] + puntos);
  const era = g.memoria[b].find((x) => x.dice === dice), resto = g.memoria[b].filter((x) => x !== era);
  resto.push({ dice, dia: g.dia, puntos: (era && Math.sign(era.puntos) === Math.sign(puntos) ? era.puntos : 0) + puntos });
  // Si no entra todo, se olvida lo que menos importó.
  while (resto.length > RECUERDAN) resto.splice(resto.reduce((m, x, i) => (Math.abs(x.puntos) < Math.abs(resto[m]!.puntos) ? i : m), 0), 1);
  g.memoria[b] = resto;
}
/** Anota un hecho. Con `unica`, vale una sola vez en la vida; sin ella, hay un tope por día. */
export function anotar(g: Guardado, que: Hecho, unica?: string): void {
  const { da, dice } = HECHOS[que] as { da: Cambio; dice: string };
  if (unica !== undefined) { if (g.unicas.includes(unica)) return; g.unicas.push(unica); }
  for (const b of BANDOS) {
    let n = da[b] ?? 0;
    if (!n) continue;
    if (n > 0 && unica === undefined && !que.startsWith('favor-') && que !== 'limpio' && que !== 'ruidoso') { const k = `${que}:${b}`, va = g.hoy[k] ?? 0; n = Math.min(n, POR_DIA - va); g.hoy[k] = va + n; }
    mover(g, b, n, dice);
  }
}
/** Un día más: los enojos se pasan de a poco, hasta quedar en nada. Lo bueno no se olvida. */
export function amanecer(g: Guardado): void {
  g.dia++; g.hoy = {}; g.pidieron = []; g.salieron = []; g.perdono = false;
  for (const b of BANDOS) if (g.puntos[b] < 0) g.puntos[b] = Math.min(0, g.puntos[b] + 1);
}
/** Lo que cuesta hacer las paces, y dónde quedan: sin rencor, pero sin cariño. */
export const PACES = -10;
export const pacesDe = (puntos: number): number => (nivelDe(puntos) === -2 ? 60 : 25);

/** Día de lo que se hizo antes de que hubiera bandos. */
export const ANTES = -1;
const hace = (g: Guardado, { dia }: Recuerdo, dias = g.dia - dia): string => (dia === ANTES ? 'hace tiempo' : dias <= 0 ? 'hoy' : dias === 1 ? 'ayer' : `hace ${dias} días`);
/** Lo que más pesó, lo bueno y lo malo, como lo diría ese bando. */
export function recuerdos(g: Guardado, b: Bando): string[] {
  const l = [...g.memoria[b]].sort((x, y) => Math.abs(y.puntos) - Math.abs(x.puntos)), bien = l.find((x) => x.puntos > 0), mal = l.find((x) => x.puntos < 0);
  return [...(bien ? [`«Acá se habla bien de vos: ${bien.dice}.» (${hace(g, bien)})`] : []), ...(mal ? [`«Lo que no olvidamos: ${mal.dice}.» (${hace(g, mal)})`] : [])];
}

/** Lo que comparte con otros paquetes, en `juego.datos.bandos`. */
export interface BandosVivos {
  nivel(b: Bando): Nivel;
  precio(b: Bando, n: number): number;
  /** Lo que se paga de más por un trabajo, o de menos. */
  extra(b: Bando, n: number): number;
  /** Pasó algo que a alguno le importa. */
  hecho(que: Hecho, unica?: string): void;
  /** La guardia deja pasar una falta chica. Vale una vez por día. */
  perdona(): boolean;
  readonly escondite: number;
  /** Por cuánto se multiplica lo que gastan los hechizos. */
  readonly fulgor: number;
  /** Para sumar a la charla de quien habla por un bando. */
  charla(b: Bando, ciudad: string, desde: Vec3, volver: () => void): Dialogo['opciones'];
  /** Para mostrar en tiendas y tableros. Vacío si no cambia nada. */
  resumen(b: Bando): string;
}
export const bandosDe = (j: Juego): BandosVivos | undefined => j.datos.bandos as BandosVivos | undefined;
/** Cómo se nota en una tienda. */
export function resumenDe(b: Bando, nivel: Nivel): string {
  const p = Math.round(PRECIO[nivel + 2]! * 100);
  return p ? `${QUIENES[b].nombre}, ${comoDe(b, nivel)}: ${p < 0 ? `te descuentan un ${-p} % más` : `te cobran un ${p} % de más`}.` : '';
}
