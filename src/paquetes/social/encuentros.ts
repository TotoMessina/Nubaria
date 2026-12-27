import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import type { Mirada } from '../casa/index';
import { asientos, rincones, type Asientos, type Visitante } from '../casa/visitas';
import { parable } from '../pueblo/caminos';
import type { Cita } from '../pueblo/poblador';
import { idDe } from '../pueblo/vida';
import { CHAU_COMIDA, CITA, elegir, ESPERAME, FIESTA, HAMBRE, SOBREMESA } from './frases';
import { DURA_CITA, ritmoCita } from './reglas';

export type Dice = (v: Visitante, texto: string, signo?: string, como?: 'encanta' | 'bien' | 'mal') => void;
/** Algo que se está haciendo con gente. `actualizar` devuelve false cuando terminó. */
export interface Encuentro { readonly gente: readonly Visitante[]; renglon(): string; actualizar(j: Juego, dt: number): boolean; cortar(): void }

const lejos = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Metros hasta la cama con los que se da por hecho que quien juega se fue de su casa. */
const SE_FUE = 26;
const suelta = (v: Visitante, c: Cita | null) => { if (c && v.p.cita === c) v.p.cita = null; };

/* ---- Comer en casa ---- */
/** Segundos que se espera a que llegue y a que se sirva, y lo que dura la sobremesa. */
const LLEGAR = 100, SERVIR = 90, SOBRE = 28;
export class Comida implements Encuentro {
  private cita: Cita;
  private reloj = 0;
  private charlo = 0;
  estado: 'viene' | 'espera' | 'come' = 'viene';
  constructor(readonly v: Visitante, private casa: Mirada, j: Juego, de: Asientos, private dice: Dice, private alLlegar: () => void, private alIrse: (comio: boolean) => void) {
    const u = j.jugador.pos, mesas = [...casa.casa.celdas].flatMap((i) => { const p = j.mundo.posicion(i); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => j.mundo.get(p[0] + a!, p[1], p[2] + b!) === de.mesa) ? [p.join()] : []; });
    // Primero una silla que dé a la mesa.
    const [a] = asientos(j, casa.casa, de).filter((s) => lejos(u, [s.pos[0] + 0.5, 0, s.pos[2] + 0.5]) > 0.8).sort((x, y) => Number(mesas.includes(y.pos.join())) - Number(mesas.includes(x.pos.join())));
    this.cita = v.p.citar(a ? { lugares: [a.pos], asiento: { rumbo: a.rumbo, alto: a.alto }, estado: 'va', trasnocha: true, paso: 2.6 } : this.parado(j));
  }
  private parado(j: Juego): Cita { return { lugares: rincones(j, this.casa.casa), estado: 'va', trasnocha: true, paso: 2.6 }; }
  get gente(): readonly Visitante[] { return [this.v]; }
  renglon(): string { const { nombre } = this.v.p.datos; return this.estado === 'viene' ? `${nombre} está llegando` : this.estado === 'espera' ? `hablale a ${nombre} para servirle` : `${nombre} está comiendo con vos`; }
  get nivel(): number { return this.casa.nota.nivel; }
  servir(): void { this.estado = 'come'; this.reloj = this.charlo = 0; }
  actualizar(j: Juego, dt: number): boolean {
    const { p } = this.v;
    this.reloj += dt;
    if (p.cita !== this.cita || p.datos.viaja || (this.estado === 'come' && lejos(j.jugador.pos, this.casa.cama!) > SE_FUE)) return this.fin(false);
    if (this.estado === 'viene') {
      if (this.cita.estado === 'falla' && this.cita.asiento) this.cita = p.citar(this.parado(j));
      else if (this.cita.estado === 'falla' || this.reloj > LLEGAR) { j.avisar(`${p.datos.nombre} no encontró cómo llegar hasta adentro de tu casa.`, 5000); return this.fin(false, true); }
      if (this.cita.estado === 'esta') { this.estado = 'espera'; this.reloj = 0; this.alLlegar(); }
      return true;
    }
    if (this.estado === 'espera') { if (this.reloj < SERVIR) return true; this.dice(this.v, HAMBRE, '💧', 'mal'); return this.fin(false); }
    if (this.charlo === 0 && this.reloj > 12) { this.charlo = 1; this.dice(this.v, elegir(SOBREMESA), '💬'); }
    if (this.reloj < SOBRE) return true;
    this.dice(this.v, elegir(CHAU_COMIDA), '♥', 'encanta');
    return this.fin(true);
  }
  private fin(comio: boolean, callado = false): false { suelta(this.v, this.cita); if (!callado) this.alIrse(comio || this.estado === 'come'); return false; }
  cortar(): void { suelta(this.v, this.cita); }
}

