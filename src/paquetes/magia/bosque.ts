import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import { idEtapa } from '../jardin/cultivo';
import { plantas } from '../jardin/plantas';
import { adelante } from './vuelo';

/** Segundos que una planta tarda en responder de nuevo: si no, la huerta entera saldría en un minuto. */
export const CANSADA = 60;

/** El bloque de cada planta que todavía crece, y en cuál se convierte. */
export function etapas(r: Registro): Map<number, string> {
  const l = new Map<number, string>();
  for (const p of plantas) for (const e of [1, 2] as const) if (r.existe(idEtapa(p, e))) l.set(r.num(idEtapa(p, e)), idEtapa(p, e === 1 ? 2 : 3));
  return l;
}
/** Las celdas a menos de `lejos` que cumplen, de la más cercana a la más lejana. */
export function cercanas(m: Mundo, [x, y, z]: Vec3, lejos: number, sirve: (num: number, pos: Vec3) => boolean): Vec3[] {
  const l: { pos: Vec3; d: number }[] = [], R = Math.ceil(lejos);
  for (let b = y - 1; b <= y + 1; b++) for (let c = z - R; c <= z + R; c++) for (let a = x - R; a <= x + R; a++) {
    const d = Math.hypot(a - x, b - y, c - z);
    if (d <= lejos && m.dentro(a, b, c) && sirve(m.get(a, b, c), [a, b, c])) l.push({ pos: [a, b, c], d });
  }
  return l.sort((p, q) => p.d - q.d).map((p) => p.pos);
}

/** Cuánto hay que apuntarle a un monstruo, de 0 a 1. */
const PUNTERIA = 0.94;
export interface Agarre { /** Los que quedan agarrados. */ van: Golpeable[]; /** Había alguno en la mira, pero no camina por el piso. */ vuela: boolean }
/** El monstruo que está en la mira y los que tenga cerca. */
export function agarrar(m: Mundo, ojos: Vec3, mirada: Vec3, vivos: Iterable<Golpeable>, lejos: number, ancho: number): Agarre {
  const ven = adelante(m, ojos, mirada, vivos, lejos), punto = (d: Vec3) => d.reduce((s, v, i) => s + v * mirada[i]!, 0);
  const mira = ven.filter((v) => punto(v.dir) >= PUNTERIA).sort((a, b) => punto(b.dir) - punto(a.dir)), uno = mira.find((v) => v.quien.atrapar)?.quien;
  if (!uno) return { van: [], vuela: mira.length > 0 };
  const c = uno.centro();
  return { van: ven.map((v) => v.quien).filter((g) => g.atrapar && Math.hypot(...g.centro().map((v, i) => v - c[i]!)) <= ancho), vuela: false };
}
