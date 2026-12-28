import type { Mundo } from '../../motor/mundo';
import type { Golpe, Golpeable, Vec3 } from '../../motor/tipos';
import { libre } from '../guardias/reglas';
import { volar, type Chispa } from './vuelo';

export const NOMBRE = 'El Mago del Círculo';
/** Lo que aguanta, y a cuántos metros del centro se da por terminado si alguien se va. */
export const VIDA = 36, SE_FUE = 24;
export interface Fuerza { /** Segundos entre un ataque y otro. */ cada: number; /** Chispas por ataque, y a cuántos metros por segundo van. */ chispas: number; rapidez: number; /** Círculos de fuego que salen del piso. */ brasas: number }
/** Cada vez que pierde un tercio de la vida se le cae una piedra, y pelea mejor. */
export const FUERZAS: readonly Fuerza[] = [
  { cada: 2.4, chispas: 1, rapidez: 10, brasas: 0 },
  { cada: 2.1, chispas: 2, rapidez: 11, brasas: 3 },
  { cada: 1.8, chispas: 3, rapidez: 12, brasas: 5 },
];
export const faseDe = (vida: number): 0 | 1 | 2 => (vida <= VIDA / 3 ? 2 : vida <= (VIDA * 2) / 3 ? 1 : 0);
/** En medios corazones. */
export const DANO = 3;

/** Segundos de aviso antes de tirar, los que se queda en un lugar, y los que no se lo puede volver a lastimar. */
const AVISA = 0.8, QUEDA = 5.5, RESPIRO = 0.2;
/** Vida que pierde en un lugar antes de irse a otro. */
const AGUANTA = 4, ABRE = 0.2, CERCA = 4, LEJOS = 13;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Dónde se puede parar, entre las piedras. */
export function sitiosDe(m: Mundo, centro: Readonly<Vec3>): Vec3[] {
  const l: Vec3[] = [], [x, y, z] = centro;
  for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) {
    const d = Math.hypot(u, v);
    if (d < 2.6 || d > 8.5) continue;
    for (let h = y + 2; h > y - 5; h--) {
      if (!m.solido(x + u, h - 1, z + v)) continue;
      if (![0, 1, 2].some((k) => m.solido(x + u, h + k, z + v)) && !m.liquido(x + u, h, z + v)) l.push([x + u + 0.5, h, z + v + 0.5]);
      break;
    }
  }
  return l;
}

/** Lo que pasa en la pelea y hay que mostrar. */
export interface Vista { chispa(c: Chispa): void; borra(c: Chispa): void; carga(p: Vec3): void; salta(de: Vec3, a: Vec3): void; toca(p: Vec3): void; rebota(): void; cae(fase: number): void; brasas(cuantas: number): void; hiere(dir: Vec3): void }

/** Quien paró las piedras. El acero lo atraviesa: sólo lo tocan los hechizos. Siempre avisa antes de tirar. */
export class Mago {
  vida = VIDA;
  pos: Vec3;
  /** Segundos que faltan para que tire, mientras junta luz. */
  carga = 0;
  readonly blanco: Golpeable;
  chispas: Chispa[] = [];
  private sitios: Vec3[];
  private espera = 2.5;
  private queda = QUEDA;
  private recibio = 0;
  private respiro = 0;
  /** Segundos que no se puede ir, que no hace nada, y que duerme. */
  private atado = 0;
  private quieto = 0;
  private duerme = 0;
  private turno = 0;