/* ---- Fiesta en casa ---- */
/** Segundos: hasta empezar aunque falte gente, y lo que dura. */
const EMPIEZA = 45, BAILE = 75;
/** Una vuelta de la canción: grados de la escala, y −1 donde se respira. */
const ESCALA = [262, 294, 330, 392, 440, 523, 587, 659], CANCION = [4, 5, 7, 5, 4, 2, 4, -1, 3, 4, 5, 4, 2, 0, 2, -1, 4, 5, 7, 5, 6, 5, 4, -1, 2, 3, 4, 2, 1, 0, 0, -1], BAJO = [131, 98, 110, 131], NOTA = 0.24;
export class Fiesta implements Encuentro {
  private citas = new Map<Visitante, Cita>();
  private reloj = 0;
  private nota = 0;
  private paso = 0;
  private mueve = 0;
  private habla = 6;
  private medio = false;
  /** Lo que todavía no se dijo, para no repetir. */
  private frases = [...FIESTA].sort(() => Math.random() - 0.5);
  empezo = false;
  constructor(readonly gente: readonly Visitante[], private casa: Mirada, j: Juego, private dice: Dice, private avisos: { empieza(): void; medio(l: readonly Visitante[]): void; termina(l: readonly Visitante[]): void }) {
    const libres = rincones(j, casa.casa).sort(() => Math.random() - 0.5), elegidos: Vec3[] = [];
    for (const v of gente) {
      // Repartidos por la casa, sin amontonarse mientras haya lugar.
      const lugar = libres.find((p) => !elegidos.some((q) => lejos(p, q) < 1.5)) ?? libres.find((p) => !elegidos.includes(p)) ?? libres[0]!;
      elegidos.push(lugar);
      this.citas.set(v, v.p.citar({ lugares: [lugar], estado: 'va', trasnocha: true, paso: 2.6 }));
    }
  }
  private get llegaron(): Visitante[] { return this.gente.filter((v) => { const c = this.citas.get(v); return c?.estado === 'esta' && v.p.cita === c; }); }
  renglon(): string { return this.empezo ? `están bailando ${this.llegaron.length}` : `llegaron ${this.llegaron.length} de ${this.gente.length}`; }
  actualizar(j: Juego, dt: number): boolean {
    this.reloj += dt;
    const l = this.llegaron;
    if (lejos(j.jugador.pos, this.casa.cama!) > SE_FUE) { this.cortar(); j.avisar('Te fuiste de tu propia fiesta, y la gente se volvió a su casa.', 5000); return false; }
    if (!this.empezo) {
      const perdidos = this.gente.filter((v) => this.citas.get(v)?.estado === 'falla').length;
      if (l.length + perdidos < this.gente.length && this.reloj < EMPIEZA) return true;
      if (!l.length) { this.cortar(); j.avisar('Nadie encontró cómo entrar a tu casa. Fijate que haya camino hasta la puerta.', 5500); return false; }
      this.empezo = true;
      this.reloj = 0;
      this.avisos.empieza();
    }
    if ((this.nota -= dt) <= 0) {
      this.nota += NOTA;
      const g = CANCION[this.paso % CANCION.length]!;
      if (g >= 0) sonar({ tono: ESCALA[g]!, dura: 0.3, onda: 'triangle', volumen: 0.07 });
      if (this.paso % 4 === 0) sonar({ tono: BAJO[(this.paso >> 3) % 4]!, dura: 0.35, onda: 'triangle', volumen: 0.1 });
      if (this.paso % 2) sonar({ tono: 5200, hasta: 3000, dura: 0.03, onda: 'square', volumen: 0.012 });
      this.paso++;
    }
    if ((this.mueve -= dt) <= 0) { this.mueve = 1.1; for (const v of l) if (Math.random() < 0.8) v.charla.persona?.reaccionar?.('baila'); }
    if ((this.habla -= dt) <= 0 && l.length) { this.habla = 9 + Math.random() * 5; this.dice(elegir(l), this.frases[0]!, '♪', 'encanta'); this.frases.push(this.frases.shift()!); }
    if (!this.medio && this.reloj > BAILE * 0.45) { this.medio = true; this.avisos.medio(l); this.habla = 7; }
    if (this.reloj < BAILE) return true;
    this.cortar();
    this.avisos.termina(l);
    return false;
  }
  cortar(): void { for (const [v, c] of this.citas) suelta(v, c); }
}

