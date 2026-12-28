import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { type Casa, reconocer } from '../pueblo/casas';
import { type Aldeano, type Clase, CLASES, TRABAJOS } from './reglas';

/** Metros alrededor del trono que son tus tierras. */
export const TIERRAS = 48;
/** Bloques alrededor de un espantapájaros que son su campo, plantas para que valga la pena, y piedra que necesita una cantera. */
export const CAMPO = 5, PLANTAS = 4, ROCA = 12, RADIO_ROCA = 3;
export interface Puesto { pos: Vec3; clase: Clase; /** Por qué todavía no sirve. */ falta: string }
export interface Vista { jergones: Vec3[]; /** Los que están en una casa que sirve. */ camas: Vec3[]; /** Qué le falta a la primera casa que no sirve. */ falta: Casa['falta']; puestos: Puesto[] }
export interface Numeros { jergon: number; puerta: number; piedra: number; puestos: ReadonlyMap<number, Clase>; esPlanta(n: number): boolean }

export const igual = (a: Readonly<Vec3> | null, b: Readonly<Vec3> | null): boolean => !!a && !!b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
/** Las celdas del campo de un espantapájaros. */
export function* campo([x, y, z]: Readonly<Vec3>): Generator<Vec3> { for (const h of [0, -1, 1]) for (let a = -CAMPO; a <= CAMPO; a++) for (let b = -CAMPO; b <= CAMPO; b++) yield [x + a, y + h, z + b]; }

/** Lo que hay en las tierras de un trono: casas con jergones y lugares de trabajo. */
export function recorrer(m: Mundo, trono: Readonly<Vec3>, n: Numeros): Vista {
  const v: Vista = { jergones: [], camas: [], falta: null, puestos: [] }, vistas = new Set<number>();
  for (const [i, num] of m.sueltos) {
    const clase = n.puestos.get(num);
    if (num !== n.jergon && !clase) continue;
    const pos = m.posicion(i);
    if (Math.max(Math.abs(pos[0] - trono[0]), Math.abs(pos[2] - trono[2])) > TIERRAS) continue;
    if (!clase) { v.jergones.push(pos); continue; }
    let falta = '';
    if (clase === 'campo') { let k = 0; for (const p of campo(pos)) if (m.dentro(...p) && n.esPlanta(m.get(...p))) k++; if (k < PLANTAS) falta = `hay que sembrar alrededor: ${k ? `tiene ${k} ${k === 1 ? 'planta' : 'plantas'} y necesita ${PLANTAS}` : `necesita ${PLANTAS} plantas o más`}`; }
    if (clase === 'cantera') { let k = 0; const [x, y, z] = pos; for (let a = -RADIO_ROCA; a <= RADIO_ROCA; a++) for (let b = -RADIO_ROCA; b <= RADIO_ROCA; b++) for (let h = -RADIO_ROCA; h <= RADIO_ROCA; h++) if (m.dentro(x + a, y + h, z + b) && m.get(x + a, y + h, z + b) === n.piedra) k++; if (k < ROCA) falta = 'va donde haya piedra cerca, por ejemplo al pie de un cerro'; }
    v.puestos.push({ pos, clase, falta });
  }
  for (const p of v.jergones) {
    if (vistas.has(m.indice(...p))) continue;
    const casa = reconocer(m, p, n.jergon, n.puerta);
    if (casa.falta) { v.falta ??= casa.falta; continue; }
    for (const c of casa.camas) { vistas.add(m.indice(...c)); v.camas.push(c); }
  }
  return v;
}
/** Cuántos lugares quedan en un puesto. */
export const libres = (p: Puesto, gente: readonly Aldeano[]): number => (p.falta ? 0 : TRABAJOS[p.clase].lugares - gente.filter((a) => igual(a.puesto, p.pos)).length);
/** Reparte camas y trabajo entre quienes no tienen. */
export function acomodar(gente: readonly Aldeano[], v: Vista): void {
  for (const a of gente) { if (a.casa && !v.camas.some((c) => igual(c, a.casa))) a.casa = null; if (a.puesto && !v.puestos.some((p) => igual(p.pos, a.puesto) && !p.falta)) { a.puesto = null; a.avance = 0; } }
  for (const a of gente) {
    a.casa ??= v.camas.find((c) => !gente.some((x) => igual(x.casa, c))) ?? null;
    // Primero la comida: el campo, después la muela y al final la cantera. Un segundo lugar en el mismo puesto va último.
    a.puesto ??= v.puestos.filter((p) => libres(p, gente) > 0).sort((p, q) => gente.filter((x) => igual(x.puesto, p.pos)).length - gente.filter((x) => igual(x.puesto, q.pos)).length || CLASES.indexOf(p.clase) - CLASES.indexOf(q.clase))[0]?.pos ?? null;
  }
}
