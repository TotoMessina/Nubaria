import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import type { Mirada } from '../casa/index';
import { asientos, rincones, type Asientos, type Visitante } from '../casa/visitas';
import { parable } from '../pueblo/caminos';
import type { Cita } from '../pueblo/poblador';
import { esNino } from '../pueblo/vida';
import type { Dice, Encuentro } from '../social/encuentros';
import { BRINDIS, elegir, ESPERAME, MESA, MESA_CHICOS, PASEO } from './frases';

const lejos = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const suelta = (v: Visitante, c: Cita | undefined) => { if (c && v.p.cita === c) v.p.cita = null; };
/** Lugares donde pararse alrededor de un punto. */
export function alrededor(j: Pick<Juego, 'mundo'>, pos: Readonly<Vec3>, desde: number, hasta: number): Vec3[] {
  const [x, y, z] = pos.map((k) => Math.floor(k + 0.01)) as Vec3, l: Vec3[] = [];
  for (let a = -hasta; a <= hasta; a++) for (let b = -2; b <= 2; b++) for (let c = -hasta; c <= hasta; c++) if (Math.max(Math.abs(a), Math.abs(c)) >= desde && j.mundo.dentro(x + a, y + b, z + c) && parable(j.mundo, x + a, y + b, z + c)) l.push([x + a, y + b, z + c]);
  return l;
}

/* ---- La mesa de casa ---- */
/** Segundos que se espera a que se junten, lo que dura la comida, y metros hasta la cama con los que se da por dejada. */
const JUNTA = 45, COME = 34, SE_FUE = 20;
/** La familia a la mesa. La comida ya está puesta. */
export class Mesa implements Encuentro {
  private citas = new Map<Visitante, Cita>();
  private reloj = 0;
  private habla = 5;
  empezo = false;
  constructor(readonly gente: readonly Visitante[], private casa: Mirada, private j: Juego, de: Asientos, private nombre: string, private dice: Dice, private fin: (estan: readonly Visitante[]) => void) {
    const { mundo: m, jugador: { pos: u } } = j, alLado = (p: Vec3) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => m.get(p[0] + a!, p[1], p[2] + b!) === de.mesa);
    const sillas = asientos(j, casa.casa, de).filter((s) => lejos(u, [s.pos[0] + 0.5, 0, s.pos[2] + 0.5]) > 0.8).sort((x, y) => Number(alLado(y.pos)) - Number(alLado(x.pos)));
    gente.forEach((v, i) => { const s = sillas[i]; this.citas.set(v, v.p.citar(s ? { lugares: [s.pos], asiento: { rumbo: s.rumbo, alto: s.alto }, estado: 'va', trasnocha: true, paso: 2.4 } : this.parado())); });
  }
  private parado(): Cita { return { lugares: rincones(this.j, this.casa.casa), estado: 'va', trasnocha: true, paso: 2.4 }; }
  private get estan(): Visitante[] { return this.gente.filter((v) => { const c = this.citas.get(v); return c?.estado === 'esta' && v.p.cita === c; }); }
  renglon(): string { return this.empezo ? `${this.nombre} en familia` : `se están sentando, ${this.estan.length} de ${this.gente.length}`; }
  actualizar(j: Juego, dt: number): boolean {
    this.reloj += dt;
    if (lejos(j.jugador.pos, this.casa.cama!) > SE_FUE) { this.cortar(); this.fin([]); return false; }
    if (!this.empezo) {
      // A quien no llega a su silla se le hace un lugar de pie.
      for (const [v, c] of this.citas) if (c.estado === 'falla' && c.asiento) this.citas.set(v, v.p.citar(this.parado()));
      if (this.estan.length < this.gente.length && this.reloj < JUNTA) return true;
      if (!this.estan.length) { this.cortar(); this.fin([]); return false; }
      this.empezo = true;
      this.reloj = 0;
    }
    if ((this.habla -= dt) <= 0) { this.habla = 10; const v = elegir(this.estan.length ? this.estan : this.gente); if (!esNino(v.p.datos) || v.p.datos.edad! >= 0) this.dice(v, elegir(esNino(v.p.datos) ? MESA_CHICOS : MESA), '♪', 'encanta'); }
    if (this.reloj < COME) return true;
    const l = this.estan;
    this.cortar();
    this.fin(l);
    return false;
  }
  cortar(): void { for (const [v, c] of this.citas) suelta(v, c); }
}

