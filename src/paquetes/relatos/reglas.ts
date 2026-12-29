import { crearAzar } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import type { Cual } from '../cosido/dominios';

/** Los dominios que tienen una historia propia. Los demás dan su hebra con confianza. */
export const CON_HISTORIA = ['corona', 'canon', 'tinta'] as const;
export type Con = (typeof CON_HISTORIA)[number];
export const tieneHistoria = (d: Cual): d is Con => (CON_HISTORIA as readonly Cual[]).includes(d);

/** Por dónde va una historia: sin empezar, sus tres pasos, falta contarlo, y terminada. */
export const LISTA = 4, HECHA = 5;
/** Lo que paga cada historia, lo que se suma con la puerta abierta, y la confianza que da. */
export const PAGA = 30, PAGA_BIENVENIDO = 15, CONFIA = 12;

export interface Guardado {
  /** La historia que señala la brújula. */
  sigue: Con | null;
  pasos: Record<Con, number>;
  /** Los oficios de quienes ayudan en cada historia: se eligen al empezar, entre los que viven en la ciudad. */
  gente: Record<Con, string[]>;
  /** Qué paños ya se juntaron. */
  panos: number[];
  /** Dónde cayó cada pieza de la locomotora, y cuáles ya se encontraron. */
  piezas: Vec3[]; halladas: number[];
  /** La caldera ya llegó a presión: falta mirar el tren. */
  presion: boolean;
  /** Adónde se vuelve al salir del dibujo, y dónde se armó. Null si no se está adentro. */
  vuelta: Vec3 | null; hoja: Vec3 | null;
  /** Cómo siguió el cuento. */
  final: number | null;
}
export const nuevo = (): Guardado => ({ sigue: null, pasos: { corona: 0, canon: 0, tinta: 0 }, gente: { corona: [], canon: [], tinta: [] }, panos: [], piezas: [], halladas: [], presion: false, vuelta: null, hoja: null, final: null });

const punto = (v: unknown): Vec3 | null => (Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n)) ? [v[0], v[1], v[2]] as Vec3 : null);
const indices = (v: unknown, n: number): number[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x < n))] : []);
export function leer(d: unknown): Guardado {
  const g = nuevo(), x = (d && typeof d === 'object' ? d : {}) as Partial<Record<keyof Guardado, unknown>>, pasos = (x.pasos ?? {}) as Record<string, unknown>, gente = (x.gente ?? {}) as Record<string, unknown>;
  for (const c of CON_HISTORIA) {
    const p = pasos[c], q = gente[c];
    if (Number.isInteger(p)) g.pasos[c] = Math.max(0, Math.min(HECHA, p as number));
    if (Array.isArray(q)) g.gente[c] = q.filter((s): s is string => typeof s === 'string').slice(0, 3);
  }
  if (CON_HISTORIA.includes(x.sigue as Con)) g.sigue = x.sigue as Con;
  g.panos = indices(x.panos, 3);
  g.piezas = Array.isArray(x.piezas) ? x.piezas.flatMap((p) => { const v = punto(p); return v ? [v] : []; }).slice(0, 3) : [];
  // Con las piezas a medias no se puede seguir: se vuelven a repartir.
  if (g.piezas.length < 3) g.piezas = [];
  g.halladas = g.piezas.length ? indices(x.halladas, 3) : [];
  g.presion = x.presion === true;
  g.vuelta = punto(x.vuelta); g.hoja = punto(x.hoja);
  g.final = Number.isInteger(x.final) && (x.final as number) >= 0 && (x.final as number) < 3 ? (x.final as number) : null;
  return g;
}
/** Está empezada y no terminó. */
export const enCurso = (g: Guardado, d: Con): boolean => g.pasos[d] > 0 && g.pasos[d] < HECHA;
export const hechas = (g: Guardado): Con[] => CON_HISTORIA.filter((d) => g.pasos[d] === HECHA);

/* ---- La Corona ---- */
export const HERMANAS = [{ nombre: 'Alda', borda: 'la corona' }, { nombre: 'Berta', borda: 'la espada' }, { nombre: 'Clara', borda: 'la espiga' }] as const;
const ORDENES = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] as const;
/** De arriba abajo, cómo iban los paños. Siempre igual en la misma partida. */
export const ordenDe = (semilla: number): readonly [number, number, number] => ORDENES[Math.floor(crearAzar(semilla ^ 0x5a17)() * ORDENES.length)]!;
/** Lo que se acuerda cada cual. Con dos alcanza para saber el orden; la tercera lo confirma. */
export function versiones(orden: readonly [number, number, number]): string[] {
  const [a, m, b] = orden.map((i) => HERMANAS[i]!.nombre);
  return [`Los paños de ${a} y de ${b} no se tocan. Los cosieron con el otro en el medio para que no discutieran, y discutieron por encima.`, `${b} se quejó toda la vida: era la única a la que le pisaban la punta cuando el estandarte arrastraba.`, `Desde lejos, lo primero que se ve es lo de ${a}. ${m} decía que era por vanidad. Era por el orden.`];
}

