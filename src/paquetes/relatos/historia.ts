import type * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import type { Habitante } from '../ciudades/vida';
import { pieCerca } from '../costurera/claro';
import { alcanzar, parable } from '../pueblo/caminos';
import type { Cosido } from '../cosido/tejido';
import type { Con, Guardado } from './reglas';

export type Opciones = Dialogo['opciones'];
/** Lo que las historias le piden a quien las lleva. */
export interface Mesa {
  /** El medio de la ciudad, o la sede de quien manda donde no hay ciudad. */
  centro(j: Juego, d: Con): Vec3 | null;
  g(): Guardado;
  ciudad(j: Juego, d: Con): Ciudad | undefined;
  /** Abre una charla con el color del dominio. */
  decir(j: Juego, d: Con, nombre: string, oficio: string, parrafos: readonly string[], opciones: Opciones): void;
  /** Pasa al paso que sigue: lo anota, lo hace sonar y mueve la marca. */
  avanza(j: Juego, d: Con, paso: number): void;
  /** Algo cambió adentro de un paso: se guarda y se mueve la marca. */
  anota(j: Juego, d: Con): void;
  tarjeta(v: { titulo: string; grande: string; parte: number; apura: boolean } | null): void;
}
export interface Historia {
  /** Lo que hay que preparar al empezarla. */
  empieza(j: Juego): void;
  /** Qué hay que ir a ver ahora. */
  meta(j: Juego): { nombre: string; detalle: string; pos: Readonly<Vec3> } | null;
  /** Cuánto va, para la nota. */
  van(): string;
  /** Lo que alguien de esa ciudad suma a su charla. */
  persona(j: Juego, h: Habitante): Opciones;
  /** Lo que se puede hacer con quien manda ahí en un paso del medio. */
  senor(j: Juego, nombre: string, volver: () => void): Opciones;
  actualizar(j: Juego, dt: number): void;
  /** Lo dibujado se fue con el mundo anterior. */
  olvidar(): void;
}

export const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const medio = (p: Readonly<Vec3>, h = 0): Vec3 => [p[0] + 0.5, p[1] + h, p[2] + 0.5];
export const acorde = (...tonos: number[]): void => tonos.forEach((tono, i) => sonar({ tono, dura: 0.45, onda: 'triangle', volumen: 0.08, demora: i * 0.11 }));
/** Dónde trabaja alguien de esa ciudad. */
export const puestoDe = (c: Ciudad | undefined, rol: string | undefined): Vec3 | null => { const p = c && CULTURAS[c.cultura]!.roles.find((x) => x.id === rol)?.puesto; return (p && c.lugares[p]?.[0]) || null; };
export const oficioDe = (c: Ciudad | undefined, rol: string | undefined): string => (c && CULTURAS[c.cultura]!.roles.find((x) => x.id === rol)?.oficio) || '';

/** Lo que una historia tiene puesto en el mundo: se saca todo junto. */
export class Escena {
  private cosas = new Set<THREE.Object3D>();
  private charlas = new Set<Interactuable>();
  private blancos = new Set<Golpeable>();
  constructor(private j: Juego) {}
  poner<T extends THREE.Object3D>(o: T): T { this.cosas.add(o); this.j.render.objetos.add(o); return o; }
  sacar(o: THREE.Object3D): void { this.cosas.delete(o); o.removeFromParent(); }
  charla(i: Interactuable): Interactuable { this.charlas.add(i); this.j.interactuables.add(i); return i; }
  callar(i: Interactuable | null): void { if (i) { this.charlas.delete(i); this.j.interactuables.delete(i); } }
  blanco(b: Golpeable): Golpeable { this.blancos.add(b); this.j.golpeables.add(b); return b; }
  salvar(b: Golpeable): void { this.blancos.delete(b); this.j.golpeables.delete(b); }
  limpiar(): void { for (const b of this.blancos) this.j.golpeables.delete(b); this.blancos.clear(); for (const o of this.cosas) o.removeFromParent(); for (const i of this.charlas) this.j.interactuables.delete(i); this.cosas.clear(); this.charlas.clear(); }
}

