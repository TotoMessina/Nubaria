import { rayo, rayoEsfera } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Intencion, Jugador } from '../../motor/jugador';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import type { Efectos } from './efectos';
import type { Objetos } from './objetos';
import { enemigos, metros, type Ayuda, type Poder, type Tecla } from './rol';

/** Lo que gasta un haz y cada segundo de propulsores. */
export const HAZ = 10, EMPUJE = 10;
const TOQUE = 0.2, ENTRE = 0.3;
/** El haz atraviesa a todos los que estén en línea: metros, cuánto perdona y medios corazones. */
export const LEJOS = 32, PERDONA = 0.5, DANO = 5;
/** Metros por segundo para arriba y para los costados, y qué tan rápido responde. */
const SUBE = 7.5, ANDA = 10, RESPONDE = 4;
/** Las placas: medios corazones que paran, segundos sin golpes para que vuelvan, y segundos por cada uno. */
export const PLACAS = 4;
const CALMA = 6, RITMO = 2.5;
/** La andanada: cuántos cohetes, a qué distancia buscan, medios corazones, metros por segundo y segundos entre uno y otro. */
export const ANDANADA = { cuantos: 12, radio: 26, dano: 5, estalla: 2.5, rapido: 20, cada: 0.09 } as const;

/** Los propulsores: para arriba solos, y para los costados con las teclas de caminar. `quieto` deja de subir. */
export function propulsar(j: Jugador, i: Pick<Intencion, 'avance' | 'lateral'>, dt: number, quieto: boolean): void {
  if (j.enSuelo) { j.vel[1] = Math.max(j.vel[1], 5); j.pos[1] += 0.01; j.enSuelo = false; }
  j.suelto = 'vuelo';
  const l = Math.hypot(i.lateral, i.avance) || 1, cs = Math.cos(j.yaw), sn = Math.sin(j.yaw), k = 1 - Math.exp(-dt * RESPONDE);
  const va: Vec3 = [((i.lateral * cs + i.avance * sn) / l) * ANDA, quieto ? 0 : SUBE, ((i.lateral * sn - i.avance * cs) / l) * ANDA];
  for (const e of [0, 1, 2] as const) j.vel[e] += (va[e] - j.vel[e]) * k;
}
/** Todos los que ataca el haz hasta la primera pared, del más cercano al más lejano. */
export function enLinea(j: Juego): { van: Golpeable[]; fin: Vec3 } {
  const o = j.jugador.ojos, d = j.jugador.mirada, tapa = rayo(j.mundo, o, d, LEJOS, true), hasta = tapa ? metros(tapa.punto, o) : LEJOS;
  const van = [...j.golpeables].flatMap((g) => { const t = g.hostil && g.radio > 0 ? rayoEsfera(o, d, g.centro(), g.radio + PERDONA) : null; return t !== null && t < hasta ? [{ g, t }] : []; }).sort((a, b) => a.t - b.t).map((x) => x.g);
  return { van, fin: [o[0] + d[0] * hasta, o[1] + d[1] * hasta, o[2] + d[2] * hasta] };
}
interface Cohete { pos: Vec3; vel: Vec3; a: Golpeable; sale: number; queda: number }

