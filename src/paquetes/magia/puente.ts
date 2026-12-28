import { celda, codigo } from '../../motor/guardado';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Segundos que tarda en derretirse cada metro después del anterior: se va desde el lado de donde se salió. */
const POR_METRO = 0.25;
interface Placa { /** Lo que había: aire o agua quieta. */ antes: number; /** Si esa celda ya contaba como un cambio de la partida. */ cambiada: boolean; queda: number }
/** Como se guarda: la celda, el bloque que había, si contaba como cambio y lo que le queda. */
export type Guardada = [celda: number, antes: string | null, cambiada: boolean, queda: number];

/** Las celdas de un camino recto de dos de ancho que sale de abajo de los pies, y a cuántos metros está cada una. */
export function camino([x, y, z]: Readonly<Vec3>, yaw: number, largo: number): { pos: Vec3; lejos: number }[] {
  const dx = Math.sin(yaw), dz = -Math.cos(yaw), b = Math.floor(y - 0.1), hay = new Map<string, { pos: Vec3; lejos: number }>();
  for (let l = 0; l <= largo; l += 0.25) for (const lado of [-0.5, 0.5]) {
    const pos: Vec3 = [Math.floor(x + dx * l - dz * lado), b, Math.floor(z + dz * l + dx * lado)], k = pos.join();
    if (!hay.has(k)) hay.set(k, { pos, lejos: l });
  }
  return [...hay.values()];
}

/** El hielo de los puentes. Sólo ocupa aire o agua quieta, y al derretirse deja todo como estaba. */
export class Puente {
  private placas = new Map<number, Placa>();
  constructor(private m: Mundo, private hielo: number) {}

  get cuantas(): number { return this.placas.size; }
  private libre([x, y, z]: Vec3): boolean {
    if (!this.m.dentro(x, y, z)) return false;
    const l = this.m.liquido(x, y, z);
    return !this.m.get(x, y, z) || (this.m.soloLiquido(x, y, z) && l?.clase === 'fuente' && !l.def.quema);
  }
  /** Congela lo que se pueda de ese camino. Lo que ya era de un puente dura de nuevo. Devuelve lo que cambió. */
  tender(celdas: readonly { pos: Vec3; lejos: number }[], dura: number): Vec3[] {
    const nuevas: Vec3[] = [];
    for (const { pos, lejos } of celdas) {
      if (!this.m.dentro(...pos)) continue;
      const i = this.m.indice(...pos), queda = dura + lejos * POR_METRO, ya = this.placas.get(i);
      if (ya && this.m.celdas[i] === this.hielo) { ya.queda = Math.max(ya.queda, queda); continue; }
      if (!this.libre(pos)) continue;
      this.placas.set(i, { antes: this.m.get(...pos), cambiada: this.m.cambios.has(i), queda });
      this.m.cambiar(...pos, this.hielo);
      nuevas.push(pos);
    }
    return nuevas;
  }
  /** Lo que le queda al hielo de esa celda, o null si no es de un puente. */
  falta(pos: Vec3): number | null { return this.m.dentro(...pos) ? this.placas.get(this.m.indice(...pos))?.queda ?? null : null; }
  /** Devuelve lo que se derritió. */
  pasar(dt: number): Vec3[] {
    const fuera: Vec3[] = [];
    for (const [i, p] of this.placas) {
      const hay = this.m.celdas[i]!, pos = this.m.posicion(i);
      // Si lo rompieron, vuelve lo que había; si pusieron otra cosa, queda.
      if (hay !== this.hielo) { this.placas.delete(i); if (!hay) this.volver(i, pos, p); continue; }
      if ((p.queda -= dt) > 0) continue;
      this.placas.delete(i);
      this.volver(i, pos, p);
      fuera.push(pos);
    }
    return fuera;
  }
  private volver(i: number, pos: Vec3, p: Placa): void {
    if (this.m.celdas[i] !== p.antes) this.m.cambiar(...pos, p.antes);
    if (!p.cambiada) this.m.cambios.delete(i);
  }
  guardar(id: (num: number) => string): Guardada[] {
    return [...this.placas].map(([i, p]) => [codigo(this.m, i), p.antes ? id(p.antes) : null, p.cambiada, Math.round(p.queda * 10) / 10]);
  }
  /** Sigue con lo que estaba tendido al guardar, para que ningún hielo quede para siempre. */
  recordar(l: readonly Guardada[], num: (id: string) => number): void {
    for (const [c, antes, cambiada, queda] of l) {
      const i = celda(this.m, c);
      if (i >= 0 && this.m.celdas[i] === this.hielo) this.placas.set(i, { antes: antes ? num(antes) : 0, cambiada, queda });
    }
  }
}
