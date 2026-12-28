import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Golpe, Golpeable, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { Guardia } from '../guardias/guardia';
import { libre } from '../guardias/reglas';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { volar, type Chispa } from './vuelo';

/** Toques que hacen falta para ganar, y a cuántos metros se da por terminado si alguien se va. */
export const TOQUES = 3, SE_FUE = 30;
export interface Fuerza { titulo: string; /** Segundos entre una chispa y otra. */ cada: number; /** Bloques por segundo que camina, y que vuela su chispa. */ camina: number; chispa: number; /** Toques que le para un escudo. */ escudo: number }
/** Cada vez que se gana en una ciudad, la próxima sale alguien mejor. */
export const FUERZAS: readonly Fuerza[] = [
  { titulo: 'aprendiz', cada: 2.5, camina: 2, chispa: 8, escudo: 0 },
  { titulo: 'oficial', cada: 2, camina: 2.8, chispa: 10, escudo: 0 },
  { titulo: 'gran duelista', cada: 1.6, camina: 3.6, chispa: 12, escudo: 1 },
];
/** Quién sale en cada ciudad, del más nuevo al mejor. */
export const RIVALES: Readonly<Record<string, readonly [string, string, string]>> = {
  escarcha: ['Copo', 'Alud', 'Boreal'], bosque: ['Zarzamora', 'Tilo', 'Secuoya'], hongos: ['Bejín', 'Lamparilla', 'Micelio'],
  prisma: ['Faceta', 'Destello', 'Cenit'], volcan: ['Pómez', 'Fumarola', 'Géiser'], cerezos: ['Farolito', 'Abanico', 'Pétalo'],
};
export const nivelDe = (ganados: number): 0 | 1 | 2 => Math.max(0, Math.min(2, Math.floor(ganados) || 0)) as 0 | 1 | 2;

/** Segundos de aviso antes de tirar, los que no se puede volver a tocar a alguien, y la cuenta para empezar. */
const AVISA = 0.6, RESPIRO = 1.2, CUENTA = 3, PIENSA = 0.7, BUSCA = 700, LEJOS = 22;
/** Metros a los que le gusta estar. */
const CERCA = 5, APARTE = 11;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Un lugar cerca, a la vista de quien juega, para que alguien se pare enfrente. */
export function enfrente(m: Mundo, pos: Readonly<Vec3>, azar: () => number): Vec3 | null {
  const de = celdaDe(m, [...pos]);
  if (!de) return null;
  const l = alcanzar(m, de, BUSCA).lugares.filter((p) => { const d = plano(p, de); return d >= 6 && d <= 9 && Math.abs(p[1] - de[1]) <= 2 && libre(m, [p[0] + 0.5, p[1], p[2] + 0.5], pos); });
  const p = l[Math.floor(azar() * l.length)];
  return p ? [p[0] + 0.5, p[1], p[2] + 0.5] : null;
}

export type Final = 'gano' | 'perdio' | 'nada';
/** Lo que pasa en el duelo y hay que mostrar. */
export interface Vista { chispa(c: Chispa): void; borra(c: Chispa): void; carga(p: Vec3): void; toque(p: Vec3, aQuien: 'vos' | 'rival', parado: boolean): void; marcador(): void }

/** Un duelo de chispas que no lastiman: gana quien toca tres veces. */
export class Duelo {
  mios = 0;
  suyos = 0;
  cuenta = CUENTA;
  final: Final | null = null;
  readonly fuerza: Fuerza;
  readonly nombre: string;
  readonly cuerpo: Guardia;
  /** A lo que apuntan los hechizos. No está entre los golpeables del juego: ni una espada ni quien acompaña se meten. */
  readonly blanco: Golpeable;
  chispas: Chispa[] = [];
  private escudo: number;
  private espera: number;
  private carga = 0;
  private piensa = 0;
  private respiro = 0;
  private miRespiro = 0;
  /** Segundos que no camina, y que no hace nada. */
  private atado = 0;
  private quieto = 0;
  private duerme = 0;

