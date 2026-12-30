import type { Dotes } from '../../motor/dotes';
import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import type { Cual } from '../cosido/dominios';
import { RIVALIDADES, TODOS } from '../senores/reglas';
import { type Pleito, PLEITOS } from './textos';

/** Las tres maneras de terminar. Ninguna rompe nada de lo construido, y se puede cambiar de idea. */
export type Final = 'descoser' | 'dejar' | 'gobernar';
export const FINALES: readonly Final[] = ['descoser', 'dejar', 'gobernar'];
/** Los que tienen una hebra para dar, estén o no en este mundo. La Costura no: es de donde salen todas. */
export const SENORES: readonly Cual[] = TODOS.filter((d) => d !== 'costura');
/** Qué prefiere cada señor. Nadie se enoja si no se hace lo suyo, pero a quien se le hace, lo agradece. */
export const QUIERE: Readonly<Partial<Record<Cual, Final>>> = { corona: 'gobernar', escarcha: 'gobernar', voltaje: 'descoser', selva: 'descoser', noche: 'descoser', canon: 'dejar', palmares: 'dejar', tinta: 'dejar', umbria: 'dejar', prisma: 'descoser', cerezo: 'gobernar', brasa: 'gobernar' };
export const votos = (f: Final): Cual[] => SENORES.filter((d) => QUIERE[d] === f);

/** Lo que da el primer final y los que se prueben después, lo que lo agradece quien lo quería, y cuánto se suma por ganar una batalla si el mundo quedó como estaba. */
export const PREMIO = { primero: 120, otro: 30 } as const, AGRADECE = 8, BATALLA = 25;
/** De lo de cada día: monedas con el retazo, monedas que manda cada señor que te abre la puerta, y lo que cuesta partir la diferencia. */
export const RETAZO = 10, TRIBUTO = 4, PARTIR = 12;
/** Lo que mueve la confianza un fallo: a quien se le da la razón, a quien no, y a los dos si se parte la diferencia. */
export const FALLO = { gana: 5, pierde: -3, ambos: 3 } as const;

export const DONES: Readonly<Record<Final, { nombre: string; que: string; da(d: Dotes): void }>> = {
  descoser: { nombre: 'Paso suelto', que: 'saltás un 12 % más alto', da: (d) => { d.salto *= 1.12; } },
  dejar: { nombre: 'Buen dobladillo', que: '12 de cada 100 veces, tu herramienta no se gasta', da: (d) => { d.cuida += 0.12; } },
  gobernar: { nombre: 'Mano en el hilo', que: 'llegás un bloque más lejos con la mano', da: (d) => { d.alcance += 1; } },
};

export interface Guardado {
  /** 0 nadie contó nada · 1 juntar las hebras · 2 la aguja ya está clavada. */
  fase: 0 | 1 | 2;
  hebras: Cual[];
  /** El medio del claro donde está la aguja. */
  sitio: Vec3 | null;
  eleccion: Final | null;
  /** Los finales que ya dieron su premio. */
  premiados: Final[];
  /** Ya se habló con ella. */
  conocida: boolean;
  /** Lo de hoy ya se recibió, y el pleito de hoy ya se falló. */
  cobrado: boolean;
  fallado: boolean;
  /** Días desde que se eligió: de quién es el retazo y qué pleito toca. */
  dias: number;
  /** Ya se brindó en la fiesta. */
  brindado: boolean;
}
export const nuevo = (): Guardado => ({ fase: 0, hebras: [], sitio: null, eleccion: null, premiados: [], conocida: false, cobrado: false, fallado: false, dias: 0, brindado: false });
export function leer(d: unknown): Guardado {
  const x = (d && typeof d === 'object' ? d : {}) as Partial<Guardado>, s = x.sitio, lista = <T>(l: unknown, de: readonly T[]): T[] => (Array.isArray(l) ? de.filter((q) => l.includes(q)) : []);
  const sitio = Array.isArray(s) && s.length === 3 && s.every(Number.isFinite) ? ([...s] as Vec3) : null, eleccion = FINALES.includes(x.eleccion as Final) ? x.eleccion! : null;
  return {
    fase: eleccion || x.fase === 2 ? 2 : x.fase === 1 ? 1 : 0, hebras: lista(x.hebras, SENORES), sitio, eleccion, premiados: lista(x.premiados, FINALES),
    conocida: !!x.conocida || !!eleccion, cobrado: !!x.cobrado, fallado: !!x.fallado, dias: Number.isFinite(x.dias) ? Math.max(0, Math.floor(x.dias!)) : 0, brindado: !!x.brindado && !!eleccion,
  };
}
export function amanecer(g: Guardado): void { g.cobrado = g.fallado = false; if (g.eleccion) g.dias++; }
/** Se hizo. Devuelve si es la primera vez que se termina así, y las monedas que da. */
export function elegir(g: Guardado, f: Final): { estrena: boolean; paga: number } {
  const estrena = !g.premiados.includes(f), paga = !estrena ? 0 : g.premiados.length ? PREMIO.otro : PREMIO.primero;
  if (estrena) g.premiados.push(f);
  // Cambiar de idea no da dos veces lo de un mismo día.
  g.eleccion = f;
  return { estrena, paga };
}
/** De quién es el retazo de hoy, y qué pleito toca, entre los que hay en este mundo. */
export const retazoDe = (g: Guardado, hay: readonly Cual[]): Cual => { const l = SENORES.filter((d) => hay.includes(d)); return l[g.dias % l.length]!; };
export function pleitoDe(g: Guardado, hay: readonly Cual[]): Pleito & { de: Cual; con: Cual } {
  const l = PLEITOS.flatMap((p) => { const q = RIVALIDADES.find((x) => x.id === p.entre)!; return hay.includes(q.a) && hay.includes(q.b) ? [{ ...p, de: q.a, con: q.b }] : []; });
  return l[g.dias % l.length]!;
}

/** Lo que comparte con otros paquetes, en `juego.datos.costurera`. */
export interface CostureraViva {
  readonly eleccion: Final | null;
  /** 0: nadie contó nada; 1: se juntan las hebras; 2: la Costurera ya vino. */
  readonly fase: 0 | 1 | 2;
  /** Dónde está la aguja, si ya cayó. */
  readonly sitio: Readonly<Vec3> | null;
  /** Hay fiesta alrededor de la aguja: Retal, los señores y quien tiene lugar están ahí. */
  readonly deFiesta: boolean;
  /** Se sale a juntar hebras. */
  empezar(): void;
  /** Suma la hebra de ese dominio. False si ya estaba, o si ya no hace falta. */
  dar(d: Cual): boolean;
}
export const costureraDe = (j: Juego): CostureraViva | undefined => j.datos.costurera as CostureraViva | undefined;
export const eleccionDe = (j: Juego): Final | null => costureraDe(j)?.eleccion ?? null;
