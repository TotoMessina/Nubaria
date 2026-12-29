import { crearAzar } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import type { Cual } from '../cosido/dominios';

/** Los dominios que tienen una historia propia, en el orden en que las ofrece Retal. Los demás dan su hebra con confianza. */
export const CON_HISTORIA = ['corona', 'canon', 'tinta', 'voltaje', 'selva', 'noche', 'palmares', 'escarcha', 'brasa', 'umbria', 'prisma', 'cerezo'] as const;
export type Con = (typeof CON_HISTORIA)[number];
export const tieneHistoria = (d: Cual): d is Con => (CON_HISTORIA as readonly Cual[]).includes(d);

/** Por dónde va una historia: sin empezar, sus tres pasos, falta contarlo, y terminada. */
export const LISTA = 4, HECHA = 5;
/** La confianza que da cada historia. */
export const CONFIA = 12;
/** Lo que paga la primera, lo que suma cada una ya terminada, y lo que se agrega con la puerta abierta. */
const PAGA = 30, PAGA_MAS = 3, PAGA_BIENVENIDO = 15;
export const pagaDe = (terminadas: number, bienvenido: boolean): number => PAGA + terminadas * PAGA_MAS + (bienvenido ? PAGA_BIENVENIDO : 0);

export interface Guardado {
  /** La historia que señala la brújula. */
  sigue: Con | null;
  /** La última que se terminó: desde ahí se cuenta cuál queda más cerca. */
  ultima: Con | null;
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
  /** Rastros de la tejedora que ya se encontraron, y faroles por los que ya pasó el novio. */
  rastro: number; farol: number;
  /** Pozos del tesoro ya cavados, mares del tablero ya cruzados, y temples que ya se le dieron al martillo viejo. */
  pozo: number; mar: number; temple: number;
  /** Brotes ya arropados, y figuras del cielo ya dibujadas. */
  brote: number; figura: number;
}
const cada = <T>(f: () => T): Record<Con, T> => Object.fromEntries(CON_HISTORIA.map((d) => [d, f()])) as Record<Con, T>;
export const nuevo = (): Guardado => ({ sigue: null, ultima: null, pasos: cada(() => 0), gente: cada(() => []), panos: [], piezas: [], halladas: [], presion: false, vuelta: null, hoja: null, final: null, rastro: 0, farol: 0, pozo: 0, mar: 0, temple: 0, brote: 0, figura: 0 });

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
  if (CON_HISTORIA.includes(x.ultima as Con) && g.pasos[x.ultima as Con] === HECHA) g.ultima = x.ultima as Con;
  g.panos = indices(x.panos, 3);
  g.piezas = Array.isArray(x.piezas) ? x.piezas.flatMap((p) => { const v = punto(p); return v ? [v] : []; }).slice(0, 3) : [];
  // Con las piezas a medias no se puede seguir: se vuelven a repartir.
  if (g.piezas.length < 3) g.piezas = [];
  g.halladas = g.piezas.length ? indices(x.halladas, 3) : [];
  g.presion = x.presion === true;
  g.vuelta = punto(x.vuelta); g.hoja = punto(x.hoja);
  g.final = Number.isInteger(x.final) && (x.final as number) >= 0 && (x.final as number) < 3 ? (x.final as number) : null;
  for (const k of ['rastro', 'farol', 'pozo', 'mar', 'temple', 'brote', 'figura'] as const) g[k] = Number.isInteger(x[k]) ? Math.max(0, Math.min(20, x[k] as number)) : 0;
  return g;
}
/** Está empezada y no terminó. */
export const enCurso = (g: Guardado, d: Con): boolean => g.pasos[d] > 0 && g.pasos[d] < HECHA;
/** De la más cercana a la más lejana, para no cruzar el mundo entero entre una y otra. Las que no se sabe dónde están, al final. */
export function porCerca(l: readonly Con[], desde: Readonly<Vec3> | null | undefined, sitio: (d: Con) => Readonly<Vec3> | null | undefined): Con[] {
  if (!desde) return [...l];
  const lejos = new Map(l.map((d) => { const p = sitio(d); return [d, p ? Math.hypot(p[0] - desde[0], p[2] - desde[2]) : Infinity]; }));
  return [...l].sort((a, b) => (lejos.get(a) === lejos.get(b) ? 0 : lejos.get(a)! - lejos.get(b)!));
}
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

