import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { reconocer, type Casa, type Falta } from './casas';
import type { Datos } from './gente';

/** Hasta dónde llega el pueblo desde el estandarte: a los costados, y hacia arriba o abajo. */
export const ALCANCE = 32, ALTURA = 22;
export const MAX_GENTE = 12, MAX_COLONIA = 8;
/** Segundos sin casa antes de irse. */
export const PACIENCIA = 480;

export interface Categoria { desde: number; nombre: string; premio: [id: string, cantidad: number][] }
/** Cómo se llama el lugar según cuánta gente vive, y lo que se festeja al llegar ahí. */
export const CATEGORIAS: readonly Categoria[] = [
  { desde: 0, nombre: 'Campamento', premio: [] },
  { desde: 1, nombre: 'Caserío', premio: [['base:lampara', 2]] },
  { desde: 3, nombre: 'Aldea', premio: [['cofres:engranaje', 1], ['base:esquirla', 4]] },
  { desde: 6, nombre: 'Pueblo', premio: [['cofres:latido', 1]] },
  { desde: 10, nombre: 'Villa', premio: [['cofres:latido', 1], ['cofres:engranaje', 3]] },
];
export const nivelDe = (gente: number): number => CATEGORIAS.reduce((n, c, i) => (gente >= c.desde ? i : n), 0);

export const FALTAS: Record<Falta, string> = {
  cerrar: 'está abierta: faltan paredes o techo', puerta: 'le falta una puerta', piso: 'es muy chica para sus camas', luz: 'le falta una lámpara adentro',
};
export const igual = (a: Vec3 | null, b: Vec3 | null): boolean => !!a && !!b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
export const enPueblo = (plaza: Vec3 | null, p: Vec3): boolean => !!plaza && Math.hypot(plaza[0] - p[0], plaza[2] - p[2]) <= ALCANCE && Math.abs(plaza[1] - p[1]) <= ALTURA;

/** Todas las casas del pueblo. Dos camas en el mismo lugar son una sola casa. */
export function censar(m: Mundo, plaza: Vec3, cama: number, puerta: number, mio: (p: Vec3) => boolean = (p) => enPueblo(plaza, p)): Casa[] {
  const casas: Casa[] = [], vistas = new Set<string>();
  for (const [i, n] of m.sueltos) {
    if (n !== cama) continue;
    const p = m.posicion(i);
    if (vistas.has(p.join()) || !mio(p)) continue;
    const c = reconocer(m, p, cama, puerta);
    // Si está abierta, el recorrido se cortó antes de ver todo: cuenta esta cama sola.
    if (c.falta === 'cerrar') c.camas = [p];
    for (const q of c.camas) vistas.add(q.join());
    casas.push(c);
  }
  return casas;
}

/** Reparte las camas: cada quien conserva la suya si sigue en pie. Devuelve las que quedan libres. */
export function repartir(casas: Casa[], gente: Datos[], miCama: Vec3 | null): Vec3[] {
  let libres = casas.filter((c) => !c.falta).flatMap((c) => c.camas).filter((c) => !igual(c, miCama));
  for (const d of gente) {
    if (libres.some((c) => igual(c, d.cama))) libres = libres.filter((c) => !igual(c, d.cama)); else d.cama = null;
  }
  for (const d of gente) if (!d.cama && libres.length) d.cama = libres.shift()!;
  return libres;
}

/** Dónde está cada mueble de ese tipo, entre los lugares que son del pueblo. */
export const muebles = (m: Mundo, mio: (p: Vec3) => boolean, num: number): Vec3[] => [...m.sueltos].filter(([, n]) => n === num).map(([i]) => m.posicion(i)).filter(mio);

/** Un puesto por persona: cada quien conserva el suyo si sigue en pie. */
export function repartirPuestos(puestos: Vec3[], gente: Datos[]): void {
  let libres = puestos;
  for (const d of gente) {
    if (libres.some((c) => igual(c, d.puesto))) libres = libres.filter((c) => !igual(c, d.puesto)); else d.puesto = null;
  }
  for (const d of gente) if (!d.puesto && libres.length) [d.puesto, libres] = [libres[0]!, libres.slice(1)];
}
