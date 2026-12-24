import { RUMBOS } from '../../motor/formas';
import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';

/** Cuántas cosas puede haber juntas en cada cinta, y el alto de la banda. */
const EN_CINTA = 3, BANDA = 0.1;

/** Lo que las máquinas piden para dejar y sacar cosas de un bloque ajeno. Es una copia de `maquinas/extension.ts`, para andar igual si ese paquete no está. */
export interface Enchufe { meter(pos: Vec3, id: string, k: number): number; hay(pos: Vec3): string[]; sacar(pos: Vec3, id: string): void }
const maquinas = import.meta.glob<{ enchufes?: Map<string, Enchufe> }>('../maquinas/extension.ts', { eager: true });
/** Deja que las cintas y las tolvas carguen y vacíen ese bloque. */
export function enchufar(id: string, e: Enchufe): void { for (const { enchufes } of Object.values(maquinas)) enchufes?.set(id, e); }

/** Pasa una cosa a una de las cintas que tenga al lado, salvo las que vienen hacia él. Devuelve si pudo. */
export function aLaCinta(j: Juego, [x, y, z]: Readonly<Vec3>, cosas: Record<string, number>): boolean {
  const r = j.registro, id = Object.keys(cosas)[0];
  if (!id) return false;
  for (const [dx, dz] of RUMBOS) {
    const cinta = /^maquinas:cinta(?:-(\d))?$/.exec(r.bloques[j.mundo.get(x + dx, y, z + dz)]?.id ?? '');
    if (!cinta) continue;
    const [fx, fz] = RUMBOS[Number(cinta[1] ?? 0)]!;
    if (fx === -dx && fz === -dz) continue;
    const hay = [...j.caidos.lista].filter((c) => Math.floor(c.pos[0]) === x + dx && Math.floor(c.pos[2]) === z + dz && Math.abs(c.pos[1] - y) < 0.9).length;
    if (hay >= EN_CINTA) continue;
    j.caidos.soltar(r.num(id), 1, [x + dx + 0.5, y + BANDA, z + dz + 0.5], [0, 0, 0], 0.4);
    if (cosas[id]! > 1) cosas[id]!--; else delete cosas[id];
    return true;
  }
  return false;
}