/* ---- Voltaje ---- */
/** Cuántas luces tiene cada vuelta del sueño. */
export const VUELTAS = [3, 4, 5, 6] as const;
const PRENDE = 0.42, APAGA = 0.2, RESPIRA = 0.9;
/** El Núcleo muestra una seguidilla de luces, y hay que repetirla. Cada vuelta es la misma con una más. */
export class Sueno {
  readonly orden: number[] = [];
  vuelta = 0;
  estado: 'quieto' | 'muestra' | 'repite' = 'quieto';
  private t = 0;
  private van = 0;
  constructor(semilla: number) {
    const azar = crearAzar(semilla ^ 0x7e11);
    // Nunca la misma dos veces seguidas: no se distinguiría.
    while (this.orden.length < VUELTAS[VUELTAS.length - 1]!) { const n = Math.floor(azar() * 4); if (n !== this.orden.at(-1)) this.orden.push(n); }
  }
  get largo(): number { return VUELTAS[this.vuelta] ?? 0; }
  get lista(): boolean { return this.vuelta >= VUELTAS.length; }
  /** Cuántas lleva bien en esta vuelta. */
  get bien(): number { return this.van; }
  mostrar(): void { if (this.lista) return; this.estado = 'muestra'; this.t = -RESPIRA; this.van = 0; }
  /** La luz que está prendida, si está soñando. */
  get prendida(): number | null { if (this.estado !== 'muestra' || this.t < 0) return null; const paso = PRENDE + APAGA, i = Math.floor(this.t / paso); return this.t - i * paso < PRENDE ? this.orden[i] ?? null : null; }
  pasar(dt: number): void { if (this.estado !== 'muestra') return; this.t += dt; if (this.t >= this.largo * (PRENDE + APAGA)) { this.estado = 'repite'; this.van = 0; } }
  tocar(i: number): 'bien' | 'vuelta' | 'lista' | 'mal' | null {
    if (this.estado !== 'repite') return null;
    if (this.orden[this.van] !== i) { this.mostrar(); return 'mal'; }
    if (++this.van < this.largo) return 'bien';
    this.vuelta++; this.estado = 'quieto'; this.van = 0;
    if (this.lista) return 'lista';
    this.mostrar();
    return 'vuelta';
  }
}
/** Segundos que dura la carga al salir, los que suma cada poste, y los que entran como mucho. */
export const CARGA = { sale: 12, suma: 6, tope: 14 } as const;

/* ---- Selva Honda ---- */
/** Desde cuántos metros la tejedora se da cuenta, a cuántos se le puede hablar, y desde cuántos oye correr. */
export const VE = 20, HABLA = 3, OYE = 12;
const TEJE = [1.9, 2.6, 1.5, 2.2] as const, FRENA = 1, SALTO = 0.35, MIRA = 2.1;
/** Teje de espaldas, se frena, y se da vuelta a mirar. Con quien no se mueve no pasa nada. */
export class Acecho {
  estado: 'teje' | 'frena' | 'mira' = 'teje';
  private falta: number = TEJE[0];
  private n = 0;
  /** `lejos`: metros hasta ella. `rapidez`: metros por segundo. Dice si te vio. */
  pasar(dt: number, lejos: number, rapidez: number): 'visto' | 'frena' | null {
    this.falta -= dt;
    const antes = this.estado;
    // A quien corre lo oye, y se da vuelta casi sin avisar.
    const oye = lejos < OYE && rapidez > 5.2;
    if (this.estado === 'teje' && (this.falta <= 0 || oye)) { this.estado = 'frena'; this.falta = oye ? SALTO : FRENA; }
    else if (this.estado === 'frena' && this.falta <= 0) { this.estado = 'mira'; this.falta = MIRA; }
    else if (this.estado === 'mira' && this.falta <= 0) { this.estado = 'teje'; this.falta = TEJE[++this.n % TEJE.length]!; }
    // Un momento para terminar de frenar.
    if (this.estado === 'mira' && this.falta < MIRA - 0.3 && lejos < VE && rapidez > 0.35) return 'visto';
    return antes !== this.estado && this.estado === 'frena' ? 'frena' : null;
  }
}

