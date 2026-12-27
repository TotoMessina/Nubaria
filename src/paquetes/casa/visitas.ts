import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { rumboFrente, rumboSilla } from '../muebles/rumbos';
import { parable } from '../pueblo/caminos';
import type { Casa } from '../pueblo/casas';
import type { Datos } from '../pueblo/gente';
import type { Cita, Poblador } from '../pueblo/poblador';
import { idDe } from '../pueblo/vida';

export interface Visitante { p: Poblador; charla: Interactuable }
export interface Asientos { silla: number; sillon: number; mesa: number; fuego: number }
/** Metros desde quien juega hasta su cama con los que la visita se da por terminada, y a los que golpea la puerta. */
const LEJOS = 26, GOLPEA = 3.2;
/** Segundos: hasta opinar, hasta comentar algo, hasta irse, y lo más que espera a que llegue. */
const OPINA = 1.6, COMENTA = 16, SE_VA = 48, PACIENCIA = 100;
const ALTO_SILLA = 0.46, ALTO_SILLON = 0.44;
const cerca = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0] - 0.5, a[2] - b[2] - 0.5);

/** Los asientos libres de una casa. */
export function asientos(j: Pick<Juego, 'mundo'>, casa: Casa, de: Asientos): { pos: Vec3; rumbo: number; alto: number }[] {
  const m = j.mundo;
  return [...casa.celdas].flatMap((i) => {
    const num = m.celdas[i]!, pos = m.posicion(i);
    if ((num !== de.silla && num !== de.sillon) || !num || !parable(m, ...pos)) return [];
    return [num === de.silla ? { pos, rumbo: rumboSilla(m, pos, de.mesa, de.fuego), alto: ALTO_SILLA } : { pos, rumbo: rumboFrente(m, pos), alto: ALTO_SILLON }];
  });
}
/** Dónde quedarse de pie: con aire alrededor y sin tapar la puerta. */
export function rincones(j: Pick<Juego, 'mundo'>, casa: Casa): Vec3[] {
  const m = j.mundo, l = [...casa.celdas].map((i) => m.posicion(i)).filter((p) => parable(m, ...p) && !m.get(...p));
  const libres = l.filter((p) => !casa.puertas.some((q) => Math.abs(p[0] - q[0]) + Math.abs(p[2] - q[2]) <= 1));
  return libres.length ? libres : l;
}

/** Quien está de visita ahora, desde que sale para acá hasta que se despide. */
export class Visita {
  private reloj = 0;
  private espera = 0;
  private golpeo = false;
  private paso = 0;
  private cita: Cita;
  constructor(readonly v: Visitante, private casa: Casa, private cama: Vec3, j: Juego, de: Asientos, private dice: { llega(): void; opina(): void; comenta(): void; chau(): void }) {
    const u = j.jugador.pos, [a] = asientos(j, casa, de).filter((s) => cerca(u, s.pos) > 0.8).sort((x, y) => cerca(u, x.pos) - cerca(u, y.pos));
    this.cita = v.p.cita = a ? { lugares: [a.pos], asiento: { rumbo: a.rumbo, alto: a.alto }, estado: 'va' } : { lugares: rincones(j, casa), estado: 'va' };
  }
  get datos(): Datos { return this.v.p.datos; }
  get id(): string { return idDe(this.datos); }
  get llego(): boolean { return this.cita.estado === 'esta'; }
  /** 'sigue', 'termina' o 'falla' si no hubo cómo entrar. */
  actualizar(j: Juego, dt: number): 'sigue' | 'termina' | 'falla' {
    const { p } = this.v, u = j.jugador.pos;
    // De noche, en una fiesta, o si se fue del pueblo, la visita se corta sola.
    if (p.cita !== this.cita || p.datos.viaja || cerca(u, this.cama) > LEJOS) return this.irse('termina');
    if (!this.golpeo && this.casa.puertas.some((q) => cerca(p.cuerpo.pos, q) < GOLPEA)) {
      this.golpeo = true;
      [0, 0.16, 0.32].forEach((demora) => sonar({ tono: 210, hasta: 130, dura: 0.07, onda: 'triangle', volumen: 0.11, demora }));
      this.dice.llega();
    }
    if (this.cita.estado === 'va') return (this.espera += dt) > PACIENCIA ? this.irse('falla') : 'sigue';
    if (this.cita.estado === 'falla') {
      // Si a la silla no se llega, se queda de pie.
      if (!this.cita.asiento) return this.irse('falla');
      this.cita = p.cita = { lugares: rincones(j, this.casa), estado: 'va' };
      return 'sigue';
    }
    // El asiento es de quien vive acá: si se sienta, se lo deja. Y si lo sacaron, sigue de pie.
    if (this.cita.asiento && (cerca(u, this.cita.lugares[0]!) < 0.4 || !j.mundo.get(...this.cita.lugares[0]!))) {
      this.cita = p.cita = { lugares: rincones(j, this.casa).filter((q) => cerca(u, q) > 1), estado: 'va' };
      return 'sigue';
    }
    this.reloj += dt;
    if (this.paso === 0 && this.reloj > OPINA) { this.paso = 1; this.dice.opina(); }
    if (this.paso === 1 && this.reloj > COMENTA) { this.paso = 2; this.dice.comenta(); }
    if (this.reloj > SE_VA) { this.dice.chau(); return this.irse('termina'); }
    return 'sigue';
  }
  private irse(como: 'termina' | 'falla') { if (this.v.p.cita === this.cita) this.v.p.cita = null; return como; }
  /** La corta sin despedida. */
  cortar(): void { this.irse('termina'); }
}
