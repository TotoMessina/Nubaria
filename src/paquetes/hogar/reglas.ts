import { PLATOS } from '../cocina/platos';
import { COMIDA } from '../pueblo/economia';
import type { Datos } from '../pueblo/gente';
import { CRECE } from '../pueblo/vida';
import type { Caracter } from '../trato/reglas';

/* ---- Noviazgo ---- */
/** Corazones y chispa para ponerse de novios. Con una amistad entera alcanza, aunque nunca se haya coqueteado. */
export const NOVIOS = 3, CHISPA_NOVIOS = 40, INTIMOS = 5;
export const aceptaNovios = (corazones: number, chispa: number): boolean => corazones >= INTIMOS || (corazones >= NOVIOS && chispa >= CHISPA_NOVIOS);

/* ---- La convivencia ---- */
export type Tarea = 'juntos' | 'cocina' | 'huerta' | 'afuera' | 'crianza';
export const TAREAS: Readonly<Record<Tarea, { nombre: string; dice: string; /** Lo que cansa por día a la pareja. */ cansa: number }>> = {
  juntos: { nombre: 'Tomárselo con calma', dice: 'Descansa, y las mañanas son para ustedes.', cansa: -2 },
  cocina: { nombre: 'Cocinar', dice: 'Cada mañana te deja un plato hecho.', cansa: 2 },
  huerta: { nombre: 'Ocuparse de la huerta', dice: 'Cada mañana te deja algo de la cosecha.', cansa: 2 },
  afuera: { nombre: 'Hacer trabajos afuera', dice: 'Cada mañana trae unas monedas. Es lo que más cansa.', cansa: 4 },
  crianza: { nombre: 'Cuidar a los hijos', dice: 'Aprenden algo todos los días, aunque no estés.', cansa: 2 },
};
/** Monedas por día de trabajar afuera. */
export const GANA = 8;
/** De 0 a 100: con cuánto empieza, desde cuándo hay roces y desde cuándo ayuda con la casa. */
export const EMPIEZA = 70, ROCES = 40, AYUDA = 20, UNIDOS = 75;
export const comoEstan = (n: number): string => (n >= UNIDOS ? 'más cerca que nunca' : n >= ROCES ? 'en paz' : n >= AYUDA ? 'con roces' : 'distantes');
export type Gesto = 'abrazo' | 'beso' | 'escuchar' | 'chiste' | 'elogio' | 'jugar' | 'coqueteo' | 'regalar' | 'comida' | 'cita' | 'dormir' | 'desayuno' | 'cena' | 'ayudar' | 'boda' | 'arreglo' | 'aniversario';
/** Lo que acerca cada cosa. Cuenta una vez por día. */
const ACERCA: Readonly<Record<Gesto, number>> = { abrazo: 3, beso: 4, escuchar: 3, chiste: 2, elogio: 2, jugar: 2, coqueteo: 2, regalar: 6, comida: 6, cita: 12, dormir: 2, desayuno: 4, cena: 5, ayudar: 5, boda: 25, arreglo: 25, aniversario: 12 };
export const esGesto = (t: string): t is Gesto => t in ACERCA;
/** Lo que baja solo cada noche, y de más si ese día no hubo ni un gesto. Discutir y los celos también alejan. */
const DESGASTE = 3, OLVIDO = 5;
export const DISCUTIR = 7, CELOS = 12, OLVIDAR = 10;
/** Días entre un aniversario y otro. */
export const ANIVERSARIO = 10;

/** Para cuántos alcanza cada comida en la mesa: lo que cuenta el pueblo y, además, todo lo que se cocina. */
export const RACIONES: Readonly<Record<string, number>> = { ...Object.fromEntries(PLATOS.flatMap(({ id, nuevo }) => (nuevo ? [[id, Math.max(1, Math.round(nuevo.cura / 4))]] : []))), ...COMIDA };

export type Motivo = 'olvido' | 'cansancio' | 'celos' | 'discusion' | 'aniversario' | 'pavada';
export type Salida = 'escuchar' | 'disculpa' | 'broma' | 'plan';
export interface Roce { motivo: Motivo; dia: number; /** El último día que se habló y no alcanzó. */ hablo: number }