/* ---- Noche Larga ---- */
/** Metros a los que se pierde el novio, y segundos que aguanta que lo miren. */
export const PIERDE = 13, AGUANTA = 0.4;
/** ¿Lo tiene adelante quien mira para `yaw`? */
export const leMira = (yaw: number, de: Readonly<Vec3>, a: Readonly<Vec3>): boolean => alFrente(yaw, de, a) > 0.55;
/** El vals: cuántos pasos tiene, cuántos hay que acertar, y segundos entre uno y otro. */
export const PASOS_VALS = 14, ACIERTA = 10, COMPAS = 1.9, PISA = 1.05;
export class Vals {
  /** Paso que toca ahora, y los que salieron bien. */
  va = 0; bien = 0;
  private t = -1.4;
  get termino(): boolean { return this.va >= PASOS_VALS; }
  /** De 0 a 1, cuánto falta para que caiga el compás. */
  get parte(): number { return Math.max(0, Math.min(1, this.t / COMPAS)); }
  /** `encima`: quien baila está donde toca. */
  pasar(dt: number, encima: boolean): 'bien' | 'mal' | null {
    if (this.termino) return null;
    if ((this.t += dt) < COMPAS) return null;
    this.t -= COMPAS; this.va++;
    if (encima) this.bien++;
    return encima ? 'bien' : 'mal';
  }
}

/* ---- Mar de los Palmares ---- */
/** Los números, como los dice un loro. */
export const NUMEROS: Readonly<Record<number, string>> = { 3: 'las letras de «mar»', 4: 'las patas de una silla', 5: 'los dedos de una mano', 6: 'media docena', 7: 'los días de la semana', 8: 'los brazos de un pulpo', 10: 'los dedos de las dos manos', 12: 'una docena', 14: 'los días de dos semanas', 16: 'los brazos de dos pulpos', 20: 'todos los dedos, con los de los pies' };
/** Un pozo, contado desde el anterior: cuadras al este (si es menos, al oeste) y al sur (si es menos, al norte). */
export interface Cuenta { este: number; sur: number }
export const acertijo = ({ este, sur }: Cuenta): string => `Tantos pasos como ${NUMEROS[Math.abs(este)]} para el ${este > 0 ? 'este' : 'oeste'}, y tantos como ${NUMEROS[Math.abs(sur)]} para el ${sur > 0 ? 'sur' : 'norte'}.`;
export const POZOS = 3, ACIERTA_POZO = 1.8;
/** Lo que grita el loro según a cuántos pasos se está. */
export const grita = (lejos: number): string => (lejos < 4 ? '«¡Quema, quema! ¡Rrraaa!»' : lejos < 9 ? '«Tibio. Tibio tirando a sopa.»' : lejos < 18 ? '«Frío. Frío de pies.»' : '«¡Congelado! ¡Pingüino! ¡Rrraaa!»');

