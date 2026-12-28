import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Cual } from '../cosido/dominios';
import type { Cosido } from '../cosido/tejido';
import { celdaDe } from '../pueblo/caminos';
import { amigoDe, conDe, enFrase, type Encargo, type Guardado, rivalDe, TODOS } from './reglas';
import { VOCES } from './textos';

/** Monedas por llevar una carta y por atar un pendón: se cruza medio mundo. */
const CARTA = 30, PENDON = 36;
/** Puntos que da cada cosa a quien la pidió, y a quien recibe una carta. */
export const VALE = { traer: 10, carta: 9, pendon: 14 } as const, RECIBE = 5, MOLESTA = -10;
type Punto = { x: number; y: number; z: number };

/** Las puntadas que tocan un dominio, de la más cercana a `desde` a la más lejana. */
export function frontera(c: Cosido, puntadas: readonly Punto[], d: Cual, desde: readonly [number, number]): Punto[] {
  const toca = ({ x, z }: Punto) => [[7, 0], [-7, 0], [0, 7], [0, -7]].some(([a, b]) => c.dominioEn(x + a!, z + b!)?.id === d);
  return puntadas.filter(toca).sort((p, q) => Math.hypot(p.x - desde[0], p.z - desde[1]) - Math.hypot(q.x - desde[0], q.z - desde[1]));
}
/** Dónde se para uno sobre una puntada, por debajo del arco. */
export const sobre = (m: Mundo, { x, y, z }: Punto): Vec3 | null => { for (const h of [1, 2, 0, 3]) { const p = celdaDe(m, [x + 0.5, y + h, z + 0.5]); if (p && Math.abs(p[1] - y - 1) <= 2) return p; } return null; };

/** Algo para hacer. `hay` dice qué señores están en este mundo. */
export function armar(g: Guardado, d: Cual, m: Mundo, c: Cosido, puntadas: readonly Punto[], hay: (x: Cual) => boolean, existe: (id: string) => boolean, azar: () => number): Encargo | null {
  const de = <T>(l: readonly T[]): T | undefined => l[Math.floor(azar() * l.length)], rival = rivalDe(d), t = azar();
  // Un desafío al rival sólo se le confía a quien ya cae bien, y nunca con una tregua.
  if (rival && t < 0.3 && g.puntos[d] >= 0 && !g.treguas.some((x) => x.split('-').includes(d))) {
    const [x, z] = [c.tela.casa.x, c.tela.casa.z], l = frontera(c, puntadas, rival, [x, z]).slice(0, 6).flatMap((p) => { const s = sobre(m, p); return s ? [s] : []; }), punto = de(l);
    if (punto) return { de: d, clase: 'pendon', a: rival, punto, paga: PENDON };
  }
  if (t < 0.62) {
    const amigo = amigoDe(d), otros = TODOS.filter((x) => x !== d && x !== rival && hay(x)), a = amigo && hay(amigo) && azar() < 0.5 ? amigo : de(otros);
    if (a) return { de: d, clase: 'carta', a, paga: CARTA };
  }
  const x = de(VOCES[d].pide.filter(([id]) => existe(id)));
  return x ? { de: d, clase: 'traer', pide: { id: x[0], cantidad: x[1] }, paga: x[2] } : null;
}
export const tituloDe = (e: Encargo): string => (e.clase === 'traer' ? `Provisiones para ${enFrase(e.de)}` : e.clase === 'carta' ? `Una carta para ${enFrase(e.a!)}` : `Un pendón en la costura ${conDe(e.a!)}`);