/* ---- La crianza ---- */
export type Veta = 'alegria' | 'curiosidad' | 'mana' | 'coraje';
export const VETAS: Readonly<Record<Veta, { nombre: string; signo: string; hacer: string; pide: string; /** Oficios que le van a quien crece así. */ oficios: readonly string[]; crecio: string }>> = {
  alegria: { nombre: 'Alegría', signo: '🎶', hacer: 'Cantar y hacer payasadas', pide: 'cantar y hacer payasadas', oficios: ['cocina', 'telar'], crecio: 'Contagia las ganas a quien tenga cerca' },
  curiosidad: { nombre: 'Curiosidad', signo: '📖', hacer: 'Leerle un cuento', pide: 'que le leas un cuento', oficios: ['faroles', 'huerta'], crecio: 'No deja de preguntar cómo funciona todo' },
  mana: { nombre: 'Maña', signo: '🔨', hacer: 'Enseñarle a construir', pide: 'construir algo con vos', oficios: ['carpinteria', 'obra', 'molino'], crecio: 'Arregla cualquier cosa con dos maderas' },
  coraje: { nombre: 'Coraje', signo: '🧭', hacer: 'Correr una carrera', pide: 'correr una carrera', oficios: ['pesca', 'cantera'], crecio: 'No hay cueva que le dé miedo' },
};
const LISTA = Object.keys(VETAS) as Veta[];
export type Etapa = 'bebe' | 'infancia' | 'adolescencia' | 'grande';
export const etapaDe = (d: Pick<Datos, 'edad'>): Etapa => (d.edad === undefined ? 'grande' : d.edad < 0 ? 'bebe' : d.edad < CRECE - 2 ? 'infancia' : 'adolescencia');
export const ETAPAS: Readonly<Record<Etapa, string>> = { bebe: 'bebé', infancia: 'en la infancia', adolescencia: 'en la adolescencia', grande: 'ya vive su vida' };
/** Cosas por día que se le enseñan, puntos de cada una, lo que suma si era lo que quería, y lo que suma lo que se hace de paseo. */
export const POR_DIA = 2, ENSENA = 3, QUERIA = 2, DE_PASEO = 1, MAX_PASEO = 3;
export interface Crianza { puntos: Record<Veta, number>; hoy: Veta[]; /** Lo que ganó hoy andando con vos. */ paseo: number; /** Lo que tiene ganas de hacer hoy. */ pide: Veta | null; /** Días de bebé en que se lo cuidó, y si hoy ya se hizo. */ mimos: number; mimado: boolean }
export const crianzaNueva = (): Crianza => ({ puntos: { alegria: 0, curiosidad: 0, mana: 0, coraje: 0 }, hoy: [], paseo: 0, pide: null, mimos: 0, mimado: false });
/** Lo que enseña hacer cada cosa mientras se anda de paseo. Los nombres son los de `logro`. */
export const VIO: Readonly<Record<string, Veta>> = { cueva: 'coraje', cofre: 'coraje', vencer: 'coraje', nadar: 'coraje', faro: 'curiosidad', mimo: 'curiosidad', conocer: 'curiosidad', construir: 'mana', cosechar: 'mana', cocinar: 'mana', pescar: 'mana', publico: 'alegria', planear: 'alegria', visita: 'alegria' };