/* ---- Escarcha ---- */
/** Los tres mares: piedras (#), el barco (B) y el puerto (P). Desde cualquier lado al que se llegue se puede salir. */
export const MARES = [
  ['..#..P.', '##.....', '.....##', '.......', '.......', '...#...', 'B...#..'],
  ['.#.....', '......B', '#......', '..#...#', '...P...', '...#...', '...#...'],
  ['B.#.P..', '#......', '...#.#.', '....#..', '..#...#', '.......', '.##....'],
] as const;
export const LADO_MAR = 7;
/** Hacia dónde sopla: norte, este, sur y oeste. */
export const VIENTOS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
/** Un barco sobre hielo: no frena hasta chocar, salvo en el puerto. */
export class Tablero {
  barco: [number, number] = [0, 0];
  readonly puerto: [number, number] = [0, 0];
  readonly piedras: [number, number][] = [];
  constructor(mar: number) { MARES[mar]!.forEach((f, y) => [...f].forEach((c, x) => { if (c === '#') this.piedras.push([x, y]); else if (c === 'B') this.barco = [x, y]; else if (c === 'P') this.puerto.splice(0, 2, x, y); })); }
  get llego(): boolean { return this.barco[0] === this.puerto[0] && this.barco[1] === this.puerto[1]; }
  /** Dice cuántos casilleros se deslizó. */
  soplar(v: number): number {
    const [dx, dy] = VIENTOS[v]!;
    let n = 0;
    while (!this.llego) {
      const x = this.barco[0] + dx, y = this.barco[1] + dy;
      if (x < 0 || y < 0 || x >= LADO_MAR || y >= LADO_MAR || this.piedras.some((p) => p[0] === x && p[1] === y)) break;
      this.barco = [x, y]; n++;
    }
    return n;
  }
}
/** La bajada: medio ancho por donde se puede ir, metros entre témpanos, lo que ocupa cada uno y los golpes que aguanta el casco. */
export const ANCHO_NIEVE = 1.7, ENTRE_TEMPANOS = 8, OCUPA_TEMPANO = 0.85, CASCO = 3;
const VELA = 8.5, TIMON = 3.6, ARRANCA = 4, PRIMERO = 14;
/** Un barco que va solo para adelante; quien maneja lo corre para los costados. */
export class Bajada {
  va = 0; rapidez = 2; corrido = 0; golpes = 0;
  /** Los témpanos, en orden: a cuántos metros están y para qué lado. */
  readonly tempanos: { en: number; lado: number }[] = [];
  private sigue = 0;
  constructor(readonly largo: number, semilla: number) {
    const azar = crearAzar(semilla ^ 0x3c0e);
    let antes = 9;
    // Nunca dos seguidos del mismo lado: quedarse quieto en un costado no alcanza.
    for (let en = PRIMERO; en < largo - 6; en += ENTRE_TEMPANOS) { let l = Math.floor(azar() * 3) - 1; if (l === antes) l = l === 0 ? (azar() < 0.5 ? -1 : 1) : l > 0 ? -1 : 0; antes = l; this.tempanos.push({ en, lado: l * 1.15 }); }
  }
  get llego(): boolean { return this.va >= this.largo; }
  get hundido(): boolean { return this.golpes >= CASCO; }
  /** `timon`: de −1 a 1. Dice si chocó. */
  pasar(dt: number, timon: number): boolean {
    if (this.llego || this.hundido) return false;
    this.rapidez = Math.min(VELA, this.rapidez + ARRANCA * dt);
    this.va += this.rapidez * dt;
    this.corrido = Math.max(-ANCHO_NIEVE, Math.min(ANCHO_NIEVE, this.corrido + Math.max(-1, Math.min(1, timon)) * TIMON * dt));
    const t = this.tempanos[this.sigue];
    if (!t || this.va < t.en) return false;
    this.sigue++;
    if (Math.abs(t.lado - this.corrido) >= OCUPA_TEMPANO) return false;
    this.golpes++; this.rapidez = 3;
    return true;
  }
}

