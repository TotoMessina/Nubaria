import type { Caido } from '../../motor/caidos';
import { rayo } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import { blanco } from './centella';
import type { Efectos } from './efectos';
import type { Objetos } from './objetos';
import { enemigos, metros, type Ayuda, type Poder, type Tecla } from './rol';

/** Lo que gasta juntar una esquirla y dar un tirón. */
export const JUNTA = 6, TIRON = 10;
const TOQUE = 0.2;
/** Segundos por esquirla, los que duran girando, medios corazones que pega cada una y los que para. */
export const CADA = 0.32, DURAN = 25, DANO = 3, PARA = 2;
/** El tirón: metros a los que llega y segundos que tira. */
export const ALCANCE = 13;
const TIRA = 0.9;
const RAPIDO = 24, LEJOS = 24;
/** La tormenta de hierro: segundos, metros, medios corazones y cada cuánto pega. */
export const TORMENTA = { dura: 8, radio: 5.5, dano: 3, cada: 0.5 } as const;

/** Mantener: junta esquirlas que giran y paran golpes. Un toque: las lanza; sin esquirlas, atrae lo tirado y a quien ataque. */
export class Iman implements Poder {
  private lleva = -1;
  private junta = 0;
  private giro = 0;
  private queda = 0;
  private salen: { pos: Vec3; a: Golpeable | null; hasta: Vec3; en: number }[] = [];
  private tira = 0;
  private atraidos = new Set<Caido>();
  private pega = 0;
  esquirlas = 0;
  furia = 0;
  constructor(private a: Ayuda, private efectos: () => Efectos | null, private objetos: () => Objetos | null) {}
  get ocupado(): boolean { return this.lleva >= TOQUE || this.salen.length > 0; }
  get tope(): number { return 4 + this.a.nivel; }
  get cuenta(): { hay: number; tope: number } { return { hay: this.esquirlas, tope: this.tope }; }
  cortar(): void { this.lleva = -1; this.esquirlas = this.furia = this.tira = this.junta = 0; this.salen = []; this.atraidos.clear(); }