export interface Guardado {
  dia: number;
  /** `idDe` de quien está de novio con quien juega, y desde qué día. */
  novio: string | null; desde: number;
  /** Con quién vive, desde cuándo se cuenta, y si ya festejaron el casamiento. */
  con: string | null; juntos: number; boda: boolean;
  armonia: number; tarea: Tarea; hoy: Gesto[];
  roce: Roce | null;
  hijos: Record<string, Crianza>;
  /** Lo que alguien dejó en la mesa de casa y todavía no se encontró. */
  deja: { id: string; k: number; de: string }[];
}
export const nuevo = (): Guardado => ({ dia: 0, novio: null, desde: 0, con: null, juntos: 0, boda: false, armonia: EMPIEZA, tarea: 'juntos', hoy: [], roce: null, hijos: {}, deja: [] });
/** Lee lo guardado, sin dar por hecho que esté todo. */
export function leer(d: unknown): Guardado {
  const g = { ...nuevo(), ...(d as Partial<Guardado> | undefined) };
  g.armonia = tope(Number(g.armonia) || 0);
  if (!(g.tarea in TAREAS)) g.tarea = 'juntos';
  g.hoy = Array.isArray(g.hoy) ? g.hoy.filter(esGesto) : [];
  g.deja = Array.isArray(g.deja) ? g.deja.filter((x) => typeof x?.id === 'string' && x.k > 0) : [];
  g.hijos = Object.fromEntries(Object.entries(g.hijos ?? {}).map(([id, c]) => { const n = crianzaNueva(); return [id, { ...n, ...c, puntos: { ...n.puntos, ...c?.puntos }, hoy: (c?.hoy ?? []).filter((v) => v in VETAS), pide: c?.pide && c.pide in VETAS ? c.pide : null }]; }));
  return g;
}
const tope = (n: number) => Math.max(0, Math.min(100, n));
/** Empieza a vivir con alguien. */
export function mudarse(g: Guardado, id: string, dia: number): void { Object.assign(g, { novio: null, con: id, juntos: dia, boda: false, armonia: EMPIEZA, tarea: 'juntos', hoy: [], roce: null }); }
/** Un gesto con la pareja. Devuelve lo que sumó: lo mismo dos veces el mismo día no suma. */
export function acercarse(g: Guardado, que: Gesto): number {
  if (g.hoy.includes(que)) return 0;
  g.hoy.push(que);
  const antes = g.armonia;
  g.armonia = tope(antes + ACERCA[que]);
  return g.armonia - antes;
}
export function alejarse(g: Guardado, puntos: number): void { g.armonia = tope(g.armonia - puntos); }
export const cumplen = (g: Guardado, dia: number): boolean => !!g.con && dia > g.juntos && (dia - g.juntos) % ANIVERSARIO === 0;
/** Lo que vale como festejo de un aniversario. */
export const FESTEJA: readonly Gesto[] = ['regalar', 'cita', 'cena', 'comida'];

/** Una mañana en pareja. Devuelve lo que hay para contar. */
export function amanecerPareja(g: Guardado, dia: number, azar: () => number): { olvido: boolean; roce: Roce | null } {
  // El festejo se mira sobre el día que terminó.
  const olvido = cumplen(g, dia - 1) && !g.hoy.some((x) => FESTEJA.includes(x)), solo = !g.hoy.some((x) => x !== 'dormir');
  alejarse(g, DESGASTE + TAREAS[g.tarea].cansa + (solo ? OLVIDO : 0) + (olvido ? OLVIDAR : 0));
  g.hoy = [];
  let roce: Roce | null = null;
  if (!g.roce && (olvido || (g.armonia < ROCES && azar() < 0.6))) roce = g.roce = { motivo: olvido ? 'aniversario' : TAREAS[g.tarea].cansa > 2 ? 'cansancio' : solo ? 'olvido' : 'pavada', dia, hablo: -1 };
  return { olvido, roce };
}
/** Lo que mejor le cae a cada motivo, y a cada forma de ser. */
const MOTIVOS: Readonly<Record<Motivo, Partial<Record<Salida, number>>>> = {
  olvido: { plan: 0.4, disculpa: 0.2, broma: -0.2 }, cansancio: { plan: 0.4, escuchar: 0.3, broma: -0.1 }, celos: { escuchar: 0.3, disculpa: 0.3, broma: -0.4 },
  discusion: { disculpa: 0.4, escuchar: 0.2 }, aniversario: { disculpa: 0.3, plan: 0.4, broma: -0.4 }, pavada: { broma: 0.4, escuchar: 0.2 },
};
const FORMAS: Readonly<Record<Caracter, Partial<Record<Salida, number>>>> = { alegre: { broma: 0.3 }, timido: { escuchar: 0.3, broma: -0.2 }, grunon: { disculpa: 0.2, escuchar: 0.1, broma: -0.3 }, romantico: { plan: 0.3, disculpa: 0.1 }, curioso: { escuchar: 0.1, broma: 0.2 }, tranquilo: { escuchar: 0.3 } };
export const chanceArreglo = (m: Motivo, c: Caracter, s: Salida): number => Math.max(0.1, Math.min(0.95, 0.4 + (MOTIVOS[m][s] ?? 0) + (FORMAS[c][s] ?? 0)));
/** Hablar de lo que pasa. Una vez por día. */
export function arreglar(g: Guardado, c: Caracter, s: Salida, dia: number, azar: () => number): boolean {
  if (!g.roce || g.roce.hablo === dia) return false;
  g.roce.hablo = dia;
  if (azar() >= chanceArreglo(g.roce.motivo, c, s)) { alejarse(g, 2); return false; }
  g.roce = null;
  acercarse(g, 'arreglo');
  return true;
}