/* ---- Tierra Brasa ---- */
/** Cuántas veces hay que templarlo, los golpes de cada una, y los que entran como mucho cada vez que se clava. */
export const TEMPLES = 3, GOLPES_TEMPLE = 5, POR_CLAVADA = 3;
/** Metros que alcanza el martillazo, y desde los que levanta el brazo. */
export const ALCANZA = 2.3, SE_ARRIMA = 4.2;
const LEVANTA = [1.15, 0.95, 0.8] as const, CLAVADO = [2.8, 2.5, 2.2] as const, CANSA = 1.1, TEMPLA = 2.2;
/** Camina, levanta el brazo y pega donde uno estaba. Mientras el martillo queda clavado se le puede pegar en el pecho. */
export class Martillo {
  estado: 'camina' | 'levanta' | 'clavado' | 'saca' | 'templa' | 'vencido' = 'camina';
  golpes = 0;
  private falta = 0;
  private clavada = 0;
  constructor(public temple = 0) { if (temple >= TEMPLES) this.estado = 'vencido'; }
  private get n(): number { return Math.min(TEMPLES - 1, this.temple); }
  /** De 0 a 1, cuánto lleva levantado. */
  get alza(): number { return this.estado === 'levanta' ? 1 - Math.max(0, this.falta) / LEVANTA[this.n]! : 0; }
  pasar(dt: number, lejos: number): 'levanta' | 'golpea' | null {
    this.falta -= dt;
    if (this.estado === 'camina') { if (lejos > SE_ARRIMA || this.falta > 0) return null; this.estado = 'levanta'; this.falta = LEVANTA[this.n]!; return 'levanta'; }
    if (this.falta > 0) return null;
    if (this.estado === 'levanta') { this.estado = 'clavado'; this.falta = CLAVADO[this.n]!; this.clavada = 0; return 'golpea'; }
    if (this.estado === 'clavado') { this.estado = 'saca'; this.falta = CANSA; }
    else if (this.estado === 'saca' || this.estado === 'templa') { this.estado = 'camina'; this.falta = 0.4; }
    return null;
  }
  pegar(): 'suena' | 'entra' | 'temple' | 'vencido' | null {
    if (this.estado === 'vencido' || this.estado === 'templa') return null;
    if (this.estado !== 'clavado') return 'suena';
    this.golpes++; this.clavada++;
    if (this.golpes >= GOLPES_TEMPLE) {
      this.golpes = 0; this.temple++;
      if (this.temple >= TEMPLES) { this.estado = 'vencido'; return 'vencido'; }
      this.estado = 'templa'; this.falta = TEMPLA;
      return 'temple';
    }
    if (this.clavada >= POR_CLAVADA) { this.estado = 'saca'; this.falta = CANSA; }
    return 'entra';
  }
}

/* ---- Umbría ---- */
/** Cuánto de frente queda algo para quien mira a `yaw`: 1 adelante, −1 atrás. */
export function alFrente(yaw: number, de: Readonly<Vec3>, a: Readonly<Vec3>): number { const x = a[0] - de[0], z = a[2] - de[2], d = Math.hypot(x, z); return d > 0.01 ? (Math.sin(yaw) * x - Math.cos(yaw) * z) / d : 0; }
export const BROTES = 3, APURADO = 5.2;
/** Cómo se oye un latido: más seguido cuanto más cerca, y más fuerte y más agudo si se lo tiene adelante. `fuerza` va de 0 a 1. */
export function latido(lejos: number, frente: number): { cada: number; fuerza: number; tono: number } {
  const f = Math.max(0, frente), cerca = Math.max(0.12, 1 - lejos / 60);
  return { cada: 0.55 + Math.min(1, lejos / 45) * 0.95, fuerza: cerca * (0.2 + 0.8 * f * f), tono: 105 + 85 * f };
}
/** Latidos acertados que hacen falta, y segundos de margen antes o después. */
export const SE_DUERME = 12, MARGEN = 0.24;
/** Un corazón apurado: cada latido que se acompaña lo hace ir más lento. */
export class Arrullo {
  calma = 0;
  private t = 0;
  private n = 0;
  private ultimo = -1;
  get cada(): number { return 0.85 + 0.07 * this.calma; }
  /** De 0 a 1, cuánto falta para el próximo latido. */
  get parte(): number { return Math.min(1, this.t / this.cada); }
  get duerme(): boolean { return this.calma >= SE_DUERME; }
  pasar(dt: number): boolean { if ((this.t += dt) < this.cada) return false; this.t -= this.cada; this.n++; return true; }
  /** Una vez por latido. Fuera de tiempo lo desvela un poco. */
  tocar(): 'bien' | 'mal' | null {
    if (this.duerme) return null;
    const falta = this.cada - this.t, cual = this.t < falta ? this.n : this.n + 1;
    if (Math.min(this.t, falta) > MARGEN) { this.calma = Math.max(0, this.calma - 1); return 'mal'; }
    if (cual === this.ultimo) return null;
    this.ultimo = cual; this.calma++;
    return 'bien';
  }
}
/** Vueltas que tiene dadas el hilo, y a cuántos metros del tronco hay que caminar. */
export const VUELTAS_HILO = 3, LARGO_HILO = [1.1, 6.5] as const;
/** Se desenrolla caminando alrededor, siempre para el mismo lado. */
export class Ovillo {
  readonly total = VUELTAS_HILO * Math.PI * 2;
  queda = this.total;
  private antes: number | null = null;
  constructor(readonly sentido: 1 | -1) {}
  get suelto(): boolean { return this.queda <= 0; }
  /** `x`, `z`: dónde se está, contado desde el tronco. */
  pasar(x: number, z: number, rapidez: number): 'afloja' | 'enreda' | 'corre' | null {
    const d = Math.hypot(x, z), a = Math.atan2(z, x), b = this.antes;
    if (this.suelto || d < LARGO_HILO[0] || d > LARGO_HILO[1]) { this.antes = null; return null; }
    this.antes = a;
    if (b === null) return null;
    if (rapidez > APURADO) return 'corre';
    const giro = Math.atan2(Math.sin(a - b), Math.cos(a - b)) * this.sentido;
    if (Math.abs(giro) < 1e-5) return null;
    this.queda = Math.max(0, Math.min(this.total, this.queda - giro));
    return giro > 0 ? 'afloja' : 'enreda';
  }
}