  /** Cada esquirla que gira para un golpe chico y se rompe. En la tormenta, los golpes llegan a la mitad. */
  guardia(j: Juego, dano: number): number {
    if (this.furia > 0) return Math.floor(dano / 2);
    let resta = dano;
    while (resta > 0 && this.esquirlas > 0) { this.esquirlas--; resta -= PARA; }
    if (resta < dano) { sonar({ tono: 1100, hasta: 300, dura: 0.16, onda: 'square', volumen: 0.05 }); this.a.cargar(4); const p = j.jugador.pos; j.render.particulas.estallar([p[0] - 0.5, p[1] + 0.6, p[2] - 0.5], { arriba: '#59616e', lado: '#c98a5a' }, 10); }
    return Math.max(0, resta);
  }
  /** Dónde va cada esquirla de las que giran. */
  private lugar(j: Juego, i: number, n: number, radio = 1.25): Vec3 { const a = this.giro + (i / n) * Math.PI * 2, [x, y, z] = j.jugador.pos; return [x + Math.cos(a) * radio, y + 1.25 + Math.sin(this.giro * 1.7 + i * 2.1) * 0.22, z + Math.sin(a) * radio]; }
  /** Contra `g`, o si no hay nadie, hacia donde se mira. */
  private lanzar(j: Juego, g: Golpeable | null): void {
    const o = j.jugador.ojos, d = j.jugador.mirada, l = rayo(j.mundo, o, d, LEJOS, true), hasta: Vec3 = l?.punto ?? [o[0] + d[0] * LEJOS, o[1] + d[1] * LEJOS, o[2] + d[2] * LEJOS];
    this.salen.push(...Array.from({ length: this.esquirlas }, (_, i) => ({ pos: this.lugar(j, i, this.esquirlas), a: g, hasta, en: i * 0.05 })));
    this.esquirlas = 0;
    sonar({ tono: 400, hasta: 1300, dura: 0.22, onda: 'triangle', volumen: 0.1 });
  }
  private tironear(j: Juego): void {
    if (!this.a.gastar(TIRON)) return;
    const p = j.jugador.pos;
    this.tira = TIRA;
    this.atraidos = new Set([...j.caidos.lista].filter((c) => metros(c.pos, p) < ALCANCE));
    for (const c of this.atraidos) { c.espera = 0; c.aparte = false; }
    const van = enemigos(j.golpeables, p, ALCANCE * 0.7);
    for (const g of van) { const c = g.centro(), l = Math.max(0.1, metros(c, p)); g.alGolpear(j, [(p[0] - c[0]) / l, 0.2, (p[2] - c[2]) / l], { dano: 1, empuje: 1.4, congela: 0.8 }); }
    this.a.cargar(3 * van.length);
    this.efectos()?.onda([p[0], p[1] + 0.06, p[2]], 4, ['#e3c6d2', '#8c4a5e']);
    sonar({ tono: 700, hasta: 160, dura: 0.35, onda: 'triangle', volumen: 0.1 });
  }
  private mover(j: Juego, dt: number): void {
    const [x, y, z] = j.jugador.pos;
    if ((this.tira -= dt) > 0) for (const c of this.atraidos) {
      if (!j.caidos.lista.has(c)) { this.atraidos.delete(c); continue; }
      const l = Math.max(0.5, metros(c.pos, [x, y + 0.6, z]));
      c.vel = [((x - c.pos[0]) / l) * 14, ((y + 0.9 - c.pos[1]) / l) * 14 + 2, ((z - c.pos[2]) / l) * 14];
      c.apoyado = false;
    }
    this.salen = this.salen.filter((s) => {
      if ((s.en -= dt) > 0) { this.objetos()?.esquirla(s.pos, this.giro * 3); return true; }
      const g = s.a;
      if (g && (g.radio <= 0 || !j.golpeables.has(g))) return false;
      const c = g?.centro() ?? s.hasta, l = metros(c, s.pos), da = RAPIDO * dt;
      if (l > da + (g?.radio ?? 0) * 0.5) { for (const e of [0, 1, 2] as const) s.pos[e] += ((c[e] - s.pos[e]) / l) * da; this.objetos()?.esquirla(s.pos, this.giro * 6); return true; }
      if (g) { const m = Math.max(0.1, metros(c, [x, y, z])); g.alGolpear(j, [(c[0] - x) / m, 0.1, (c[2] - z) / m], { dano: DANO, empuje: 0.3, congela: 0 }); this.a.cargar(4); }
      j.render.particulas.estallar([c[0] - 0.5, c[1] - 0.5, c[2] - 0.5], { arriba: '#59616e', lado: '#c98a5a' }, 6);
      sonar({ tono: 1500, hasta: 700, dura: 0.07, onda: 'square', volumen: 0.04 });
      return false;
    });
  }
  private tormenta(j: Juego, dt: number): void {
    this.furia = Math.max(0, this.furia - dt);
    if ((this.pega -= dt) > 0) return;
    this.pega = TORMENTA.cada;
    const p = j.jugador.pos;
    for (const g of enemigos(j.golpeables, [p[0], p[1] + 1, p[2]], TORMENTA.radio)) { const c = g.centro(), l = Math.max(0.1, metros(c, p)); g.alGolpear(j, [(c[0] - p[0]) / l, 0.2, (c[2] - p[2]) / l], { dano: TORMENTA.dano, empuje: 0.7, congela: 0 }); }
  }
  actualizar(j: Juego, dt: number, t: Tecla): void {
    this.giro += dt * (this.furia ? 7 : 2.6);
    if (this.furia > 0) this.tormenta(j, dt);
    if (this.esquirlas && (this.queda -= dt) <= 0) this.esquirlas = 0;
    if (t.baja && t.libre) this.lleva = this.junta = 0; else if (this.lleva >= 0) this.lleva += dt;
    if (t.pide && t.libre && this.lleva >= TOQUE && this.esquirlas < this.tope && (this.junta -= dt) <= 0) {
      if (this.a.gastar(JUNTA)) {
        this.esquirlas++; this.junta = CADA; this.queda = DURAN;
        this.a.usar(1);
        sonar({ tono: 500 + this.esquirlas * 90, dura: 0.1, onda: 'triangle', volumen: 0.07 });
      } else this.junta = 1;
    }
    if (t.sube && this.lleva >= 0) {
      const g = this.esquirlas ? blanco(j.mundo, j.jugador, j.golpeables) : null;
      if (this.esquirlas && (g || this.lleva < TOQUE)) this.lanzar(j, g); else if (this.lleva < TOQUE) this.tironear(j);
    }
    if (!t.pide) this.lleva = -1;
    this.mover(j, dt);
    const o = this.objetos();
    for (let i = 0; i < this.esquirlas; i++) o?.esquirla(this.lugar(j, i, this.esquirlas), this.giro * 2 + i);
    if (this.furia > 0) for (let i = 0; i < 16; i++) o?.esquirla(this.lugar(j, i, 16, 2 + (i % 4) * 1.1), this.giro * 3 + i);
  }
  /** Tormenta de hierro: un remolino que lastima a lo que se acerque. */
  maximo(): boolean {
    this.furia = TORMENTA.dura; this.pega = 0;
    [110, 147, 196].forEach((tono, i) => sonar({ tono, hasta: tono * 2, dura: 0.8, onda: 'sawtooth', volumen: 0.07, demora: i * 0.08 }));
    return true;
  }
}