  constructor(private j: Juego, readonly ciudad: Ciudad, readonly nivel: 0 | 1 | 2, pos: Vec3, private vista: Vista, private ampara: () => boolean, private azar: () => number = Math.random) {
    this.fuerza = FUERZAS[nivel]!;
    this.nombre = RIVALES[ciudad.cultura]?.[nivel] ?? 'Alguien';
    this.escudo = this.fuerza.escudo;
    this.espera = this.fuerza.cada;
    const adultos = CULTURAS[ciudad.cultura]!.roles.filter((r) => !r.nino && !r.vela);
    this.cuerpo = new Guardia(j, ciudad, 301 + nivel * 17, pos, adultos[(nivel * 5 + 2) % adultos.length]);
    this.cuerpo.mirar(j.jugador.pos);
    const yo = this;
    this.blanco = {
      radio: 0.55, nombre: this.nombre, hostil: true,
      centro: () => { const [x, y, z] = this.cuerpo.pos; return [x, y + 1, z]; },
      get dormido() { return yo.duerme > 0; },
      alGolpear: (_, __, g) => this.recibir(g),
      atrapar: (s) => { this.atado = Math.max(this.atado, s); this.cuerpo.a.ruta = []; },
      // Dormir a alguien todo un duelo no tiene gracia.
      dormir: (s) => { this.duerme = Math.max(this.duerme, s / 3); this.frenar(); },
    };
  }
  private frenar(): void { this.carga = 0; this.cuerpo.a.ruta = []; }
  private recibir(g: Golpe): void {
    if (this.final || this.cuenta > 0) return;
    if (g.congela) { this.quieto = Math.max(this.quieto, g.congela); this.frenar(); }
    // Un empujón le corta la chispa y lo deja pensando.
    if (!g.dano) { if (g.empuje) { this.quieto = Math.max(this.quieto, 0.8); this.frenar(); } return; }
    if (this.respiro > 0) return;
    this.respiro = RESPIRO; this.duerme = this.quieto = 0;
    const para = this.escudo > 0;
    if (para) this.escudo--; else this.mios++;
    this.vista.toque(this.blanco.centro(), 'rival', para);
    if (!para) this.cuerpo.reaccionar('niega');
    this.vista.marcador();
    if (this.mios >= TOQUES) this.final = 'gano';
  }
  private apuntado(): Golpeable {
    const [x, y, z] = this.j.jugador.pos;
    return { radio: 0.4, centro: () => [x, y + 0.95, z], alGolpear: () => {} };
  }
  private tocarme(): void {
    if (this.miRespiro > 0) return;
    this.miRespiro = RESPIRO;
    const para = this.ampara(), { pos } = this.j.jugador;
    if (!para) this.suyos++;
    this.vista.toque([pos[0], pos[1] + 1, pos[2]], 'vos', para);
    this.vista.marcador();
    if (this.suyos >= TOQUES) this.final = 'perdio';
  }
  private moverse(): void {
    const { mundo: m, jugador: u } = this.j, de = celdaDe(m, this.cuerpo.pos);
    if (!de) return;
    const a = alcanzar(m, de, 260), l = a.lugares.filter((p) => { const d = plano([p[0] + 0.5, p[1], p[2] + 0.5], u.pos); return d >= CERCA && d <= APARTE && Math.abs(p[1] - u.pos[1]) < 4 && libre(m, [p[0] + 0.5, p[1], p[2] + 0.5], u.pos); });
    const p = l[Math.floor(this.azar() * l.length)];
    if (p) { this.cuerpo.a.ruta = a.ruta(p).slice(1, 7); return; }
    // Desde acá no hay de dónde verlo: va hacia donde está.
    const lejos = alcanzar(m, de, BUSCA * 3, (q) => plano(q, u.pos) < APARTE - 2 && libre(m, [q[0] + 0.5, q[1], q[2] + 0.5], u.pos));
    if (lejos.hallado) this.cuerpo.a.ruta = lejos.ruta(lejos.hallado).slice(1, 12);
  }
  actualizar(dt: number): void {
    const { jugador: u, mundo: m } = this.j, x = this.cuerpo;
    if (this.final) return;
    if (plano(x.pos, u.pos) > SE_FUE || Math.abs(x.pos[1] - u.pos[1]) > LEJOS) { this.final = 'nada'; return; }
    this.respiro -= dt; this.miRespiro -= dt; this.atado -= dt; this.quieto -= dt; this.duerme -= dt;
    this.chispas = this.chispas.filter((c) => {
      const da = volar(c, m, dt, [this.apuntado()], this.fuerza.chispa);
      if (!da && c.queda > 0) return true;
      this.vista.borra(c);
      if (da?.quien && !this.final) this.tocarme();
      return false;
    });
    if (this.cuenta > 0) { this.cuenta -= dt; x.mirar(u.pos); return x.actualizar(dt, 0, true); }
    const puede = this.quieto <= 0 && this.duerme <= 0;
    if (puede) {
      if ((this.piensa -= dt) <= 0 && this.atado <= 0 && !x.a.ruta.length && !this.carga) { this.piensa = PIENSA * (0.6 + this.azar()); this.moverse(); }
      const ve = libre(m, x.pos, u.pos);
      if (this.carga > 0) {
        if ((this.carga -= dt) <= 0) { this.carga = 0; this.espera = this.fuerza.cada; if (ve) this.tirar(); }
      } else if ((this.espera -= dt) <= 0 && ve) {
        // Se planta y se le junta la luz en la mano: ahí hay que correrse.
        this.carga = AVISA; x.a.ruta = [];
        this.vista.carga([x.pos[0], x.pos[1] + 1.3, x.pos[2]]);
      }
    }
    x.actualizar(dt, puede ? this.fuerza.camina : 0, puede);
    if (puede && !x.a.ruta.length) x.mirar(u.pos);
  }
  private tirar(): void {
    const { pos } = this.j.jugador, [a, b, c] = this.cuerpo.pos, de: Vec3 = [a, b + 1.3, c], d: Vec3 = [pos[0] - a, pos[1] + 0.95 - de[1], pos[2] - c], l = Math.hypot(...d) || 1;
    const s: Chispa = { pos: de, dir: d.map((v) => v / l) as Vec3, queda: 26, dano: 0 };
    this.chispas.push(s);
    this.vista.chispa(s);
  }
  /** Saca lo que haya en el aire. */
  cortar(): void { for (const c of this.chispas) this.vista.borra(c); this.chispas = []; }
}
