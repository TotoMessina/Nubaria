import type { Color } from '../../motor/tipos';
import { LEGENDARIAS, type Legendaria } from './legendarias';

export const IDS = ['chispa', 'luz', 'atraer', 'empujon', 'brisa', 'helada', 'puente', 'brote', 'raices', 'sueno', 'oido', 'escudo', 'paso', 'fuego', 'fundir', 'cura', 'farol', 'llama'] as const;
export type Cual = (typeof IDS)[number];
type Tres = readonly [number, number, number];

export interface Hechizo {
  id: Cual;
  nombre: string;
  signo: string;
  color: Color;
  /** Fulgor que gasta. */
  cuesta: number;
  /** Con el botón apretado sale una y otra vez; los demás, una vez por clic. */
  sigue?: true;
  detalle: string;
  /** Lo que mejora al llegar a II y a III. */
  mejora: string;
  /** Lo enseña la gente de una ciudad, a quien tiene esos corazones de amistad. Sin esto, lo enseña un faro. */
  escuela?: { ciudad: string; corazones: number };
  /** Se aprende al encender la Sexta Llama. */
  final?: true;
}
/** Primero los de los faros, en el orden en que los enseñan: uno por cada uno que se enciende. Los `id` quedan en las partidas guardadas. */
export const HECHIZOS: readonly Hechizo[] = [
  { id: 'chispa', nombre: 'Chispa', signo: '✨', color: '#ffd27a', cuesta: 6, sigue: true, detalle: 'Un disparo suave. También termina de cocinar lo que haya en un hogar y prende pebeteros', mejora: 'llega más lejos' },
  { id: 'luz', nombre: 'Luz', signo: '💡', color: '#fff0b8', cuesta: 12, detalle: 'Una luz que te sigue un rato. No espanta a los monstruos. Otro clic la apaga', mejora: 'dura más y alumbra más lejos' },
  { id: 'atraer', nombre: 'Atraer', signo: '🧲', color: '#9fd0ff', cuesta: 10, detalle: 'Trae lo que está tirado cerca', mejora: 'trae desde más lejos' },
  { id: 'empujon', nombre: 'Empujón', signo: '💨', color: '#c9b8ff', cuesta: 14, detalle: 'Aleja a los monstruos que tengas adelante. No los lastima', mejora: 'empuja más fuerte y más lejos' },
  { id: 'brisa', nombre: 'Brisa', signo: '🍃', color: '#a8f0c8', cuesta: 16, detalle: 'Un impulso hacia adelante y arriba, también en el aire. Vuelve a servir al tocar el piso', mejora: 'te lleva más lejos' },
  { id: 'helada', nombre: 'Helada', signo: '❄️', color: '#bfe6ff', cuesta: 18, escuela: { ciudad: 'escarcha', corazones: 2 }, detalle: 'Un soplo que congela un momento a los monstruos que tengas adelante. No los lastima', mejora: 'llega más lejos y congela más tiempo' },
  { id: 'puente', nombre: 'Puente de hielo', signo: '🧊', color: '#d6f0ff', cuesta: 24, escuela: { ciudad: 'escarcha', corazones: 4 }, detalle: 'Un camino de hielo que sale de tus pies hacia donde mirás, sobre el aire o el agua. Se derrite solo, y resbala', mejora: 'es más largo y dura más' },
  { id: 'brote', nombre: 'Brote', signo: '🌱', color: '#a5e07a', cuesta: 22, escuela: { ciudad: 'bosque', corazones: 2 }, detalle: 'Apuntá a una planta que está creciendo y avanza una etapa. A un brote de árbol lo hace árbol. Cada planta responde una vez por minuto', mejora: 'alcanza a más plantas de alrededor' },
  { id: 'raices', nombre: 'Raíces', signo: '🌿', color: '#9a7a4a', cuesta: 20, escuela: { ciudad: 'bosque', corazones: 4 }, detalle: 'Agarran del piso al monstruo que mires, aunque esté lejos. No puede caminar, pero si te acercás te pega', mejora: 'llegan más lejos, aguantan más y agarran a los que estén cerca' },
  { id: 'sueno', nombre: 'Sueño', signo: '💤', color: '#c7a6e8', cuesta: 26, escuela: { ciudad: 'hongos', corazones: 2 }, detalle: 'Esporas que duermen a los monstruos que tengas cerca, adelante. Un golpe los despierta', mejora: 'llega más lejos y duermen más tiempo' },
  { id: 'oido', nombre: 'Oído', signo: '👂', color: '#8fe0c8', cuesta: 20, escuela: { ciudad: 'hongos', corazones: 4 }, detalle: 'Por un rato ves a través de las paredes dónde hay cofres sin abrir y criaturas', mejora: 'oye desde más lejos y por más tiempo' },
  { id: 'escudo', nombre: 'Escudo', signo: '🛡️', color: '#a8d8ff', cuesta: 30, escuela: { ciudad: 'prisma', corazones: 2 }, detalle: 'Una luz que recibe los golpes por vos hasta que se gasta. De las caídas, la lava y el agua no cuida', mejora: 'aguanta más golpes y dura más' },
  { id: 'paso', nombre: 'Paso de luz', signo: '💫', color: '#e0c8ff', cuesta: 20, escuela: { ciudad: 'prisma', corazones: 4 }, detalle: 'Un salto en un parpadeo hacia donde mirás. No atraviesa paredes, y vuelve a servir al tocar el piso', mejora: 'llega más lejos' },
  { id: 'fuego', nombre: 'Bola de fuego', signo: '🔥', color: '#ff8a3a', cuesta: 28, escuela: { ciudad: 'volcan', corazones: 2 }, detalle: 'Estalla al chocar y lastima a los monstruos de alrededor. No rompe ni quema nada', mejora: 'pega más fuerte y estalla más grande' },
  { id: 'fundir', nombre: 'Fundir', signo: '♨️', color: '#ffb35a', cuesta: 18, escuela: { ciudad: 'volcan', corazones: 4 }, detalle: 'Hace lingote un mineral de los que llevás en la mochila, sin horno ni leña', mejora: 'funde más de una vez' },
  { id: 'cura', nombre: 'Pétalos', signo: '🌸', color: '#ffb7d0', cuesta: 30, escuela: { ciudad: 'cerezos', corazones: 2 }, detalle: 'Te cura un corazón', mejora: 'cura medio corazón más' },
  { id: 'farol', nombre: 'Farol guía', signo: '🏮', color: '#ffcf7a', cuesta: 16, escuela: { ciudad: 'cerezos', corazones: 4 }, detalle: 'Un farolito que va adelante y te lleva al lugar que seguís en el mapa. Si no seguís ninguno, te lleva a donde reaparecés. Otro clic lo apaga', mejora: 'dura más y alumbra más lejos' },
  { id: 'llama', nombre: 'Sexta Llama', signo: '🌟', color: '#fff3c4', cuesta: 40, final: true, detalle: 'Planta una llama de faro donde estás. Cerca de ella te curás de a poco, y a los monstruos los quema y los aleja', mejora: 'dura más y llega más lejos' },
];
/** Los que enseñan los faros. */
export const DE_FAROS: readonly Hechizo[] = HECHIZOS.filter((h) => !h.escuela && !h.final);
/** Los nombres de las ciudades que enseñan. */
export const ESCUELAS: Readonly<Record<string, string>> = { escarcha: 'Escarcha', bosque: 'Bosque', hongos: 'Hongos', prisma: 'Prisma', volcan: 'Volcanes', cerezos: 'Cerezos' };
export const deEscuela = (ciudad: string): Hechizo[] => HECHIZOS.filter((h) => h.escuela?.ciudad === ciudad);
export const hechizo = (id: Cual): Hechizo => HECHIZOS.find((h) => h.id === id)!;

