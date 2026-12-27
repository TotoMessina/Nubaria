import type { Juego } from '../../motor/juego';
import type { Cual as Necesidad } from '../necesidades/reglas';
import type { Cual as Talento } from '../talentos/reglas';
import type { Accion } from '../trato/reglas';

/** Lo que cambia un rasgo. Los que no están quedan como siempre. */
export interface Da {
  /** Por cuánto se multiplica lo que gasta y lo que llena cada necesidad. */
  gasta?: Partial<Record<Necesidad, number>>;
  llena?: Partial<Record<Necesidad, number>>;
  /** Lo que suma a que salga bien cada cosa de la rueda. */
  trato?: Partial<Record<Accion, number>>;
  /** Por cuánto se multiplica lo que se aprende de cada talento. */
  practica?: Partial<Record<Talento, number>>;
  /** Por cuánto se multiplica la rapidez, y la parte que descuentan las tiendas. */
  rapido?: number;
  rebaja?: number;
  /** Lo que divierte hacer ciertas cosas, por el nombre de su `logro`. */
  alegra?: Readonly<Record<string, number>>;
  /** Segundos de descanso de más al dormir. */
  descansa?: number;
}
export interface Rasgo { id: string; nombre: string; signo: string; bien: string; mal: string; /** Con cuál no puede ir. */ choca?: string; da: Da }
export const CUANTOS = 2;
/** Monedas que cuesta cambiar de forma de ser, una vez elegida. */
export const CAMBIAR = 40;
export const RASGOS: readonly Rasgo[] = [
  { id: 'fiesta', nombre: 'Alma de fiesta', signo: '🎉', choca: 'tranquila', bien: 'Le caés mejor a la gente, y verla te hace más bien', mal: 'La soledad te pesa antes',
    da: { trato: { chiste: 0.05, elogio: 0.05, jugar: 0.05, abrazo: 0.05 }, llena: { compania: 1.4 }, gasta: { compania: 1.35 } } },
  { id: 'tranquila', nombre: 'Vida tranquila', signo: '🌙', choca: 'fiesta', bien: 'Podés pasar días sin ver a nadie, y te aburrís menos', mal: 'Los elogios, abrazos y coqueteos te salen peor',
    da: { gasta: { compania: 0.5, diversion: 0.8 }, trato: { elogio: -0.05, abrazo: -0.05, coqueteo: -0.05 } } },
  { id: 'diente', nombre: 'Buen diente', signo: '🍲', bien: 'Cada comida te llena más, y comer te divierte', mal: 'Te da hambre antes', da: { llena: { hambre: 1.4 }, alegra: { comer: 8 }, gasta: { hambre: 1.25 } } },
  { id: 'sueno', nombre: 'Sueño pesado', signo: '😴', choca: 'piernas', bien: 'Dormir te deja descansar medio día más', mal: 'Sin ese descanso, te cansás antes', da: { descansa: 240, gasta: { energia: 1.2 } } },
  { id: 'piernas', nombre: 'Piernas inquietas', signo: '🏃', choca: 'sueno', bien: 'Caminás y trabajás más rápido, y te cansás menos', mal: 'Te ensuciás antes', da: { rapido: 1.06, gasta: { energia: 0.8, higiene: 1.4 } } },
  { id: 'limpias', nombre: 'Manos limpias', signo: '🧼', bien: 'Tardás el doble en necesitar un baño', mal: 'Te aburrís un poco antes', da: { gasta: { higiene: 0.5, diversion: 1.15 } } },
  { id: 'romantico', nombre: 'Corazón tierno', signo: '💘', bien: 'Los coqueteos y los besos te salen mejor', mal: 'Extrañás más a la gente', da: { trato: { coqueteo: 0.14, beso: 0.14 }, gasta: { compania: 1.2 } } },
  { id: 'chispa', nombre: 'Chispa', signo: '😜', bien: 'Tus chistes caen mejor, y aprendés humor más rápido', mal: 'No te toman tan en serio al elogiar o escuchar', da: { trato: { chiste: 0.1, jugar: 0.1, elogio: -0.05, escuchar: -0.05 }, practica: { humor: 1.5 } } },
  { id: 'cocina', nombre: 'Mano para la cocina', signo: '🍳', bien: 'Aprendés a cocinar más rápido, y te divierte', mal: 'Con tanto probar, te da hambre antes', da: { practica: { cocina: 1.6 }, alegra: { cocinar: 10 }, gasta: { hambre: 1.15 } } },
  { id: 'oido', nombre: 'Oído musical', signo: '🎸', bien: 'Aprendés guitarra más rápido, y que te escuchen te alegra', mal: 'Sin música, te aburrís antes', da: { practica: { guitarra: 1.6 }, alegra: { publico: 4 }, gasta: { diversion: 1.2 } } },
  { id: 'comercio', nombre: 'Ojo para los negocios', signo: '🪙', bien: 'Pagás un 10 % menos la ropa, los muebles y los vehículos', mal: 'Estar con gente te llena un poco menos', da: { rebaja: 0.1, llena: { compania: 0.85 } } },
  { id: 'aventura', nombre: 'Espíritu aventurero', signo: '🧭', bien: 'Las cuevas, los cofres y los faros te alegran el día', mal: 'En el camino te ensuciás más', da: { alegra: { cueva: 40, cofre: 25, faro: 40 }, gasta: { higiene: 1.2 } } },
];
export const rasgo = (id: string): Rasgo | undefined => RASGOS.find((x) => x.id === id);

