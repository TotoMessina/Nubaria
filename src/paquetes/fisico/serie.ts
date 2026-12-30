import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Niveles } from './reglas';

export interface Aparato {
  id: 'pesas' | 'bolsa';
  /** Lo que da una serie entera, la primera del día. */
  da: Partial<Niveles>;
  veces: number;
  /** Segundos de cada repetición, y metros que baja la vista en el medio. */
  dura: number;
  baja: number;
  empieza: string;
}
export const APARATOS: Readonly<Record<Aparato['id'], Aparato>> = {
  pesas: { id: 'pesas', da: { fuerza: 5, grasa: -0.6 }, veces: 8, dura: 1.9, baja: 0.34, empieza: 'Ocho repeticiones. Para dejar, caminá.' },
  bolsa: { id: 'bolsa', da: { aguante: 3.6, fuerza: 1.6, grasa: -1.4 }, veces: 16, dura: 0.8, baja: 0.06, empieza: 'Una vuelta a la bolsa. Para dejar, caminá.' },
};

/** Quien juega, haciendo una serie. Se corta al caminar o si sacan el aparato. */
export class Serie implements Montura {
  readonly ocupa = true;
  hechas = 0;
  terminada = false;
  private contadas = 0;
  private reloj = 0;
  private solto = false;
  private parado: Vec3 | null = null;
  constructor(readonly def: Aparato, readonly pos: Vec3, private num: number) {}

  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    const quiere = !!(i.lateral || i.avance || i.salta);
    this.solto ||= !quiere;
    this.parado ??= [...j.pos];
    this.reloj += dt;
    this.hechas = Math.min(this.def.veces, Math.floor(this.reloj / this.def.dura));
    j.vel = [0, 0, 0];
    j.enSuelo = true;
    const [x, y, z] = this.parado, va = (this.reloj / this.def.dura) % 1;
    this.terminada = this.hechas >= this.def.veces || (quiere && this.solto) || m.get(...this.pos) !== this.num;
    j.pos = [x, this.terminada ? y : y - this.def.baja * Math.sin(Math.PI * va) ** 2, z];
    if (this.terminada) j.montura = null;
  }
  /** Por dónde va la repetición, de 0 a 1. */
  get fase(): number { return (this.reloj / this.def.dura) % 1; }
  /** Las repeticiones nuevas desde la última vez que se preguntó. */
  nuevas(): number { const n = this.hechas - this.contadas; this.contadas = this.hechas; return n; }
}