/* ---- Lo que hace cada uno, en I, II y III ---- */
/** Con la varita del Círculo se pasa de III: mejora otro tanto. */
const por = (l: Tres, grado: number): number => (grado > 3 ? l[2] * 2 - l[1] : l[Math.max(1, grado) - 1]!);
export const chispa = (g: number) => ({ dano: por([1, 1, 2], g), lejos: por([16, 22, 26], g) });
export const luz = (g: number) => ({ dura: por([60, 100, 150], g), radio: por([10, 12, 14], g) });
export const atraer = (g: number) => ({ lejos: por([8, 11, 14], g) });
export const empujon = (g: number) => ({ lejos: por([5, 6, 7], g), fuerza: por([1.6, 2, 2.5], g) });
export const brisa = (g: number) => ({ adelante: por([7, 8.5, 10], g), arriba: por([7, 7.5, 8], g) });
export const helada = (g: number) => ({ lejos: por([5, 6.5, 8], g), dura: por([2.5, 3.5, 4.5], g) });
export const puente = (g: number) => ({ largo: por([6, 9, 12], g), dura: por([12, 16, 20], g) });
export const brote = (g: number) => ({ plantas: por([1, 3, 5], g), lejos: por([0.5, 2.3, 3.2], g) });
export const raices = (g: number) => ({ lejos: por([14, 17, 20], g), dura: por([4, 5.5, 7], g), ancho: por([1.5, 2.2, 3], g) });
export const sueno = (g: number) => ({ lejos: por([4.5, 5.5, 7], g), dura: por([8, 11, 14], g) });
export const oido = (g: number) => ({ lejos: por([18, 24, 30], g), dura: por([12, 16, 20], g) });
export const escudo = (g: number) => ({ aguanta: por([4, 6, 8], g), dura: por([20, 30, 40], g) });
export const paso = (g: number) => ({ lejos: por([6, 8, 10], g) });
export const fuego = (g: number) => ({ dano: por([3, 4, 5], g), radio: por([2, 2.5, 3], g), lejos: por([20, 24, 28], g) });
export const fundir = (g: number) => ({ cuantos: por([1, 2, 3], g) });
/** En medios corazones. */
export const cura = (g: number) => ({ puntos: por([2, 3, 4], g) });
export const farol = (g: number) => ({ dura: por([60, 100, 150], g), radio: por([9, 11, 13], g) });
export const llama = (g: number) => ({ dura: por([15, 20, 26], g), radio: por([5, 6, 7], g) });