/** Un toque: haz de luz. Mantener: propulsores. Las placas paran los primeros golpes. */
export class Armazon implements Poder {
  private lleva = -1;
  private vuela = false;
  private espera = 0;
  private calma = 0;
  private cohetes: Cohete[] = [];
  placas = PLACAS;
  constructor(private a: Ayuda, private efectos: () => Efectos | null, private objetos: () => Objetos | null) {}
  get ocupado(): boolean { return this.vuela; }
  get tope(): number { return PLACAS + (this.a.nivel - 1) * 2; }
  cortar(j: Juego): void { this.bajar(j); this.lleva = -1; this.cohetes = []; }
  private bajar(j: Juego): void { if (!this.vuela) return; this.vuela = false; if (j.jugador.suelto === 'vuelo') j.jugador.suelto = 'aire'; }
  get cuenta(): { hay: number; tope: number } { return { hay: this.placas, tope: this.tope }; }
  guardia(_j: Juego, dano: number): number {
    this.calma = 0;
    const para = Math.min(this.placas, dano);
    if (!para) return dano;
    this.placas -= para;
    sonar({ tono: 880, hasta: this.placas ? 620 : 220, dura: 0.2, onda: 'square', volumen: 0.05 });
    if (!this.placas) this.a.avisar('Te quedaste sin placas. Vuelven si no te pegan por un rato.');
    return dano - para;
  }
  private tirar(j: Juego): void {
    if (this.espera > 0 || !this.a.gastar(HAZ)) return;
    this.espera = ENTRE;
    const yo = j.jugador, o = yo.ojos, d = yo.mirada, { van, fin } = enLinea(j);
    this.efectos()?.haz([o[0] + Math.cos(yo.yaw) * 0.26 + d[0] * 0.6, o[1] - 0.2 + d[1] * 0.6, o[2] + Math.sin(yo.yaw) * 0.26 + d[2] * 0.6], fin, '#8ff0ea');
    sonar({ tono: 520, hasta: 1500, dura: 0.14, onda: 'triangle', volumen: 0.09 });
    for (const g of van) {
      const c = g.centro();
      g.alGolpear(j, d, { dano: DANO + this.a.nivel - 1, empuje: 0.8, congela: 0 });
      j.render.particulas.estallar([c[0] - 0.5, c[1] - 0.5, c[2] - 0.5], { arriba: '#e6fffb', lado: '#8ff0ea' }, 10);
    }
    if (van.length) { this.a.usar(12 * van.length, true); this.a.cargar(7 * van.length); }
  }
  /** Los cohetes buscan solos y estallan al llegar. */
  private guiar(j: Juego, dt: number): void {
    this.cohetes = this.cohetes.filter((c) => {
      if ((c.sale -= dt) > 0) return true;
      const vivo = c.a.radio > 0 && j.golpeables.has(c.a), meta = vivo ? c.a.centro() : null;
      if (meta) { const l = Math.max(0.01, metros(meta, c.pos)), k = 1 - Math.exp(-dt * 7); for (const e of [0, 1, 2] as const) c.vel[e] += (((meta[e] - c.pos[e]) / l) * ANDANADA.rapido - c.vel[e]) * k; }
      const da = Math.hypot(...c.vel) * dt;
      for (const e of [0, 1, 2] as const) c.pos[e] += c.vel[e] * dt;
      c.queda -= dt;
      const pared = c.queda < 2.6 && j.mundo.solido(Math.floor(c.pos[0]), Math.floor(c.pos[1]), Math.floor(c.pos[2]));
      if (!pared && c.queda > 0 && !(meta && metros(meta, c.pos) < c.a.radio + da + 0.25)) { this.objetos()?.cohete(c.pos, c.vel); return true; }
      const van = enemigos(j.golpeables, c.pos, ANDANADA.estalla);
      for (const g of van) { const q = g.centro(), l = Math.max(0.1, metros(q, c.pos)); g.alGolpear(j, [(q[0] - c.pos[0]) / l, 0.2, (q[2] - c.pos[2]) / l], { dano: g === c.a ? ANDANADA.dano : 2, empuje: 0.8, congela: 0 }); }
      j.render.particulas.estallar([c.pos[0] - 0.5, c.pos[1] - 0.5, c.pos[2] - 0.5], { arriba: '#ffd27a', lado: '#c07a45' }, 14);
      sonar({ tono: 180, hasta: 60, dura: 0.2, onda: 'sawtooth', volumen: 0.07 });
      return false;
    });
  }
  actualizar(j: Juego, dt: number, t: Tecla): void {
    const yo = j.jugador;
    this.espera -= dt;
    this.calma += dt;
    if (this.calma > CALMA && this.placas < this.tope) { this.calma -= RITMO; this.placas++; }
    this.guiar(j, dt);
    if (t.baja) this.lleva = 0; else if (this.lleva >= 0) this.lleva += dt;
    if (t.sube && this.lleva >= 0 && this.lleva < TOQUE && !this.vuela) this.tirar(j);
    if (!t.pide || !t.libre) { this.bajar(j); if (!t.pide) this.lleva = -1; return; }
    if (this.lleva < TOQUE) return;
    if (!this.vuela) sonar({ tono: 90, hasta: 260, dura: 0.4, onda: 'sawtooth', volumen: 0.07 });
    if (!this.a.gastar(EMPUJE * dt)) { this.a.agotar(); this.bajar(j); this.lleva = -1; return; }
    this.vuela = true;
    propulsar(yo, j.entrada, dt, j.entrada.agacha);
    const va = Math.hypot(...yo.vel) * dt;
    this.a.usar(Math.min(2, va));
    this.a.cargar(va * 0.06);
    if (Math.random() < dt * 30) j.render.particulas.estallar([yo.pos[0] - 0.5, yo.pos[1] - 0.8, yo.pos[2] - 0.5], { arriba: '#ffd27a', lado: '#8ff0ea' }, 1);
  }
  /** Andanada: cohetes que se reparten entre lo que ataque cerca. */
  maximo(j: Juego): boolean {
    const yo = j.jugador, van = enemigos(j.golpeables, yo.pos, ANDANADA.radio);
    if (!van.length) return false;
    const cs = Math.cos(yo.yaw), sn = Math.sin(yo.yaw), [x, y, z] = yo.pos;
    this.cohetes = Array.from({ length: ANDANADA.cuantos }, (_, i) => { const lado = i % 2 ? 1 : -1, abre = lado * (3 + (i % 3) * 2); return { pos: [x + cs * lado * 0.35, y + 1.5, z + sn * lado * 0.35], vel: [cs * abre, 9 + (i % 4), sn * abre], a: van[i % van.length]!, sale: i * ANDANADA.cada, queda: 3 } satisfies Cohete; });
    sonar({ tono: 240, hasta: 900, dura: 0.6, onda: 'sawtooth', volumen: 0.08 });
    return true;
  }
}