/* ---- El casamiento ---- */
/** Segundos que se espera, y metros al estandarte con los que quien se casa ya está en su lugar. */
const ESPERA = 80, EN_LUGAR = 5;
export class Boda implements Encuentro {
  private citas = new Map<Visitante, Cita>();
  private reloj = 0;
  private habla = 2;
  /** Ya se dijeron que sí. */
  casados = false;
  private votos = false;
  private pausa = 0;
  constructor(readonly gente: readonly Visitante[], private v: Visitante, private plaza: Vec3, j: Juego, private dice: Dice, private avisos: { votos(): void; fin(estan: readonly Visitante[]): void; corta(): void }) {
    const libres = alrededor(j, plaza, 3, 5).sort(() => Math.random() - 0.5), usados: Vec3[] = [];
    // `trasnocha`: si el pueblo ya está de fiesta, no los suelta. De noche la corta `actualizar`.
    for (const q of gente) {
      if (q === v) { this.citas.set(q, q.p.citar({ lugares: alrededor(j, plaza, 1, 1), estado: 'va', trasnocha: true, paso: 2.6 })); continue; }
      const l = libres.find((p) => !usados.some((o) => lejos(o, p) < 1.5)) ?? libres[0];
      if (!l) continue;
      usados.push(l);
      this.citas.set(q, q.p.citar({ lugares: [l], estado: 'va', trasnocha: true, paso: 2.6 }));
    }
  }
  private get estan(): Visitante[] { return this.gente.filter((q) => q !== this.v && this.citas.get(q)?.estado === 'esta'); }
  private cerca(j: Juego): boolean { return lejos(j.jugador.pos, [this.plaza[0] + 0.5, 0, this.plaza[2] + 0.5]) < EN_LUGAR; }
  renglon(): string { return this.casados ? '¡que vivan!' : this.juego && this.cerca(this.juego) ? `llegaron ${this.estan.length} de ${this.gente.length - 1}` : 'te esperan junto al estandarte'; }
  /** Para el renglón, que no recibe el juego. */
  private juego: Juego | null = null;
  actualizar(j: Juego, dt: number): boolean {
    this.juego = j;
    this.reloj += dt;
    if (this.casados) {
      if ((this.habla -= dt) <= 0) { this.habla = 5; const l = this.estan; if (l.length) this.dice(elegir(l), elegir(BRINDIS), '♥', 'encanta'); }
      if (this.reloj < 24) return true;
      const l = this.estan;
      this.cortar();
      this.avisos.fin(l);
      return false;
    }
    const c = this.citas.get(this.v)!, listos = this.estan.length >= this.gente.length - 1 || this.reloj > 40;
    if (j.esNoche || this.v.p.cita !== c || this.reloj > ESPERA * 2) { this.cortar(); this.avisos.corta(); return false; }
    // Si no encontró cómo arrimarse, vale desde donde esté.
    if ((this.pausa -= dt) <= 0 && !this.votos && listos && this.cerca(j) && (c.estado !== 'va' || this.reloj > ESPERA)) { this.votos = true; this.avisos.votos(); }
    return true;
  }
  /** Cerró la charla sin decidirse: se vuelve a preguntar en un rato. */
  dudar(): void { this.votos = false; this.pausa = 8; }
  si(): void { this.casados = true; this.reloj = 0; }
  cortar(): void { for (const [q, c] of this.citas) suelta(q, c); }
}

/* ---- De paseo con un hijo ---- */
const PIDE = 11, PERDIDO = 40, CAMINO = 0.9;
export class Paseo implements Encuentro {
  private camino = 0;
  private solo = 0;
  private habla = 18;
  private llama = 0;
  private cita: Cita;
  constructor(readonly v: Visitante, j: Juego, private dice: Dice, private alFinal: (como: 'noche' | 'perdido' | 'fin') => void) { this.cita = v.p.citar(this.al(j)); }
  get gente(): readonly Visitante[] { return [this.v]; }
  private al(j: Juego): Cita { return { lugares: alrededor(j, j.jugador.pos, 2, 2), estado: 'va', trasnocha: true, paso: 4.6 }; }
  renglon(): string { return `con ${this.v.p.datos.nombre}`; }
  actualizar(j: Juego, dt: number): boolean {
    const { p } = this.v, u = j.jugador.pos, d = Math.hypot(lejos(u, p.cuerpo.pos), (u[1] - p.cuerpo.pos[1]) * 0.7);
    if (p.cita !== this.cita || p.datos.viaja) { this.alFinal('fin'); return false; }
    if (j.esNoche) { this.cortar(); this.alFinal('noche'); return false; }
    this.solo = d > PERDIDO ? this.solo + dt : 0;
    if (this.solo > 6) { this.cortar(); this.alFinal('perdido'); return false; }
    if ((this.camino -= dt) <= 0) {
      const fallo = this.cita.estado === 'falla';
      this.camino = fallo ? 3 : CAMINO;
      if (d > 3.4 || fallo) { const c = this.al(j); if (c.lugares.length) this.cita = p.citar(c); }
    }
    this.llama -= dt;
    if (d > PIDE && this.llama <= 0) { this.llama = 14; this.dice(this.v, elegir(ESPERAME), '💧'); }
    if ((this.habla -= dt) <= 0 && d < 6) { this.habla = 34; this.dice(this.v, elegir(PASEO), '♪', 'encanta'); }
    return true;
  }
  cortar(): void { suelta(this.v, this.cita); }
}