/* ---- Fulgor ---- */
/** Lo que entra con el primer faro, y lo que suma cada uno de los demás. */
const PRIMERO = 40, MAS = 15;
/** Lo que suma la Sexta Llama. */
export const SEXTA = 30;
export const tope = (faros: number): number => (faros > 0 ? PRIMERO + (faros - 1) * MAS : 0);
/** Lo que vuelve por segundo: a oscuras, al sol o cerca de una lámpara, y al lado de un faro. */
export const RECARGA = { oscuro: 1, luz: 5, faro: 15 } as const;
export type Lugar = keyof typeof RECARGA;

/* ---- Maestría ---- */
/** Veces que hay que lanzarlo para llegar a II y a III. */
export const PASOS = [25, 90] as const;
export const gradoDe = (usos: number): 1 | 2 | 3 => (usos >= PASOS[1] ? 3 : usos >= PASOS[0] ? 2 : 1);
export const ROMANOS = ['', 'I', 'II', 'III'] as const;

export interface Guardado { /** Faros que ya enseñaron lo suyo. */ faros: number; fulgor: number; elegido: Cual; usos: Partial<Record<Cual, number>>; /** Los que enseñaron las ciudades. Las primeras partidas con magia no lo tienen. */ ciudades?: Cual[]; /** Si encendió la Sexta Llama, y las varitas legendarias que tuvo alguna vez. */ sexta?: boolean; varitas?: Legendaria[] }
const numero = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);

/** Lo que sabe quien juega. No sabe nada de dibujo ni de teclas. */
export class Magia {
  faros = 0;
  fulgor = 0;
  elegido: Cual = 'chispa';
  readonly usos: Record<Cual, number> = { chispa: 0, luz: 0, atraer: 0, empujon: 0, brisa: 0, helada: 0, puente: 0, brote: 0, raices: 0, sueno: 0, oido: 0, escudo: 0, paso: 0, fuego: 0, fundir: 0, cura: 0, farol: 0, llama: 0 };
  sexta = false;
  readonly varitas = new Set<Legendaria>();
  private ciudades = new Set<Cual>();