/* ---- Prisma ---- */
export interface Figura { nombre: string; puntos: readonly (readonly [number, number])[]; lineas: readonly (readonly [number, number])[] }
/** En grados desde el medio: a la derecha y para arriba. Todas se dibujan de un solo trazo, pero no desde cualquier estrella. */
export const FIGURAS: readonly Figura[] = [
  { nombre: 'El barrilete', puntos: [[0, 14], [-11, 1], [11, 1], [0, -15]], lineas: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]] },
  { nombre: 'La casa', puntos: [[-10, -13], [10, -13], [10, 4], [-10, 4], [0, 16]], lineas: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [4, 2]] },
  { nombre: 'El ojo del cielo', puntos: [[0, 17], [15, 9], [15, -8], [0, -17], [-15, -8], [-15, 9], [0, 0]], lineas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2], [2, 4], [4, 0], [1, 6], [6, 3]] },
];
/** Un trazo que no se levanta ni pasa dos veces por la misma línea. */
export class Trazo {
  actual: number | null = null;
  readonly hechas = new Set<number>();
  constructor(readonly figura: Figura) {}
  get lista(): boolean { return this.hechas.size === this.figura.lineas.length; }
  private libres(): number[] { return this.figura.lineas.flatMap(([a, b], i) => (!this.hechas.has(i) && (a === this.actual || b === this.actual) ? [i] : [])); }
  /** Ya no hay por dónde seguir, y falta dibujar. */
  get trabado(): boolean { return this.actual !== null && !this.lista && !this.libres().length; }
  mirar(i: number): 'empieza' | 'une' | null {
    if (this.actual === null) { this.actual = i; return 'empieza'; }
    const k = this.libres().find((l) => this.figura.lineas[l]!.includes(i));
    if (i === this.actual || k === undefined) return null;
    this.hechas.add(k); this.actual = i;
    return 'une';
  }
  borrar(): void { this.actual = null; this.hechas.clear(); }
}
/** La figura con un lugar vacío, y los huecos donde podría ir. Es pareja de los dos lados: `VA` es el que la completa. */
export const BALANZA: Figura = { nombre: 'La balanza', puntos: [[0, 17], [-7, 10], [7, 10], [-15, 2], [-6, -6], [6, -6], [0, -15]], lineas: [[0, 1], [0, 2], [1, 3], [3, 4], [4, 6], [5, 6]] };
export const HUECOS: readonly (readonly [number, number])[] = [[14, 13], [4, 2], [15, 2], [15, -11]], VA = 2;