/* ---- Los hijos ---- */
export const crianzaDe = (g: Guardado, id: string): Crianza => (g.hijos[id] ??= crianzaNueva());
/** Por qué hoy no se le puede enseñar eso, o vacío. */
export const traba = (c: Crianza, v: Veta): string => (c.hoy.includes(v) ? 'Hoy ya lo hicieron' : c.hoy.length >= POR_DIA ? 'Por hoy ya está' : '');
/** Hacen algo juntos. Devuelve los puntos, o 0 si hoy ya no se puede. */
export function ensenar(c: Crianza, v: Veta): number {
  if (traba(c, v)) return 0;
  const k = ENSENA + (c.pide === v ? QUERIA : 0);
  c.hoy.push(v);
  c.puntos[v] += k;
  if (c.pide === v) c.pide = null;
  return k;
}
/** Vio algo mientras paseaba con quien juega. */
export function mirar(c: Crianza, que: string): Veta | null {
  const v = VIO[que];
  if (!v || c.paseo >= MAX_PASEO) return null;
  c.paseo++;
  c.puntos[v] += DE_PASEO;
  return v;
}
/** Una mañana en la vida de un hijo: `ayer` es la etapa del día que terminó. `ayuda`: la otra parte de la pareja se ocupa. */
export function amanecerHijo(c: Crianza, ayer: Etapa, etapa: Etapa, ayuda: boolean, azar: () => number): void {
  if (ayer === 'bebe') { if (c.mimado || ayuda) c.mimos++; } else if (ayuda && c.hoy.length < POR_DIA) c.puntos[LISTA[Math.floor(azar() * 4)]!] += 1;
  Object.assign(c, { hoy: [], paseo: 0, mimado: false, pide: (etapa === 'infancia' || etapa === 'adolescencia') && azar() < 0.65 ? LISTA[Math.floor(azar() * 4)]! : null });
}
export const totalDe = (c: Crianza): number => LISTA.reduce((s, v) => s + c.puntos[v], 0);
/** En lo que más creció. Sin nada aprendido, ninguna. */
export function vetaDe(c: Crianza): Veta | null { const v = LISTA.reduce((a, b) => (c.puntos[b] > c.puntos[a] ? b : a)); return c.puntos[v] ? v : null; }
/** Puntos para que empiece su oficio sabiendo, y para que lo haga como nadie. */
export const SABE = 10, MAESTRO = 22;
/** Cómo sale a la vida: de qué trabaja, qué tan bien, y cuánto te quiere de más. */
export function crecer(c: Crianza, posible: (oficio: string) => boolean, azar: () => number): { veta: Veta | null; oficio: string | null; nivel: number; carino: number } {
  const veta = vetaDe(c), n = totalDe(c) + c.mimos * 2, l = veta ? VETAS[veta].oficios.filter(posible) : [];
  return { veta, oficio: l.length ? l[Math.floor(azar() * l.length)]! : null, nivel: n >= MAESTRO ? 2 : n >= SABE ? 1 : 0, carino: Math.min(40, n * 2) };
}
/** Cada cuántos días trae algo quien ya creció. */
export const VUELVE = 4;
export const TRAE: Readonly<Record<Veta, readonly (readonly [string, number])[]>> = {
  alegria: [['cocina:pastafrola', 1], ['jardin:compota', 2]], curiosidad: [['prisma:cristal', 2], ['cuevas:cristal', 2], ['base:lampara', 2]],
  mana: [['maquinas:chapa', 1], ['base:tabla', 12]], coraje: [['horizonte:oro', 2], ['pesca:brumina', 3], ['base:pizarra', 8]],
};
