import type { Juego } from '../../motor/juego';
import type { Interactuable, Reaccion, Vec3 } from '../../motor/tipos';
import { Andador } from '../propiedades/escena';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import type { Cita, Poblador } from '../pueblo/poblador';
import { idDe } from '../pueblo/vida';
import { esMueble, type Asiento } from './lugar';
import type { Pedido } from './reglas';

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
export type Llega = 'va' | 'esta' | 'falla';
/** Alguien que se puede mandar de un lugar a otro, sea del pueblo o de paso. */
export interface Cuerpo {
  readonly nombre: string;
  readonly semilla: number;
  /** Si es del pueblo, quién es. */
  readonly vecino?: Poblador;
  readonly pos: Readonly<Vec3>;
  readonly estado: Llega;
  readonly centro: () => Vec3;
  ir(p: Vec3, asiento?: Asiento): void;
  mirar(p: Readonly<Vec3>): void;
  reaccionar(r: Reaccion): void;
  /** Termina su visita. Devuelve true cuando ya no está. */
  irse(j: Juego, afuera: Vec3, dt: number): boolean;
  actualizar(j: Juego, dt: number): void;
  liberar(j: Juego): void;
}

const PASO = 1.9, BAJA = 3.4, SUBE = 3.2, ALTO = 13, BUSCA = 2600;
const medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];

/** Alguien de paso: baja con su sombrilla, entra, y se va por donde vino. */
export class Viajero implements Cuerpo {
  readonly nombre: string;
  estado: Llega = 'va';
  private a: Andador;
  private visible: Quien;
  private figura: FiguraPoblador;
  private espera: { p: Vec3; asiento?: Asiento } | null = null;
  private yendo = false;
  private sillon: Asiento | null = null;
  constructor(j: Juego, readonly semilla: number, private piso: Vec3, usados: readonly string[] = []) {
    const [x, y, z] = medio(piso), azar = (k: number) => ((semilla * 9301 + k * 49297) % 233280) / 233280;
    let k = 0;
    const datos = alguienNuevo([], semilla % 997, [x, y, z], () => azar(++k));
    let otro = datos.nombre;
    while (usados.includes(otro) && k < 60) otro = alguienNuevo([], 0, [x, y, z], () => azar(++k)).nombre;
    this.nombre = otro;
    this.a = new Andador([x, y + ALTO, z]);
    this.visible = { datos: { ...datos, nombre: otro, semilla }, cuerpo: { pos: this.a.pos, rumbo: 0 } as Quien['cuerpo'], animo: 'llega', rapidez: 0 };
    this.figura = new FiguraPoblador(this.visible);
    j.render.objetos.add(this.figura.objeto);
  }
  get pos(): Readonly<Vec3> { return this.a.pos; }
  readonly centro = (): Vec3 => { const [x, y, z] = this.a.pos; return [x, y + 1.05, z]; };
  ir(p: Vec3, asiento?: Asiento): void { this.estado = 'va'; this.sillon = null; this.espera = { p, ...(asiento ? { asiento } : {}) }; }
  mirar(p: Readonly<Vec3>): void { this.a.rumbo = Math.atan2(p[0] + 0.5 - this.pos[0], p[2] + 0.5 - this.pos[2]); }
  reaccionar(r: Reaccion): void { this.figura.reaccionar(r); }
  irse(j: Juego, afuera: Vec3, dt: number): boolean {
    if (!this.yendo) { this.yendo = true; this.ir(afuera); }
    if (this.estado === 'va') return false;
    // Llegó afuera, o quedó sin salida: abre la sombrilla.
    this.visible.animo = 'llega';
    this.a.pos = [this.a.pos[0], this.a.pos[1] + SUBE * dt, this.a.pos[2]];
    return this.a.pos[1] > this.piso[1] + ALTO || j.mundo.solido(Math.floor(this.a.pos[0]), Math.floor(this.a.pos[1] + 2), Math.floor(this.a.pos[2]));
  }
  actualizar(j: Juego, dt: number): void {
    const { a, visible: v } = this, m = j.mundo;
    if (v.animo === 'llega' && !this.yendo) {
      a.pos = [a.pos[0], Math.max(this.piso[1], a.pos[1] - BAJA * dt), a.pos[2]];
      if (a.pos[1] <= this.piso[1]) v.animo = 'quieto';
    } else if (v.animo !== 'llega') {
      if (this.espera) {
        const { p, asiento } = this.espera, aqui = celdaDe(m, a.pos), r = aqui && alcanzar(m, aqui, BUSCA, (q) => q[0] === p[0] && q[1] === p[1] && q[2] === p[2], (x, y, z) => esMueble(j.registro, m.get(x, y - 1, z)));
        this.espera = null;
        v.animo = 'quieto'; v.asiento = undefined;
        if (r?.hallado) { a.ruta = r.ruta(r.hallado).slice(1); this.sillon = asiento ?? null; v.animo = 'camina'; } else this.estado = 'falla';
      }
      a.avanzar(dt, PASO);
      if (this.estado === 'va' && !a.ruta.length) {
        this.estado = 'esta';
        v.animo = this.sillon ? 'sentado' : 'quieto';
        if (this.sillon) { a.rumbo = this.sillon.rumbo; v.asiento = this.sillon.alto; }
      }
    }
    v.cuerpo.pos = a.pos; v.cuerpo.rumbo = a.rumbo; v.rapidez = v.animo === 'camina' ? a.rapidez : 0;
    this.figura.actualizar(v, j.jugador.ojos, j.esNoche, dt);
  }
  liberar(j: Juego): void { j.render.objetos.remove(this.figura.objeto); this.figura.liberar(); }
}

/** Alguien del pueblo que pasa a comprar. Su cuerpo lo maneja el pueblo: acá sólo se le dice a dónde ir. */
export class DelPueblo implements Cuerpo {
  private cita: Cita | null = null;
  constructor(readonly vecino: Poblador, private charla: Interactuable) {}
  get nombre(): string { return this.vecino.datos.nombre; }
  get semilla(): number { return this.vecino.datos.semilla; }
  get id(): string { return idDe(this.vecino.datos); }
  get pos(): Readonly<Vec3> { return this.vecino.cuerpo.pos; }
  readonly centro = (): Vec3 => this.charla.centro();
  /** Si otra cosa lo llamó, la visita se corta. */
  get estado(): Llega { return !this.cita || this.vecino.cita !== this.cita || this.vecino.datos.viaja ? 'falla' : this.cita.estado; }
  ir(p: Vec3, a?: Asiento): void { this.cita = this.vecino.citar({ lugares: [p], estado: 'va', ...(a ? { asiento: { rumbo: a.rumbo, alto: a.alto } } : {}) }); }
  mirar(p: Readonly<Vec3>): void { if (this.vecino.animo === 'quieto') this.vecino.cuerpo.rumbo = Math.atan2(p[0] + 0.5 - this.pos[0], p[2] + 0.5 - this.pos[2]); }
  reaccionar(r: Reaccion): void { this.charla.persona?.reaccionar?.(r); }
  irse(): boolean { this.liberar(); return true; }
  actualizar(): void { /* lo mueve el pueblo */ }
  liberar(): void { if (this.vecino.cita === this.cita) this.vecino.cita = null; this.cita = null; }
}

export type Fase = 'entra' | 'mira' | 'caja' | 'pide' | 'mesa' | 'come' | 'sale';
/** Quien está comprando ahora. */
export interface Cliente { cuerpo: Cuerpo; fase: Fase; reloj: number; pedido: Pedido | null; charla?: Interactuable; silla?: Asiento; lugar?: Vec3; opinar?: () => void }
