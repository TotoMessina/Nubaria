import { choca } from '../../motor/fisica';
import { ESTATURA, MEDIO } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Segundos que hay que quedarse encima para que te lleve. */
export const CARGA = 1.2;
export const clave = (p: Readonly<Vec3>): string => p.join();

/** A cada uno le toca un número, que no cambia mientras siga puesto. Los que se sacan dejan el suyo libre. */
export function numerar(antes: Readonly<Record<string, number>>, puestos: readonly Vec3[]): Record<string, number> {
  const r: Record<string, number> = {}, usados = new Set<number>();
  for (const p of puestos) { const n = antes[clave(p)]; if (n) { r[clave(p)] = n; usados.add(n); } }
  let n = 1;
  for (const p of puestos) { if (r[clave(p)]) continue; while (usados.has(n)) n++; r[clave(p)] = n; usados.add(n); }
  return r;
}
/** Por qué no se puede llegar ahí, o null si está bien. */
export function estorbo(m: Mundo, [x, y, z]: Readonly<Vec3>): 'tapado' | 'sin piso' | null {
  if (choca(m, x + 0.5, y, z + 0.5, MEDIO, ESTATURA)) return 'tapado';
  return m.solido(x, y - 1, z) ? null : 'sin piso';
}
/** La espera de quien se para encima. Al llegar a uno hay que bajarse antes de volver a usarlo. */
export class Espera {
  private en = '';
  private seg = 0;
  /** De 0 a 1. */
  get carga(): number { return this.en ? Math.min(1, this.seg / CARGA) : 0; }
  llegar(p: Readonly<Vec3>): void { this.en = clave(p); this.seg = Infinity; }
  /** `sobre`: el teletransportador que se pisa, o null. Devuelve true una sola vez, cuando toca salir. */
  pasar(sobre: Readonly<Vec3> | null, dt: number): boolean {
    const k = sobre ? clave(sobre) : '';
    if (k !== this.en) { this.en = k; this.seg = 0; }
    if (!k || this.seg >= CARGA) return false;
    return (this.seg += dt) >= CARGA;
  }
}
