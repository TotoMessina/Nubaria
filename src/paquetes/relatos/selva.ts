import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import type { Habitante } from '../ciudades/vida';
import { rastro, Tejedora } from './dibujo';
import { acorde, camino, Escena, type Historia, medio, type Mesa, type Opciones, paradas, plano, puestoDe } from './historia';
import { Acecho, HABLA, LISTA, VE } from './reglas';
import { BOTICA, TEJEDORA } from './textos';

const SE_VE = 60, TOCA = 2.4;
/** Celdas de camino entre una tela y la otra, como mucho, y metros que quedan libres antes de la tejedora: no alcanza con llegar de corrido. */
export const ENTRE_TELAS = 15, LIBRES = 18;
/** Metros de la plaza donde teje, para que haya rastro que seguir. */
export const LEJOS = 64;
/** Segundos sin encontrar la tela que sigue hasta que la brújula ayuda. */
const AYUDA = 50;

/** Dónde van las telas, y dónde la tejedora. */
export function telas(ruta: readonly Vec3[]): { rastros: Vec3[]; ella: Vec3 } {
  const ella = ruta[ruta.length - 1]!, corta = ruta.findIndex((p) => plano(p, ella) < LIBRES), hasta = ruta.slice(0, Math.max(2, corta));
  // La primera ya queda en la orilla del pueblo, no en la plaza.
  return { rastros: paradas(hasta, Math.max(7, Math.min(ENTRE_TELAS, Math.floor(hasta.length / 4)))).slice(1), ella };
}