  constructor(g?: unknown) {
    const d = (g && typeof g === 'object' ? g : {}) as Partial<Guardado>;
    this.faros = Math.floor(numero(d.faros, DE_FAROS.length));
    if (Array.isArray(d.ciudades)) for (const h of HECHIZOS) if (h.escuela && d.ciudades.includes(h.id)) this.ciudades.add(h.id);
    this.sexta = d.sexta === true && this.faros > 0;
    if (Array.isArray(d.varitas)) for (const v of LEGENDARIAS) if (d.varitas.includes(v)) this.varitas.add(v);
    this.fulgor = numero(d.fulgor, this.max);
    for (const id of IDS) this.usos[id] = Math.floor(numero(d.usos?.[id], 1e6));
    if (d.elegido && this.sabe(d.elegido)) this.elegido = d.elegido;
  }
  get max(): number { return tope(this.faros) + (this.sexta ? SEXTA : 0); }
  /** Cuántos aprendió en las ciudades. */
  get deCiudades(): number { return this.ciudades.size; }
  sabe(id: Cual): boolean { if (id === 'llama') return this.sexta; const i = DE_FAROS.findIndex((h) => h.id === id); return i >= 0 ? i < this.faros : this.ciudades.has(id); }
  grado(id: Cual): 1 | 2 | 3 { return gradoDe(this.usos[id]); }
  /** Aprende lo que corresponde a esa cantidad de faros encendidos. Devuelve lo nuevo. Nunca olvida. */
  aprender(faros: number): Hechizo[] {
    const antes = this.faros;
    this.faros = Math.max(antes, Math.min(DE_FAROS.length, faros));
    if (this.faros > antes) this.fulgor = this.max;
    return DE_FAROS.slice(antes, this.faros);
  }
  /** Lo próximo que puede enseñar esa ciudad, si queda algo. */
  proximo(ciudad: string): Hechizo | undefined { return deEscuela(ciudad).find((h) => !this.sabe(h.id)); }
  /** Aprende lo que esa ciudad enseña a quien tiene esos corazones. Sin varita, nada. Devuelve lo nuevo. */
  estudiar(ciudad: string, corazones: number): Hechizo[] {
    const nuevos = this.faros ? deEscuela(ciudad).filter((h) => !this.sabe(h.id) && corazones >= h.escuela!.corazones) : [];
    for (const h of nuevos) this.ciudades.add(h.id);
    return nuevos;
  }
  /** Enciende la Sexta Llama. Devuelve false si ya estaba. */
  encender(): boolean { if (this.sexta || !this.faros) return false; this.sexta = true; this.fulgor = this.max; return true; }
  /** `por` es lo que ahorra la varita. */
  alcanza(id: Cual, por = 1): boolean { return this.fulgor >= hechizo(id).cuesta * por; }
  gastar(id: Cual, por = 1): void { this.fulgor = Math.max(0, this.fulgor - hechizo(id).cuesta * por); }
  /** Lo anota como practicado. Devuelve el grado nuevo, si subió. */
  practicar(id: Cual): 2 | 3 | null {
    const antes = this.grado(id);
    this.usos[id]++;
    const g = this.grado(id);
    return g > antes ? (g as 2 | 3) : null;
  }
  recargar(donde: Lugar, dt: number): void { this.fulgor = Math.min(this.max, this.fulgor + RECARGA[donde] * dt); }
  guardar(): Guardado { return { faros: this.faros, fulgor: Math.round(this.fulgor * 10) / 10, elegido: this.elegido, usos: { ...this.usos }, ciudades: IDS.filter((id) => this.ciudades.has(id)), sexta: this.sexta, varitas: LEGENDARIAS.filter((v) => this.varitas.has(v)) }; }
}