/** Cuántas hay que juntar, y a cuántos pasos se las ataja. */
export const ATAJA = 7, ALCANZA_ESTRELLA = 1.5;
export interface Cae { en: Vec3; falta: number; dura: number; negra: boolean }
/** Caen de a una, siempre a unos pasos. Cada tres viene una negra, derecho a quien se quedó quieto. */
export class Lluvia {
  tiene = 0;
  readonly caen: Cae[] = [];
  private espera = 0.8;
  private n = 0;
  private readonly azar: () => number;
  constructor(private readonly lugares: readonly Vec3[], semilla: number) { this.azar = crearAzar(semilla ^ 0xe57e); }
  get lista(): boolean { return this.tiene >= ATAJA; }
  pasar(dt: number, u: Readonly<Vec3>): { que: 'nueva' | 'ataja' | 'negra' | 'cae'; e: Cae }[] {
    const pasa: { que: 'nueva' | 'ataja' | 'negra' | 'cae'; e: Cae }[] = [];
    if (this.lista) return pasa;
    const lejos = (p: Readonly<Vec3>) => Math.hypot(p[0] + 0.5 - u[0], p[2] + 0.5 - u[2]);
    for (const e of [...this.caen]) {
      if ((e.falta -= dt) > 0) continue;
      this.caen.splice(this.caen.indexOf(e), 1);
      if (lejos(e.en) > ALCANZA_ESTRELLA) { pasa.push({ que: 'cae', e }); continue; }
      this.tiene = Math.max(0, this.tiene + (e.negra ? -1 : 1));
      pasa.push({ que: e.negra ? 'negra' : 'ataja', e });
    }
    if ((this.espera -= dt) > 0 || this.lista) return pasa;
    this.espera = Math.max(1.3, 2 - this.tiene * 0.1);
    const negra = ++this.n % 3 === 0, van = this.lugares.filter((p) => { const d = lejos(p); return negra ? d < 1 : d > 2.8 && d < 6.5; }), l = van.length ? van : this.lugares, dura = Math.max(1.8, 2.6 - this.tiene * 0.1);
    const e: Cae = { en: l[Math.floor(this.azar() * l.length)]!, falta: dura, dura, negra };
    this.caen.push(e); pasa.push({ que: 'nueva', e });
    return pasa;
  }
}

/* ---- Valle Cerezo ---- */
export const INVITADOS = ['la grulla', 'el zorro', 'la carpa', 'el sapo'] as const;
/** En ronda, como el sol: a la izquierda de cada lugar, mirando a la mesa, queda el que sigue. */
export const LUGARES_MESA = ['norte', 'este', 'sur', 'oeste'] as const;
export interface Mesada4 { quien: readonly number[]; a: number; b: number; c: number }
const mayus = (s: string): string => s.replace(/^./, (x) => x.toUpperCase());
const aQuien = (i: number): string => `a ${INVITADOS[i]}`.replace(/^a el /, 'al ');
/** Quién va en cada lugar. Siempre igual en la misma partida. */
export function mesaDe(semilla: number): Mesada4 {
  const azar = crearAzar(semilla ^ 0x7ea), l = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [l[i], l[k]] = [l[k]!, l[i]!]; }
  // C va a la izquierda de A, y B enfrente de A.
  const en = Math.floor(azar() * 4), a = l[en]!;
  return { quien: l, a, b: l[(en + 2) % 4]!, c: l[(en + 1) % 4]! };
}
export const pistasDe = ({ quien, a, b, c }: Mesada4): string[] => [
  `«${mayus(INVITADOS[a]!)} y ${INVITADOS[b]} van de frente. Al lado, se pelean por los bizcochos.»`,
  `«${mayus(INVITADOS[c]!)} va al ${LUGARES_MESA[quien.indexOf(c)]}. Le gusta saber quién viene.»`,
  `«Mirando a la mesa, ${INVITADOS[a]} tiene ${aQuien(c)} a la izquierda. Es su lado bueno para escuchar.»`,
];
/** ¿Esa ronda cumple las tres pistas? */
export const comodos = (m: Mesada4, l: readonly number[]): boolean => { const en = (x: number) => l.indexOf(x); return (en(m.a) + 2) % 4 === en(m.b) && en(m.c) === m.quien.indexOf(m.c) && (en(m.a) + 1) % 4 === en(m.c); };

