import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Metros que baja la vista, y segundos sentado por cada medio corazón que se recupera. */
const BAJA = 0.42, CADA = 5;

/** Quien juega, sentado. Se levanta al moverse o saltar. */
export class Asiento implements Montura {
  readonly postura = 'sentado' as const;
  private reloj = 0;
  /** Quien llegó caminando tiene que soltar la tecla antes de poder levantarse. */
  private solto = false;
  constructor(readonly silla: Vec3, private num: number) {}

  /** Un lugar con la cabeza libre. */
  static entra(m: Mundo, [x, y, z]: Vec3): boolean { return !m.solido(x, y, z) && !m.solido(x, y + 1, z); }

  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    const [x, y, z] = this.silla, quiere = !!(i.lateral || i.avance || i.salta);
    this.solto ||= !quiere;
    this.reloj += dt;
    j.vel = [0, 0, 0];
    j.enSuelo = true;
    const seVa = (quiere && this.solto) || m.get(x, y, z) !== this.num;
    j.pos = [x + 0.5, seVa ? y : y - BAJA, z + 0.5];
    if (seVa) { j.montura = null; j.liberar(m); }
  }
  /** Medios corazones que descansó desde la última vez. */
  descanso(): number { const n = Math.floor(this.reloj / CADA); this.reloj -= n * CADA; return n; }
}