/** El viento de la torre: una calma, un silbido que avisa y una ráfaga. */
const CALMA = 2.6, AVISA = 0.8, RAFAGA = 1.7, VUELTA = CALMA + AVISA + RAFAGA;
export const TIRONES = 6;
export class Izada {
  /** Tirones que lleva dados. */
  van = 0;
  private t = 0;
  private cansa = 0;
  get viento(): 'calma' | 'avisa' | 'rafaga' { const t = this.t % VUELTA; return t < CALMA ? 'calma' : t < CALMA + AVISA ? 'avisa' : 'rafaga'; }
  get arriba(): boolean { return this.van >= TIRONES; }
  pasar(dt: number): void { this.t += dt; this.cansa = Math.max(0, this.cansa - dt); }
  /** Tirar en plena ráfaga la baja. Null si todavía se está tomando aire. */
  tirar(): 'sube' | 'baja' | null {
    if (this.cansa > 0 || this.arriba) return null;
    this.cansa = 0.75;
    if (this.viento === 'rafaga') { this.van = Math.max(0, this.van - 1); return 'baja'; }
    this.van++;
    return 'sube';
  }
}

/* ---- Cañón Rojo ---- */
const MORSE: Readonly<Record<string, string>> = { A: '·−', E: '·', I: '··', J: '·−−−', N: '−·', O: '−−−', P: '·−−·', R: '·−·', T: '−', V: '···−' };
export const MENSAJE = 'VIENE', PALABRAS = ['VAPOR', 'VIAJE', 'VIENE', 'VIENTO'] as const;
export const enMorse = (p: string): string => [...p].map((l) => MORSE[l]).join('  ');
/** Lo que está anotado en la pared del telégrafo. */
export const TABLA = Object.entries(MORSE).map(([l, s]) => `${l} ${s}`).join('   ');
/** Cuándo suena cada golpe, en segundos, y cuánto dura. */
export function golpes(p: string): { en: number; dura: number }[] {
  const l: { en: number; dura: number }[] = [];
  let t = 0;
  for (const letra of p) { for (const s of MORSE[letra]!) { const dura = s === '·' ? 0.08 : 0.24; l.push({ en: t, dura }); t += dura + 0.09; } t += 0.24; }
  return l;
}

/** Entre qué presiones anda la máquina, cuánto hay que sostenerla y cuándo salta la válvula sola. */
export const JUSTA = [55, 80] as const, SOSTENER = 14, REVIENTA = 100;
export class Caldera {
  presion = 15;
  /** Segundos que lleva en su punto. */
  bien = 0;
  /** Paladas que quedan por quemar. */
  brasa = 0;
  private sacude = 6;
  private hacia = 1;
  get estado(): 'poca' | 'justa' | 'mucha' { return this.presion < JUSTA[0] ? 'poca' : this.presion > JUSTA[1] ? 'mucha' : 'justa'; }
  get lista(): boolean { return this.bien >= SOSTENER; }
  carbon(): void { this.brasa = Math.min(3, this.brasa + 1); }
  valvula(): void { this.presion = Math.max(0, this.presion - 16); }
  /** Dice si pasó algo: un sacudón, o que saltó por demasiada presión. */
  pasar(dt: number): 'sacude' | 'salta' | null {
    if (this.lista) return null;
    let pasa: 'sacude' | 'salta' | null = null;
    this.presion = Math.max(0, this.presion + ((this.brasa > 0 ? 9 : 0) - 3.5) * dt);
    this.brasa = Math.max(0, this.brasa - dt / 2);
    if ((this.sacude -= dt) <= 0) { this.sacude = 6; this.presion = Math.max(0, this.presion + 10 * this.hacia); this.hacia = -this.hacia; pasa = 'sacude'; }
    if (this.presion >= REVIENTA) { this.presion = 35; this.brasa = 0; this.bien = Math.max(0, this.bien - 4); return 'salta'; }
    if (this.estado === 'justa') this.bien += dt;
    return pasa;
  }
}

/** Lo que comparte con otros paquetes, en `juego.datos.relatos`. */
export interface RelatosVivos {
  /** Por qué ese señor todavía no da su hebra. Null si ya la da, y undefined si acá no tiene historia. */
  traba(d: Cual): string | null | undefined;
}
export const relatosDe = (j: Juego): RelatosVivos | undefined => j.datos.relatos as RelatosVivos | undefined;