/* ---- Una cita ---- */
/** Metros a los que se quedan cerca, a los que pide que la esperen, y a los que se da por perdida; segundos entre un camino y otro. */
const CERCA = 6, PIDE = 13, PERDIDA = 45, CAMINO = 0.9, PUESTA = [0.42, 0.56] as const;
export class Salida implements Encuentro {
  puntos = 12;
  private reloj = 0;
  private camino = 0;
  private solo = 0;
  private habla = 14;
  private llama = 0;
  private cita: Cita;
  readonly hizo: Record<string, number> = {};
  constructor(readonly v: Visitante, j: Juego, private dice: Dice, private alFinal: (completa: boolean) => void) { this.cita = v.p.citar(this.al(j)); }
  get id(): string { return idDe(this.v.p.datos); }
  get gente(): readonly Visitante[] { return [this.v]; }
  renglon(): string { const n = Math.round(Math.max(0, Math.min(100, this.puntos)) / 20); return `con ${this.v.p.datos.nombre} ${'♥'.repeat(n)}${'♡'.repeat(5 - n)}`; }
  /** Al lado de quien juega, sin quedar encima. */
  private al(j: Juego): Cita {
    const [x, y, z] = j.jugador.pos.map((k) => Math.floor(k + 0.01)) as Vec3, l: Vec3[] = [];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) if ((Math.abs(a) > 1 || Math.abs(c) > 1) && j.mundo.dentro(x + a, y + b, z + c) && parable(j.mundo, x + a, y + b, z + c)) l.push([x + a, y + b, z + c]);
    return { lugares: l, estado: 'va', trasnocha: true, paso: 4.4 };
  }
  sumar(que: string, puntos: number): void { this.hizo[que] = (this.hizo[que] ?? 0) + 1; this.puntos = Math.max(0, Math.min(100, this.puntos + puntos)); }
  actualizar(j: Juego, dt: number): boolean {
    const { p } = this.v, u = j.jugador, d = Math.hypot(lejos(u.pos, p.cuerpo.pos), (u.pos[1] - p.cuerpo.pos[1]) * 0.7);
    if (p.cita !== this.cita || p.datos.viaja) { this.alFinal(false); return false; }
    this.reloj += dt;
    this.solo = d > PERDIDA ? this.solo + dt : 0;
    if (this.solo > 6) { suelta(this.v, this.cita); this.alFinal(false); return false; }
    // Buscar el camino cuesta: sólo si se alejaron y hay a dónde ir.
    if ((this.camino -= dt) <= 0) {
      const fallo = this.cita.estado === 'falla';
      this.camino = fallo ? 3 : CAMINO;
      if (d > 3.6 || fallo) { const c = this.al(j); if (c.lugares.length) this.cita = p.citar(c); }
    }
    const a = j.hora;
    this.puntos = Math.max(0, Math.min(100, this.puntos + ritmoCita({ cerca: d < CERCA, sentado: !!u.montura, atardecer: a > PUESTA[0] && a < PUESTA[1] && j.mundo.cima(Math.floor(u.pos[0]), Math.floor(u.pos[2])) < u.pos[1] }) * dt));
    this.llama -= dt;
    if (d > PIDE && this.llama <= 0) { this.llama = 12; this.dice(this.v, elegir(ESPERAME), '💧'); }
    if ((this.habla -= dt) <= 0 && d < CERCA) { this.habla = 24; this.dice(this.v, elegir(CITA), '♥'); }
    if (this.reloj < DURA_CITA) return true;
    this.terminar();
    return false;
  }
  terminar(): void { suelta(this.v, this.cita); this.alFinal(true); }
  cortar(): void { suelta(this.v, this.cita); }
}