/** Con cuánto té vale la pena llegar. */
export const ALCANZA_TE = 0.5;
const RESORTE = 25, FRENO = 1.8, SACUDE = 1.09, SALTITO = 3, VUELCA = 0.45;
/** El té se mueve con cada arranque, frenada, vuelta o salto. Si se lo deja asentar, no se vuelca nada. */
export class Tetera {
  lleno = 1;
  x = 0; z = 0;
  private vx = 0; private vz = 0;
  private antes: Vec3 | null = null;
  /** Cuánto se mueve: de 1 en adelante, se vuelca. */
  get ola(): number { return Math.hypot(this.x, this.z); }
  pasar(dt: number, vel: Readonly<Vec3>): boolean {
    const a = this.antes ?? vel, r = Math.hypot(vel[0], vel[2]);
    this.antes = [...vel] as Vec3;
    this.vx -= (vel[0] - a[0]) * SACUDE; this.vz -= (vel[2] - a[2]) * SACUDE;
    if (Math.abs(vel[1] - a[1]) > 3) { const k = this.ola || 1; this.vx += (this.ola ? this.x / k : 1) * SALTITO; this.vz += (this.z / k) * SALTITO; }
    for (let n = Math.ceil(dt / 0.01), h = dt / n; n > 0; n--) { this.vx += (-RESORTE * this.x - FRENO * this.vx) * h; this.vz += (-RESORTE * this.z - FRENO * this.vz) * h; this.x += this.vx * h; this.z += this.vz * h; }
    const sobra = Math.max(this.ola, r > APURADO ? 1.12 : 0) - 1;
    if (sobra <= 0) return false;
    this.lleno = Math.max(0, this.lleno - sobra * VUELCA * dt);
    return true;
  }
}
/** Lo más alto que sube del suelo: tiene que quedar a mano. */
export const ALTO_FAROL = 2.7, ROZA = 0.4;
/** Un farol de papel: baja solo, y con cada soplido sube y se va para donde se mira. */
export class Farol {
  vel: Vec3 = [0, 0, 0];
  private t = 0;
  private piso: number | null = null;
  constructor(public pos: Vec3) {}
  soplar(d: Readonly<Vec3>): void {
    const h = Math.hypot(d[0], d[2]) || 1, x = this.vel[0] + (d[0] / h) * 3, z = this.vel[2] + (d[2] / h) * 3, r = Math.max(1, Math.hypot(x, z) / 4.2);
    this.vel = [x / r, 1.8, z / r];
  }
  /** `piso`: la altura del suelo ahí abajo. Dice si se cayó. */
  pasar(dt: number, piso: number): boolean {
    this.t += dt;
    const k = Math.exp(-0.75 * dt), v = this.vel;
    v[0] = v[0] * k + Math.sin(this.t * 0.9) * 0.35 * dt; v[2] = v[2] * k + Math.cos(this.t * 0.7) * 0.35 * dt; v[1] = Math.max(-0.6, v[1] - 1.5 * dt);
    this.pos = [this.pos[0] + v[0] * dt, Math.min(this.pos[1] + v[1] * dt, piso + ALTO_FAROL), this.pos[2] + v[2] * dt];
    // Un escalón no lo tira: el aire que sube la loma lo levanta.
    if (this.piso !== null && piso > this.piso && this.pos[1] < piso + 0.9) { this.pos[1] = piso + 0.9; v[1] = Math.max(v[1], 0.6); }
    this.piso = piso;
    return this.pos[1] <= piso + ROZA;
  }
}

/** Lo que comparte con otros paquetes, en `juego.datos.relatos`. */
export interface RelatosVivos {
  /** Por qué ese señor todavía no da su hebra. Null si ya la da, y undefined si acá no tiene historia. */
  traba(d: Cual): string | null | undefined;
  /** Las que ya se terminaron, y cuántas quedan en este mundo. */
  hechas(): readonly Con[];
  quedan(): number;
  /** Hay alguna empezada y sin terminar. */
  enCurso(): boolean;
}
export const relatosDe = (j: Juego): RelatosVivos | undefined => j.datos.relatos as RelatosVivos | undefined;
