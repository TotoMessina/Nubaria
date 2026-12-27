import type { Cosas } from '../pueblo/economia';

/** Una casilla del depósito: qué hay y cuánto. */
export type Casilla = [id: string, k: number] | null;
export type Tope = (id: string) => number;

/** Deja hasta `k` en esa casilla y devuelve cuántas entraron. */
export function poner(l: Casilla[], i: number, id: string, k: number, tope: Tope): number {
  const c = l[i];
  if (i < 0 || i >= l.length || (c && c[0] !== id)) return 0;
  const hay = c?.[1] ?? 0, n = Math.max(0, Math.min(k, tope(id) - hay));
  if (n) l[i] = [id, hay + n];
  return n;
}
export function sacar(l: Casilla[], i: number, k: number): number {
  const c = l[i];
  if (!c) return 0;
  const n = Math.min(k, c[1]);
  l[i] = n < c[1] ? [c[0], c[1] - n] : null;
  return n;
}
/** Mete hasta `k` donde entren: primero con las iguales. */
export function meter(l: Casilla[], id: string, k: number, tope: Tope): number {
  let n = 0;
  for (const llenas of [true, false]) l.forEach((c, i) => { if (n < k && !!c === llenas) n += poner(l, i, id, k - n, tope); });
  return n;
}
/** Lo que hay en total de cada cosa. */
export function contar(l: readonly Casilla[]): Cosas {
  const s: Cosas = {};
  for (const c of l) if (c) s[c[0]] = (s[c[0]] ?? 0) + c[1];
  return s;
}
/** Saca `k` de donde haya. Devuelve cuántas salieron. */
export function quitar(l: Casilla[], id: string, k: number): number {
  let n = 0;
  for (let i = l.length - 1; i >= 0 && n < k; i--) if (l[i]?.[0] === id) n += sacar(l, i, k - n);
  return n;
}