  constructor(private m: Mundo, readonly centro: Vec3, jugador: Readonly<Vec3>, private vista: Vista, private azar: () => number = Math.random) {
    this.sitios = sitiosDe(m, centro);
    this.pos = this.elegir(jugador) ?? [centro[0] + 0.5, centro[1] + 2, centro[2] + 0.5];
    const yo = this;
    this.blanco = {
      radio: 0.62, nombre: NOMBRE, hostil: true,
      centro: () => [this.pos[0], this.pos[1] + 1.05, this.pos[2]],
      get dormido() { return yo.duerme > 0; },
      alGolpear: (_, __, g) => this.recibir(g),
      atrapar: (s) => { this.atado = Math.max(this.atado, s * 0.7); },
      // Dormirlo toda la pelea no tendría gracia.
      dormir: (s) => { this.duerme = Math.max(this.duerme, s / 4); this.carga = 0; },
    };
  }
  get fase(): 0 | 1 | 2 { return faseDe(this.vida); }
  get puede(): boolean { return this.quieto <= 0 && this.duerme <= 0; }
  /** Prefiere donde se lo vea entero, y no asomado atrás de una piedra. */
  private elegir(de: Readonly<Vec3>): Vec3 | null {
    const l = this.sitios.filter((p) => { const d = plano(p, de); return d >= CERCA && d <= LEJOS && (!this.pos || plano(p, this.pos) > 3); }), ve = l.filter((p) => { const d = plano(p, de) || 1, a = ((p[2] - de[2]) / d) * 0.7, c = ((de[0] - p[0]) / d) * 0.7; return [-1, 0, 1].every((k) => libre(this.m, [p[0] + a * k, p[1], p[2] + c * k], de)); }), hay = ve.length ? ve : l;
    const p = hay[Math.floor(this.azar() * hay.length)];
    return p ? [...p] : null;
  }
  private recibir(g: Golpe): void {
    if (!this.vida) return;
    if (!g.magia) return this.vista.rebota();
    if (g.congela) { this.quieto = Math.max(this.quieto, g.congela * 0.6); this.carga = 0; }
    // Un empujón le corta lo que estaba por hacer.
    if (!g.dano) { if (g.empuje) { this.quieto = Math.max(this.quieto, 0.8); this.carga = 0; } return; }
    if (this.respiro > 0) return;
    const antes = this.fase;
    this.respiro = RESPIRO; this.duerme = 0;
    this.vida = Math.max(0, this.vida - g.dano);
    this.recibio += g.dano;
    this.vista.toca(this.blanco.centro());
    if (this.vida && this.fase > antes) { this.vista.cae(this.fase); this.recibio = AGUANTA; }
  }
  private tirar(a: Readonly<Vec3>): void {
    const [x, y, z] = this.pos, de: Vec3 = [x, y + 1.3, z], d: Vec3 = [a[0] - x, a[1] + 0.95 - de[1], a[2] - z], l = Math.hypot(...d) || 1, n = FUERZAS[this.fase]!.chispas;
    for (let i = 0; i < n; i++) {
      const g = (i - (n - 1) / 2) * ABRE, c = Math.cos(g), s = Math.sin(g), q: Chispa = { pos: [...de], dir: [(d[0] * c - d[2] * s) / l, d[1] / l, (d[0] * s + d[2] * c) / l], queda: 26, dano: DANO };
      this.chispas.push(q);
      this.vista.chispa(q);
    }
  }
  actualizar(dt: number, jugador: Readonly<Vec3>): void {
    const f = FUERZAS[this.fase]!, [a, b, c] = jugador, presa: Golpeable = { radio: 0.4, centro: () => [a, b + 0.95, c], alGolpear() {} };
    this.chispas = this.chispas.filter((q) => {
      const da = volar(q, this.m, dt, [presa], f.rapidez);
      if (!da && q.queda > 0) return true;
      this.vista.borra(q);
      if (da?.quien && this.vida) this.vista.hiere(q.dir);
      return false;
    });
    if (!this.vida) return;
    this.respiro -= dt; this.atado -= dt; this.quieto -= dt; this.duerme -= dt;
    if (!this.puede) return;
    if (((this.queda -= dt) <= 0 || this.recibio >= AGUANTA) && this.atado <= 0 && !this.carga) {
      const va = this.elegir(jugador);
      this.queda = QUEDA; this.recibio = 0;
      if (va) { const de = this.pos; this.pos = va; this.espera = Math.max(this.espera, 0.6); this.vista.salta(de, va); }
      return;
    }
    if (this.carga > 0) {
      if ((this.carga -= dt) > 0) return;
      this.carga = 0; this.espera = f.cada;
      if (libre(this.m, this.pos, jugador)) this.tirar(jugador); else this.queda = 0;
    } else if ((this.espera -= dt) <= 0) {
      // Una vez cada tres, en lugar de tirar, hace salir fuego del piso.
      if (f.brasas && ++this.turno % 3 === 0) { this.espera = f.cada + 0.6; return this.vista.brasas(f.brasas); }
      this.carga = AVISA;
      this.vista.carga([this.pos[0], this.pos[1] + 1.4, this.pos[2]]);
    }
  }
  cortar(): void { for (const q of this.chispas) this.vista.borra(q); this.chispas = []; }
}
