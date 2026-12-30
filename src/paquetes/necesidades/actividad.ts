import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Cual, Necesidades } from './reglas';

export interface DefActividad {
  id: 'tina' | 'lavamanos' | 'sillon' | 'guitarra' | 'tablero' | 'siesta';
  /** Lo que llena por segundo. */
  da: Partial<Record<Cual, number>>;
  /** Cuánto baja la vista si se mete o se sienta. Sin esto, lo usa parado donde está. */
  baja?: number;
  empieza: string;
  termina: string;
}
export const ACTIVIDADES: Readonly<Record<DefActividad['id'], DefActividad>> = {
  tina: { id: 'tina', da: { higiene: 9, energia: 0.8, diversion: 0.8 }, baja: 0.5, empieza: 'El agua está justa. Para salir, caminá.', termina: 'Qué bien te vino ese baño.' },
  lavamanos: { id: 'lavamanos', da: { higiene: 6 }, empieza: 'Te lavás la cara y las manos.', termina: 'Listo, cara y manos limpias.' },
  sillon: { id: 'sillon', da: { energia: 1.6, diversion: 0.8 }, baja: 0.5, empieza: 'Qué cómodo. Para levantarte, caminá.', termina: 'Ya descansaste.' },
  guitarra: { id: 'guitarra', da: { diversion: 4.5 }, empieza: 'Tocás algo que te sabés de memoria. Para parar, caminá.', termina: 'Te sacaste las ganas de tocar.' },
  tablero: { id: 'tablero', da: { diversion: 5 }, empieza: 'Armás una partida. Con alguien cerca es más divertido.', termina: 'Buena partida.' },
  siesta: { id: 'siesta', da: { energia: 5 }, baja: 0, empieza: 'Una siesta corta. Para levantarte, caminá.', termina: 'Te despertás con ganas.' },
};
/** Que no se corte apenas empieza si ya estaba casi completa. */
const MINIMO = 3;

/** Quien juega, ocupado con un mueble. Deja de hacerlo al moverse, o cuando ya no le hace falta. */
export class Actividad implements Montura {
  private solto = false;
  private lleva = 0;
  private conto = false;
  private parado: Vec3 | null = null;
  constructor(readonly def: DefActividad, readonly mueble: Vec3, private num: number) {}

  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    const [x, y, z] = this.mueble, { baja } = this.def, quiere = !!(i.lateral || i.avance || i.salta);
    this.solto ||= !quiere;
    this.lleva += dt;
    this.parado ??= [...j.pos];
    j.vel = [0, 0, 0];
    j.enSuelo = true;
    const seVa = (quiere && this.solto) || m.get(x, y, z) !== this.num;
    j.pos = baja === undefined ? [...this.parado] : [x + 0.5, y - (seVa ? 0 : baja), z + 0.5];
    if (seVa) this.dejar(j, m);
  }
  get postura(): 'sentado' | 'acostado' | undefined { return this.def.baja === undefined ? undefined : this.def.baja ? 'sentado' : 'acostado'; }
  dejar(j: Jugador, m: Mundo): void {
    if (j.montura === this) j.montura = null;
    if (this.def.baja !== undefined) j.pos[1] = this.mueble[1];
    j.liberar(m);
  }
  /** Devuelve true una sola vez, cuando ya se la usó un rato. */
  contar(): boolean { if (this.conto || this.lleva < MINIMO) return false; return (this.conto = true); }
  /** Llena lo que corresponde. Devuelve true cuando ya está. */
  rendir(n: Necesidades, dt: number, acompanado: boolean): boolean {
    const da = Object.entries(this.def.da) as [Cual, number][];
    for (const [cual, k] of da) n.llenar(cual, k * dt);
    if (acompanado && (this.def.id === 'tablero' || this.def.id === 'guitarra')) n.llenar('compania', 2.5 * dt);
    // La música sigue hasta que uno quiera. En lo demás, la primera es para lo que está hecho y el resto va de regalo.
    return this.def.id !== 'guitarra' && this.lleva > MINIMO && n.niveles[da[0]![0]] >= 100;
  }
}