/** Dónde pararse al lado de lo que hay en la plaza, a su misma altura: nunca encima. */
export function alLado(m: Mundo, [x, y, z]: Readonly<Vec3>): Vec3 | null {
  let mejor: Vec3 | null = null, d = Infinity;
  for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const e = Math.hypot(a, b); if (e >= 1 && e < d && parable(m, x + a, y, z + b)) { d = e; mejor = [x + a, y, z + b]; } }
  return mejor ?? pieCerca(m, [x, y, z]);
}
/**
 * Un camino a pie desde un lugar de la ciudad hasta otro, afuera y con espacio alrededor. Es siempre el mismo en la misma partida,
 * mientras no se construya en el medio. Null si no se puede salir.
 */
export function senda(m: Mundo, c: Pick<Ciudad, 'centro'>, de: Readonly<Vec3>, cerca: number, lejos: number, semilla: number, esDeAca: (x: number, z: number) => boolean, sube = 0): Vec3[] | null {
  const sale = alLado(m, de);
  if (!sale) return null;
  const a = alcanzar(m, sale, 45_000), k = Math.abs(semilla) % 11, pies = new Set(a.lugares.map((p) => m.indice(...p)));
  // Cuántas celdas de alrededor se pueden pisar: cuanto más parejo, mejor para lo que va a pasar ahí.
  const lugar = ([x, y, z]: Vec3): number => { let n = 0; for (let b = -3; b <= 3; b++) for (let d = -3; d <= 3; d++) if ([0, 1, -1].some((h) => m.dentro(x + d, y + h, z + b) && pies.has(m.indice(x + d, y + h, z + b)))) n++; return n; };
  let mejor: Vec3 | null = null, nota = -Infinity;
  for (let i = k; i < a.lugares.length; i += 11) {
    const p = a.lugares[i]!, d = plano(p, c.centro);
    if (d < cerca || d > lejos || !esDeAca(p[0], p[2]) || m.liquido(...p) || m.cima(p[0], p[2]) > p[1] + 12) continue;
    // El rumbo depende de la partida; lo parejo pesa más.
    const n = lugar(p) + 6 * Math.cos(Math.atan2(p[2] - c.centro[2], p[0] - c.centro[0]) - k) + sube * (p[1] - c.centro[1]);
    if (n > nota) { nota = n; mejor = p; }
  }
  return mejor && a.ruta(mejor);
}
/** El camino que usa una historia, en su dominio: primero lejos, y si no hay, más cerca. `sube`: cuánto pesa que termine más alto. */
export function camino(j: Juego, c: Ciudad | Vec3 | null | undefined, d: Con, desde = 48, sube = 0): Vec3[] | null {
  if (!c) return null;
  const t = j.datos.cosido as Cosido | undefined, sede = Array.isArray(c), centro = sede ? c : c.centro, de = sede ? c : c.lugares.corazon?.[0] ?? c.centro;
  for (const [cerca, lejos] of [[desde, 92], [26, 95]] as const) { const l = senda(j.mundo, { centro }, de, cerca, lejos, j.semilla, (x, z) => t?.dominioEn(x, z)?.id === d, sube); if (l) return l; }
  return null;
}
/** Una de cada tantas paradas del camino, sin la primera, y siempre la última. */
export const paradas = (l: readonly Vec3[], cada: number): Vec3[] => { const r: Vec3[] = []; for (let i = cada; i < l.length - cada / 2; i += cada) r.push(l[i]!); r.push(l[l.length - 1]!); return r; };
/** Un lugar parejo cerca de otro, con `r` celdas libres para cada lado. */
export function hueco(m: Mundo, de: Readonly<Vec3>, r: number, cerca: number, lejos: number): Vec3 | null {
  const sale = alLado(m, de);
  if (!sale) return null;
  const l = alcanzar(m, sale, 1600).lugares.filter((p) => plano(p, de) >= cerca && plano(p, de) <= lejos && m.cima(p[0], p[2]) < p[1]);
  return l.find(([x, y, z]) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (!parable(m, x + a, y, z + b)) return false; return true; }) ?? null;
}
