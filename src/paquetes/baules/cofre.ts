import { RUMBOS } from '../../motor/formas';
import type { Vec3 } from '../../motor/tipos';

export const CASILLAS = 27;
export type Pila = [id: string, k: number] | null;
export interface Guardado { pos: Vec3; cosas: Pila[]; /** El de al lado, si están unidos. */ con?: string }
/** Un cofre puesto en el mundo. */
export interface Cofre { pos: Vec3; rumbo: number; cosas: Pila[]; con: string | null }
export type Tope = (id: string) => number;

/** Todos los cofres de un mundo. No sabe nada de dibujo ni de la mochila. */
export class Cofres {
  readonly todos = new Map<string, Cofre>();
  constructor(g: readonly Guardado[] = [], existe: (id: string) => boolean = () => true) {
    for (const { pos, cosas, con } of g) this.todos.set(pos.join(), { pos, rumbo: -1, con: con ?? null, cosas: Array.from({ length: CASILLAS }, (_, i) => { const c = cosas[i]; return c && existe(c[0]) ? [c[0], c[1]] : null; }) });
  }
  guardar(): Guardado[] { return [...this.todos.values()].map(({ pos, cosas, con }) => ({ pos: [...pos], cosas: cosas.map((c) => c && [...c]), ...(con ? { con } : {}) })); }

  /** Pone al día la lista con los que hay. Dos al lado que miran para el mismo lado se unen. Devuelve los que ya no están. */
  leer(hay: readonly { pos: Vec3; rumbo: number }[]): Cofre[] {
    const estan = new Map(hay.map((h) => [h.pos.join(), h])), fuera = [...this.todos].filter(([k]) => !estan.has(k));
    for (const [k] of fuera) this.todos.delete(k);
    for (const [k, { pos, rumbo }] of estan) { const c = this.todos.get(k); if (c) c.rumbo = rumbo; else this.todos.set(k, { pos: [...pos], rumbo, con: null, cosas: Array.from({ length: CASILLAS }, () => null) }); }
    for (const [k, c] of this.todos) { const o = c.con ? this.todos.get(c.con) : undefined; if (!o || o.con !== k || o.rumbo !== c.rumbo) c.con = null; }
    for (const [k, c] of this.todos) {
      if (c.con) continue;
      const [dx, dz] = RUMBOS[c.rumbo]!;
      for (const s of [1, -1]) {
        const v = [c.pos[0] + dz * s, c.pos[1], c.pos[2] - dx * s].join(), o = this.todos.get(v);
        if (o && !o.con && o.rumbo === c.rumbo) { c.con = v; o.con = k; break; }
      }
    }
    return fuera.map(([, c]) => c);
  }
  /** Ese cofre y el que tenga unido, siempre en el mismo orden. */
  par(k: string): Cofre[] {
    const c = this.todos.get(k), o = c?.con ? this.todos.get(c.con) : undefined;
    return !c ? [] : !o ? [c] : [c, o].sort((a, b) => a.pos[0] - b.pos[0] || a.pos[2] - b.pos[2]);
  }
}

const lugar = (par: readonly Cofre[], i: number): [Pila[], number] | null => { const c = par[Math.floor(i / CASILLAS)]; return c ? [c.cosas, i % CASILLAS] : null; };
export const casillas = (par: readonly Cofre[]): Pila[] => par.flatMap((c) => c.cosas);
/** Deja hasta `k` en esa casilla y devuelve cuántas entraron. */
export function poner(par: readonly Cofre[], i: number, id: string, k: number, tope: Tope): number {
  const l = lugar(par, i), c = l && l[0][l[1]];
  if (!l || (c && c[0] !== id)) return 0;
  const hay = c?.[1] ?? 0, n = Math.max(0, Math.min(k, tope(id) - hay));
  if (n) l[0][l[1]] = [id, hay + n];
  return n;
}
export function sacar(par: readonly Cofre[], i: number, k: number): number {
  const l = lugar(par, i), c = l && l[0][l[1]];
  if (!l || !c) return 0;
  const n = Math.min(k, c[1]);
  l[0][l[1]] = n < c[1] ? [c[0], c[1] - n] : null;
  return n;
}
/** Mete hasta `k` donde entren: primero con las iguales. */
export function meter(par: readonly Cofre[], id: string, k: number, tope: Tope): number {
  let n = 0;
  const l = casillas(par);
  for (const llenas of [true, false]) l.forEach((c, i) => { if (n < k && !!c === llenas) n += poner(par, i, id, k - n, tope); });
  return n;
}
/** Junta las iguales y las acomoda. */
export function ordenar(par: readonly Cofre[], tope: Tope, compara: (a: string, b: string) => number): void {
  const suma = new Map<string, number>();
  for (const c of casillas(par)) if (c) suma.set(c[0], (suma.get(c[0]) ?? 0) + c[1]);
  for (const c of par) c.cosas.fill(null);
  let i = 0;
  for (const id of [...suma.keys()].sort(compara)) for (let k = suma.get(id)!; k > 0; i++) k -= poner(par, i, id, k, tope);
}
