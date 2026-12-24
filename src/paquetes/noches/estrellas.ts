import type { Vec3 } from '../../motor/tipos';

/** Cuántas caen en una noche, cuál es la grande, y cada cuántos segundos. */
export const POR_NOCHE = 16, GRANDE = 8;
const CADA = 12;
/** Segundos que tarda en caer, y que sigue encendida en el piso. */
export const CAIDA = 1.8, DURA = 35, DURA_GRANDE = 60;
const TOMA = 1.7;

export interface Estrella { pos: Vec3; desde: Vec3; grande: boolean; /** Segundos desde que se la ve. */ seg: number }
export type Suceso = { tipo: 'cae' | 'toca' | 'junta' | 'apaga'; estrella: Estrella };

export const dura = (e: Estrella): number => (e.grande ? DURA_GRANDE : DURA);
/** De 0 a 1, cuánto le queda de luz. */
export const brillo = (e: Estrella): number => Math.max(0, Math.min(1, (dura(e) + CAIDA - e.seg) / 8));

/** Las estrellas que caen cerca de quien juega. Hay que llegar antes de que se apaguen. */
export class Lluvia {
  readonly vivas = new Set<Estrella>();
  private espera = 5;
  constructor(private azar: () => number = Math.random) {}
  vaciar(): void { this.vivas.clear(); this.espera = 5; }

  /** `lugar` busca dónde puede caer una; `caidas` son las de esta noche. */
  actualizar(pies: Vec3, caidas: number, siguen: boolean, lugar: () => Vec3 | null, dt: number): Suceso[] {
    const s: Suceso[] = [];
    if (siguen && caidas < POR_NOCHE && (this.espera -= dt) <= 0) {
      const pos = lugar();
      if (!pos) this.espera = 0.5;
      else {
        this.espera = CADA * (0.6 + this.azar() * 0.8);
        const a = this.azar() * Math.PI * 2, estrella: Estrella = { pos, desde: [pos[0] + Math.cos(a) * 45, pos[1] + 60, pos[2] + Math.sin(a) * 45], grande: caidas + 1 === GRANDE, seg: 0 };
        this.vivas.add(estrella);
        s.push({ tipo: 'cae', estrella });
      }
    }
    for (const e of this.vivas) {
      const antes = e.seg;
      e.seg += dt;
      if (e.seg < CAIDA) continue;
      if (antes < CAIDA) s.push({ tipo: 'toca', estrella: e });
      const [x, y, z] = e.pos;
      if (Math.hypot(x - pies[0], y - Math.max(pies[1], Math.min(pies[1] + 1.7, y)), z - pies[2]) < TOMA) { this.vivas.delete(e); s.push({ tipo: 'junta', estrella: e }); }
      else if (e.seg > CAIDA + dura(e)) { this.vivas.delete(e); s.push({ tipo: 'apaga', estrella: e }); }
    }
    return s;
  }
}
