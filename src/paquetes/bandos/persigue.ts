import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Ciudad, Cultura } from '../ciudades/tipos';
import { Guardia } from '../guardias/guardia';
import { libre } from '../guardias/reglas';
import { escapar } from '../propiedades/escena';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { Senal } from './dibujo';
import { QUIENES } from './reglas';

/** La patrulla es de un señor del Mundo Cosido: alcanza, cobra y se va. */
export type Clase = 'ratero' | 'bromista' | 'patrulla';
export interface Como { nombre: string; color: Color; semilla: number; suya?: Pick<Cultura, 'roles' | 'aspecto'>; /** Si le hablan o le pegan antes de que llegue. */ frena: string }
/** Metros a los que salen, a los que llegan y a los que tira un hechizo. */
const SALEN = [11, 19] as const, TOCA = 1.5, TIRA = 6;
/** Bloques por segundo. Quien juega camina a 4,6 y corre a 7,2: siempre se los puede dejar atrás o alcanzar. */
const CORRE = 5.5, HUYE = 5.9;
/** Segundos hasta que se cansan de seguir, y los que tarda en perderse con lo que se llevó. */
const INSISTE = 28, SE_PIERDE = 30, SE_VA = 6;
const BUSCA = 2600;
/** Lo más que se lleva un ratero: esa parte de las monedas, y nunca más de tantas. */
export const PARTE = 0.1, TOPE = 15;
export const botinDe = (lleva: number): number => Math.min(TOPE, Math.floor(lleva * PARTE));
/** Por arriba de una baranda no se camina. */
const baranda = (j: Juego) => (x: number, y: number, z: number): boolean => j.mundo.cerca(x, y - 1, z);
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export interface Vista {
  /** Llegó hasta quien juega. En un ratero, devuelve lo que se llevó. */
  toca(): number;
  /** Lo alcanzaron con el botín encima. */
  devuelve(monedas: number): void;
  /** Se escapó, o se cansó. */
  fin(monedas: number): void;
}

/** Alguien de un bando enojado, que sigue a quien juega por la ciudad. No lastima. */
export class Perseguidor {
  botin = 0;
  acabo = false;
  private fase: 'sigue' | 'huye' | 'va' = 'sigue';
  private t = 0;
  private piensa = 0;
  private readonly cuerpo: Guardia;
  private readonly senal: Senal;
  private readonly charla: Interactuable;
  private readonly blanco: Golpeable;