export interface Guardado { nombre: string; rasgos: string[]; /** Ya pasó por la presentación. */ listo: boolean }
export const nuevo = (): Guardado => ({ nombre: '', rasgos: [], listo: false });
export const LARGO = 14;
/** Un nombre que se pueda mostrar en cualquier lado. */
export const limpiar = (t: unknown): string => (typeof t === 'string' ? [...t.replace(/[^\p{L}\p{M}\p{N} '’.-]/gu, '').replace(/\s+/g, ' ').trimStart()].slice(0, LARGO).join('') : '');
export function leer(d: unknown): Guardado {
  const g = d as Partial<Guardado> | undefined, l: string[] = [];
  for (const id of Array.isArray(g?.rasgos) ? g.rasgos : []) if (typeof id === 'string' && !poner(l, id).traba) l.push(id);
  return { nombre: limpiar(g?.nombre).trim(), rasgos: l, listo: !!g?.listo };
}
/** Elegir o sacar uno. `traba` dice por qué no se puede. */
export function poner(l: readonly string[], id: string): { lista: string[]; traba: string } {
  const x = rasgo(id), igual = [...l];
  if (!x) return { lista: igual, traba: 'No existe' };
  if (l.includes(id)) return { lista: l.filter((y) => y !== id), traba: '' };
  const contra = l.map(rasgo).find((y) => y?.choca === id);
  if (contra) return { lista: igual, traba: `No va con ${contra.nombre}` };
  return l.length >= CUANTOS ? { lista: igual, traba: 'Ya elegiste dos: sacá uno' } : { lista: [...l, id], traba: '' };
}
/** Junta lo que dan todos: lo que multiplica se multiplica, y lo que suma se suma. */
export function juntar(ids: readonly string[]): Required<Da> {
  const t: Required<Da> = { gasta: {}, llena: {}, trato: {}, practica: {}, rapido: 1, rebaja: 0, alegra: {}, descansa: 0 }, alegra: Record<string, number> = {};
  const por = <K extends string>(a: Partial<Record<K, number>>, b: Partial<Record<K, number>> = {}) => { for (const k of Object.keys(b) as K[]) a[k] = (a[k] ?? 1) * b[k]!; };
  for (const { da } of ids.map(rasgo).filter((x) => !!x)) {
    por(t.gasta, da.gasta); por(t.llena, da.llena); por(t.practica, da.practica);
    for (const k of Object.keys(da.trato ?? {}) as Accion[]) t.trato[k] = (t.trato[k] ?? 0) + da.trato![k]!;
    for (const [k, v] of Object.entries(da.alegra ?? {})) alegra[k] = (alegra[k] ?? 0) + v;
    t.rapido *= da.rapido ?? 1; t.rebaja += da.rebaja ?? 0; t.descansa += da.descansa ?? 0;
  }
  return { ...t, alegra };
}

/** Lo que se comparte con otros paquetes, en `juego.datos.personaje`. */
export interface PersonajeVivo {
  /** Vacío si no eligió. */
  readonly nombre: string;
  readonly rasgos: readonly string[];
  /** Lo que cuesta cambiar los rasgos ahora. */
  readonly cuesta: number;
  readonly rebaja: number;
  llamarse(nombre: string): void;
  /** Devuelve false si no alcanzan las monedas. */
  ser(rasgos: readonly string[]): boolean;
  /** Terminó de presentarse. */
  presentar(): void;
}
export const personajeDe = (j: Juego): PersonajeVivo | undefined => j.datos.personaje as PersonajeVivo | undefined;
/** Lo mismo que se iba a decir, a veces llamando a quien juega por su nombre. */
export function llamar(j: Juego, texto: string, seguido = 0.35, azar: () => number = Math.random): string {
  const n = personajeDe(j)?.nombre;
  return n && azar() < seguido ? `¡${n}! ${texto}` : texto;
}
