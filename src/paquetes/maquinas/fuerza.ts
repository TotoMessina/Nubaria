import { conecta, GASTA, HACIA, mas, usaFuerza } from './clases';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Puesta } from './taller';

/** Todo lo que gira junto. */
export interface Red { da: number; gasta: number; /** A qué ritmo anda, de 0 a 1. */ marcha: number; motores: Puesta[] }

/** Une las piezas que se tocan. Un embrague con señal queda afuera, y corta el paso. */
export function enlazar(piezas: Iterable<Puesta>, en: (p: Vec3) => Puesta | undefined): Red[] {
  const redes: Red[] = [], lista = [...piezas].filter(usaFuerza), suelta = (p: Puesta) => p.tipo === 'embrague' && p.activa;
  for (const p of lista) p.red = null;
  for (const p of lista) {
    if (p.red || suelta(p)) continue;
    const red: Red = { da: 0, gasta: 0, marcha: 0, motores: [] }, cola = [p];
    redes.push(red);
    p.red = red;
    for (const q of cola) {
      red.gasta += GASTA[q.tipo] ?? 0;
      if (q.tipo === 'molino' || q.tipo === 'rueda') red.motores.push(q);
      for (const d of HACIA) {
        const o = conecta(q, d) ? en(mas(q.pos, d)) : undefined;
        if (!o || o.red || !usaFuerza(o) || suelta(o) || !conecta(o, [-d[0], -d[1], -d[2]])) continue;
        o.red = red;
        cola.push(o);
      }
    }
  }
  return redes;
}

/** Los dos lados en los que giran las aspas o las paletas: arriba y a un costado. */
const costado = (rumbo: number): Vec3 => (rumbo % 2 ? [0, 0, 1] : [1, 0, 0]);
const alrededor = (rumbo: number): Vec3[] => { const c = costado(rumbo); return [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b): Vec3[] => (a || b ? [[c[0] * a, b, c[2] * a]] : []))); };

/** Un molino da más con viento y en lo alto; con algo delante de las aspas, nada. El piso no molesta: se puede apoyar en el suelo. */
export function delViento(m: Mundo, p: Puesta, adelante: Vec3, viento: number): number {
  const c = mas(p.pos, adelante);
  if ([[0, 0, 0] as Vec3, ...alrededor(p.rumbo).filter((d) => d[1] >= 0)].some((d) => m.solido(...mas(c, d)))) return 0;
  return 6 + 3 * Math.min(4, viento) + Math.max(0, Math.min(4, (p.pos[1] - 30) / 4));
}
/** Una rueda cuenta el agua que corre o cae alrededor. La quieta no empuja. */
export function delAgua(m: Mundo, p: Puesta): number {
  const n = alrededor(p.rumbo).filter((d) => { const q = mas(p.pos, d), l = m.liquido(...q); if (m.dentro(...q) && m.cauces.get(m.indice(...q))?.corre.some((v) => v)) return true; return l && l.clase !== 'fuente' && !l.def.quema; }).length;
  return Math.min(16, n * 4);
}