  constructor(private j: Juego, c: Pick<Ciudad, 'cultura'>, readonly clase: Clase, pos: Vec3, private vista: Vista, private como?: Como) {
    const { roles } = como?.suya ?? CULTURAS[c.cultura]!, rol = roles.find((x) => !x.nino && !!x.vela === !!como), nombre = como?.nombre ?? (clase === 'ratero' ? 'Ratero de la Bandada' : 'Candil ofendido'), centro = (): Vec3 => [this.pos[0], this.pos[1] + 1, this.pos[2]];
    this.cuerpo = new Guardia(j, c, como?.semilla ?? (clase === 'ratero' ? 811 : 823), [pos[0] + 0.5, pos[1], pos[2] + 0.5], rol, como?.suya);
    this.cuerpo.soltarFarol();
    this.senal = new Senal('flecha', como?.color ?? QUIENES[clase === 'ratero' ? 'bandada' : 'magos'].color);
    j.render.objetos.add(this.senal.objeto);
    this.charla = { radio: 0.8, nombre, rotulo: como ? `Hablar con ${nombre}` : 'Frenarlo', centro, alUsar: () => this.frenar() };
    this.blanco = { radio: 0.6, nombre, centro, alGolpear: () => this.frenar() };
    j.interactuables.add(this.charla); j.golpeables.add(this.blanco);
  }
  /** Un lugar cerca de quien juega, al que se llega a pie y que no esté a la vista. */
  static sitio(j: Juego, azar: () => number): Vec3 | null {
    const u = j.jugador, de = celdaDe(j.mundo, u.pos);
    if (!de) return null;
    const l = alcanzar(j.mundo, de, BUSCA, undefined, baranda(j)).lugares.filter((p) => { const d = plano(p, u.pos); return d > SALEN[0] && d < SALEN[1]; });
    for (let i = 0; i < 14 && l.length; i++) { const p = l[Math.floor(azar() * l.length)]!; if (!libre(j.mundo, u.pos, p)) return p; }
    return null;
  }
  get pos(): Vec3 { return this.cuerpo.pos; }
  get huye(): boolean { return this.fase === 'huye'; }
  /** Clic de cualquiera de los dos: se rinde enseguida. */
  private frenar(): void {
    if (this.fase === 'va') return;
    if (this.como) { this.cuerpo.reaccionar('niega'); return this.j.avisar(this.como.frena, 3000); }
    const n = this.botin;
    this.botin = 0;
    this.cuerpo.reaccionar('niega');
    if (n) this.vista.devuelve(n);
    else this.j.avisar(this.clase === 'ratero' ? '«¡Eh, eh! ¿Yo? Paseaba.»' : '«¡Me viste! Así no tiene gracia.»', 3000);
    this.irse();
  }
  private irse(): void { this.fase = 'va'; this.t = 0; this.piensa = 0; this.cuerpo.a.ruta = []; }
  private alejarse(): void {
    const { pos } = this.j.jugador;
    this.cuerpo.a.ruta = escapar(this.j.mundo, this.pos, pos, 1500, (p) => plano(p, pos) > 9, Math.random, baranda(this.j)).slice(1);
  }
  actualizar(dt: number): void {
    const u = this.j.jugador, a = this.cuerpo.a, d = plano(this.pos, u.pos), cerca = Math.abs(this.pos[1] - u.pos[1]) < 2.2;
    this.t += dt; this.piensa -= dt;
    if (this.fase === 'sigue') {
      if (this.piensa <= 0) {
        this.piensa = 0.45;
        const de = celdaDe(this.j.mundo, this.pos), meta = celdaDe(this.j.mundo, u.pos), l = de && meta ? alcanzar(this.j.mundo, de, BUSCA, (p) => p.join() === meta.join(), baranda(this.j)) : null;
        if (l?.hallado) a.ruta = l.ruta(l.hallado).slice(1);
      }
      if (cerca && (this.clase !== 'bromista' ? d < TOCA : d < TIRA && libre(this.j.mundo, this.pos, u.pos))) {
        this.cuerpo.mirar(u.pos);
        this.botin = this.vista.toca();
        this.cuerpo.reaccionar(this.como ? 'niega' : 'rie');
        a.ruta = []; this.t = this.piensa = 0;
        this.fase = this.botin ? 'huye' : 'va';
      } else if (this.t > INSISTE) { this.vista.fin(0); this.irse(); }
    } else if (!a.ruta.length && this.piensa <= 0) { this.piensa = 0.5; this.alejarse(); }
    if (this.fase === 'huye' && (this.t > SE_PIERDE || d > 40)) { this.vista.fin(this.botin); this.botin = 0; this.irse(); }
    if (this.fase === 'va' && (this.t > SE_VA || d > 30)) this.acabo = true;
    this.cuerpo.actualizar(dt, this.fase === 'sigue' ? CORRE : this.fase === 'huye' ? HUYE : 4, this.fase === 'sigue');
    this.senal.actualizar(this.pos, dt);
  }
  liberar(): void { this.cuerpo.liberar(); this.senal.liberar(); this.j.interactuables.delete(this.charla); this.j.golpeables.delete(this.blanco); }
}

/** Un hipo que hace saltar cada tanto. Con los pies en el piso y saltos bajitos: no tira a nadie de una isla. */
export class Hipo {
  private queda = 0;
  private espera = 0;
  empezar(): void { this.queda = 14; this.espera = 0.4; }
  parar(): void { this.queda = 0; }
  actualizar(j: Juego, dt: number): void {
    if (this.queda <= 0) return;
    this.queda -= dt;
    if ((this.espera -= dt) > 0 || !j.jugador.enSuelo || j.jugador.montura) return;
    this.espera = 2.2;
    j.jugador.vel[1] = Math.max(j.jugador.vel[1], 4.6);
    sonar({ tono: 420, hasta: 880, dura: 0.12, onda: 'triangle', volumen: 0.09 });
    const [x, y, z] = j.jugador.pos;
    j.render.particulas.estallar([x - 0.5, y + 1, z - 0.5], { arriba: '#b9a2f0', lado: '#ffffff' }, 14);
  }
}