/** Seguir un rastro que se señala solo, y acercarse a alguien que se asusta si te ve moverte. */
export class Selva implements Historia {
  private ruta: { rastros: Vec3[]; ella: Vec3 } | null | undefined;
  private escena: Escena | null = null;
  private puestas = 0;
  private ella: Tejedora | null = null;
  private acecho = new Acecho();
  private perdida = 0;
  private brilla = 0;
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); this.m.g().rastro = 0; }
  private lugares(j: Juego) { if (this.ruta === undefined) { const l = camino(j, this.m.ciudad(j, 'selva'), 'selva', LEJOS); this.ruta = l && telas(l); } return this.ruta; }
  meta(j: Juego) {
    const g = this.m.g(), p = g.pasos.selva, c = this.m.ciudad(j, 'selva');
    if (p === 1) { const pos = puestoDe(c, g.gente.selva[0]); return pos ? { nombre: 'La botica', detalle: 'Ahí saben seguir a la tejedora', pos } : null; }
    const l = p === 2 || p === 3 ? this.lugares(j) : null;
    if (!l) return null;
    if (p === 3) return { nombre: 'La tejedora', detalle: 'Avanzá mientras teje. Si se da vuelta, ni te muevas', pos: l.ella };
    // Se marca la última encontrada: la que sigue la dicen las huellas. Si pasa mucho, la brújula ayuda.
    const n = Math.min(g.rastro, l.rastros.length - 1), ayuda = !n || this.perdida > AYUDA;
    return { nombre: ayuda ? `Tela ${n + 1}` : `Desde la tela ${n}`, detalle: ayuda ? 'Hay una tela entre dos ramas' : 'Seguí para donde apuntan las huellas', pos: l.rastros[ayuda ? n : n - 1]! };
  }
  van(): string { const g = this.m.g(), p = g.pasos.selva; return p === 1 ? (g.gente.selva.length ? 'en la botica' : 'en la escalera de los grandes') : p === 2 ? `${g.rastro} de ${this.ruta?.rastros.length ?? '?'} telas` : p === 3 ? 'ella teje, vos avanzás' : 'en la escalera de los grandes'; }
  private contar(j: Juego, nombre: string, oficio: string): void {
    this.m.decir(j, 'selva', nombre, oficio, BOTICA, [{ texto: 'Despacio, y quedándome', accion: () => { if (this.m.g().pasos.selva === 1) this.m.avanza(j, 'selva', 2); } }]);
  }
  persona(j: Juego, h: Habitante): Opciones { const g = this.m.g(); return g.pasos.selva === 1 && g.gente.selva[0] === h.rol.id ? [{ texto: '¿Cómo se sigue a la tejedora?', accion: () => this.contar(j, h.nombre, h.rol.oficio) }] : []; }
  senor(j: Juego, nombre: string): Opciones { const g = this.m.g(); return g.pasos.selva === 1 && !g.gente.selva.length ? [{ texto: '¿Cómo se sigue a la tejedora?', accion: () => this.contar(j, nombre, 'el rastro') }] : []; }

  private hablar(j: Juego): void {
    this.m.tarjeta(null);
    this.m.avanza(j, 'selva', LISTA);
    this.m.decir(j, 'selva', 'La tejedora', 'ocho patas y poco sueño', TEJEDORA, [{ texto: 'Gracias. Yo aviso en el pueblo' }]);
  }
  private buscar(j: Juego, dt: number, l: { rastros: Vec3[]; ella: Vec3 }): void {
    const g = this.m.g(), p = j.jugador.pos, q = l.rastros[g.rastro];
    if (!q) return this.m.avanza(j, 'selva', 3);
    this.perdida += dt;
    // Un reflejo de vez en cuando, para verla entre las hojas.
    if ((this.brilla -= dt) <= 0 && plano(medio(q), p) < 34) { this.brilla = 1.6; j.render.particulas.estallar([q[0], q[1] + 1, q[2]], { arriba: '#ffffff', lado: '#dfe9ff' }, 4); }
    if (plano(medio(q), p) >= TOCA || Math.abs(q[1] - p[1]) > 3) return;
    g.rastro++; this.perdida = 0;
    sonar({ tono: 520 + g.rastro * 70, dura: 0.5, onda: 'sine', volumen: 0.09 });
    if (g.rastro < l.rastros.length) { this.m.anota(j, 'selva'); return j.avisar(g.rastro === 1 ? 'Una tela chiquita, muy prolija. Las huellas de al lado apuntan a la que sigue.' : 'Otra más. Seguí las huellas.', 3500); }
    this.m.avanza(j, 'selva', 3);
    j.avisar('Está ahí adelante, tejiendo de espaldas. Avanzá mientras teje; cuando se dé vuelta, quieto todo.', 7000);
  }
  private acercarse(j: Juego, dt: number, l: { rastros: Vec3[]; ella: Vec3 }): void {
    const u = j.jugador, d = plano(medio(l.ella), u.pos), rapidez = Math.hypot(u.vel[0], u.vel[2], u.enSuelo ? 0 : u.vel[1]);
    if (d < HABLA && Math.abs(l.ella[1] - u.pos[1]) < 3) return this.hablar(j);
    const que = this.acecho.pasar(dt, d, rapidez), e = this.acecho.estado;
    if (d > VE + 4) return this.m.tarjeta(null);
    if (que === 'frena') sonar({ tono: 300, hasta: 260, dura: 0.25, onda: 'triangle', volumen: 0.09 });
    if (que === 'visto') {
      const a = l.rastros.at(-1)!;
      j.render.particulas.estallar([u.pos[0] - 0.5, u.pos[1] + 0.8, u.pos[2] - 0.5], { arriba: '#ffffff', lado: '#dfe9ff' }, 30);
      acorde(330, 262); u.pos = medio(a); u.vel = [0, 0, 0]; this.acecho = new Acecho();
      return j.avisar('Se asustó: te envolvió en hilo, con mucho cuidado, y te dejó donde la última tela.', 5000);
    }
    this.m.tarjeta({ titulo: e === 'teje' ? 'Teje: avanzá' : e === 'frena' ? 'Se frenó…' : '¡Quieto todo!', grande: `${Math.max(0, Math.round(d - HABLA))} m`, parte: 1 - Math.min(1, d / VE), apura: e !== 'teje' });
  }

  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.escena?.limpiar(); this.escena = null; this.puestas = 0; this.ella = null; }
  actualizar(j: Juego, dt: number): void {
    const g = this.m.g(), p = g.pasos.selva, l = p >= 2 && p <= LISTA ? this.lugares(j) : undefined;
    // Sin camino para salir del pueblo, es ella la que baja.
    if (l === null && (p === 2 || p === 3)) return this.hablar(j);
    if (!l || Math.min(...[l.ella, ...l.rastros].map((q) => plano(medio(q), j.jugador.pos))) > SE_VE) return this.limpiar();
    const e = (this.escena ??= new Escena(j)), ven = Math.min(l.rastros.length, g.rastro + 1);
    for (; this.puestas < ven; this.puestas++) e.poner(rastro(l.rastros[this.puestas]!, l.rastros[this.puestas + 1] ?? l.ella));
    if (p >= 3) { if (!this.ella) { this.ella = new Tejedora(l.ella, l.rastros.at(-1)!); e.poner(this.ella.objeto); } this.ella.actualizar(dt, p === 3 ? this.acecho.estado : 'mira'); }
    if (p === 2) this.buscar(j, dt, l); else if (p === 3) this.acercarse(j, dt, l);
  }
  olvidar(): void { this.ruta = undefined; this.escena = null; this.puestas = 0; this.ella = null; this.acecho = new Acecho(); this.perdida = 0; }
}
