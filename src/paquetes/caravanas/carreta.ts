import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import { FiguraAlbor } from '../criaturas/dibujo';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import type { Punto } from './camino';
import { ASIENTO, DibujoCarro, mallaNube, PISO } from './dibujo';

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
/** Dónde van los ciervos y quién maneja, desde el centro del carro. */
const CIERVOS = [-0.42, 0.42] as const, ADELANTE = 2.55, PESCANTE = 0.92, ATRAS = 0.1;

/** Quien viaja va parado entre los sacos y puede mirar, pegar y tirar para donde quiera. */
export class Pasajero implements Montura {
  readonly lejos = 5.5;
  private apreta = 0;
  private solto = false;
  private miraba: number;
  constructor(private c: Carreta) { this.miraba = c.rumbo; }
  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    const { pos, rumbo } = this.c, s = Math.sin(rumbo), k = Math.cos(rumbo);
    j.pos = [pos[0] - s * ATRAS, pos[1] + PISO + 0.02, pos[2] - k * ATRAS]; j.vel = [0, 0, 0]; j.enSuelo = true;
    // La vista dobla con el carro.
    j.yaw -= Math.atan2(Math.sin(rumbo - this.miraba), Math.cos(rumbo - this.miraba)); this.miraba = rumbo;
    this.solto ||= !i.agacha;
    this.apreta = i.agacha && this.solto ? this.apreta + dt : 0;
    // Quieta baja enseguida; en el aire hay que insistir, para no caerse sin querer.
    if (this.c.viva && this.apreta < (this.c.enAire ? 1 : 0.05)) return;
    j.montura = null;
    if (!this.c.enAire) j.pos = [pos[0] + k * 1.5, pos[1], pos[2] - s * 1.5];
    j.liberar(m);
  }
}

/** Una caravana a la vista: el carro, los dos ciervos y quien la guía. */
export class Carreta {
  pos: Vec3;
  rumbo: number;
  enAire = false;
  viva = true;
  private dibujo = new DibujoCarro();
  private ciervos = CIERVOS.map(() => new FiguraAlbor(true));
  private cuerpos: { pos: Vec3; vel: Vec3; rumbo: number }[];
  private nubes = CIERVOS.map(() => mallaNube());
  private v: Quien;
  readonly guia: FiguraPoblador;
  private charla: Interactuable;
  private t = 0;
  constructor(private j: Juego, readonly id: number, nombre: string, cultura: string, semilla: number, en: Punto, rotulo: () => string, usar: () => void) {
    this.pos = [...en.pos]; this.rumbo = en.rumbo;
    this.cuerpos = CIERVOS.map(() => ({ pos: [...en.pos] as Vec3, vel: [0, 0, 0] as Vec3, rumbo: en.rumbo }));
    const c = CULTURAS[cultura] ?? Object.values(CULTURAS)[0]!, ella = semilla % 2 === 0;
    this.v = { datos: { ...alguienNuevo([], 61000 + id, en.pos, () => 0), nombre, semilla }, cuerpo: { pos: [...en.pos], rumbo: en.rumbo } as Quien['cuerpo'], animo: 'sentado', rapidez: 0, libre: true, asiento: ASIENTO };
    this.guia = new FiguraPoblador(this.v, c.aspecto({ id: 'mercader', oficio: 'Guía de caravana', dice: [], ...(ella ? { ella: true } : {}) }, semilla));
    const yo = this;
    j.render.objetos.add(this.dibujo.objeto, this.guia.objeto, ...this.ciervos.map((q) => q.objeto), ...this.nubes);
    this.charla = {
      // Desde arriba del carro hay que mirar a quien maneja: si no, el cartel saldría siempre.
      get radio() { return yo.lleva ? 0.45 : 1.35; }, nombre, get rotulo() { return rotulo(); }, alUsar: usar,
      centro: () => { const [x, y, z] = this.lleva ? this.v.cuerpo.pos : this.pos; return [x, y + (this.lleva ? 1.6 : 1.3), z]; },
    };
    j.interactuables.add(this.charla);
  }
  /** Mientras se pelea no se le habla. */
  callar(si: boolean): void { if (si) this.j.interactuables.delete(this.charla); else this.j.interactuables.add(this.charla); }
  actualizar(p: Punto, sacos: number, dt: number): void {
    const { pos } = this, va = dt ? Math.min(12, Math.hypot(p.pos[0] - pos[0], p.pos[2] - pos[2]) / dt) : 0, falta = Math.atan2(Math.sin(p.rumbo - this.rumbo), Math.cos(p.rumbo - this.rumbo));
    this.t += dt;
    this.enAire = p.anda;
    this.pos = [...p.pos];
    this.rumbo += falta * (1 - Math.exp(-dt * 1.6));
    const s = Math.sin(this.rumbo), k = Math.cos(this.rumbo), o = this.dibujo.objeto, trote = p.anda ? Math.max(2, va) : 0;
    o.position.set(...p.pos); o.rotation.set(-p.cabeceo * 0.6, this.rumbo, 0, 'YXZ');
    this.dibujo.actualizar(va * dt, sacos);
    this.ciervos.forEach((q, i) => {
      const c = this.cuerpos[i]!, x = CIERVOS[i]!;
      c.pos = [p.pos[0] + s * ADELANTE + k * x, p.pos[1] + Math.sin(p.cabeceo) * ADELANTE * 0.6 + (p.anda ? Math.abs(Math.sin(this.t * 6 + i)) * 0.06 : 0), p.pos[2] + k * ADELANTE - s * x];
      c.vel = [s * trote, 0, k * trote]; c.rumbo = this.rumbo;
      q.actualizar({ cuerpo: c as never, animo: p.anda ? 'anda' : Math.sin(this.t * 0.25 + i * 2) > 0 ? 'pasta' : 'mira' }, dt);
      const n = this.nubes[i]!;
      n.visible = p.anda; n.position.set(c.pos[0], c.pos[1] - 0.06, c.pos[2]); n.scale.setScalar(1.6 + Math.sin(this.t * 9 + i) * 0.25); n.scale.z *= 1.7; n.rotation.y = this.rumbo;
    });
    this.v.cuerpo.pos = [p.pos[0] + s * PESCANTE, p.pos[1], p.pos[2] + k * PESCANTE]; this.v.cuerpo.rumbo = this.rumbo;
    this.guia.actualizar(this.v, p.anda ? [1e4, 0, 1e4] : this.j.jugador.ojos, false, dt);
  }
  subir(): void { this.j.jugador.montura = new Pasajero(this); this.j.jugador.yaw = Math.atan2(Math.sin(this.rumbo), -Math.cos(this.rumbo)); }
  get lleva(): boolean { const m = this.j.jugador.montura; return m instanceof Pasajero && m['c'] === this; }
  liberar(): void {
    this.viva = false;
    this.j.interactuables.delete(this.charla);
    this.j.render.objetos.remove(this.dibujo.objeto, this.guia.objeto, ...this.ciervos.map((q) => q.objeto), ...this.nubes);
    for (const n of this.nubes) (n.material as THREE.Material).dispose();
    for (const q of this.ciervos) q.liberar();
    this.guia.liberar();
  }
}
