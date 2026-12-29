import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { FarolPapel, fuente, MesaTe, tetera } from './dibujo';
import { acorde, camino, Escena, type Historia, hueco, medio, type Mesa, type Opciones, paradas, plano } from './historia';
import { ALCANZA_TE, comodos, Farol, INVITADOS, LISTA, LUGARES_MESA, mesaDe, pistasDe, Tetera } from './reglas';
import { FAROL_ARRIBA, TAZA } from './textos';

const SE_VE = 70;
/** Celdas del camino que recorre el farol, y cada cuántas hay un farolito desde el que se puede volver a empezar. */
const VUELO = 36, ENTRE = 9;
/** Pasos hasta la fuente, como mucho: una senda que da muchas vueltas no es para una tetera. */
export const HASTA = 66;

/** La altura del suelo debajo de un punto. Las copas no cuentan si se está más abajo. */
export function suelo(m: Mundo, x: number, y: number, z: number): number { const a = Math.floor(x), b = Math.floor(z); let h = Math.min(63, Math.floor(y + 0.4)); while (h > 0 && !m.solido(a, h - 1, b)) h--; return h; }

/** Sentar a los invitados, traer el té sin volcarlo y soltar un farol. */
export class Cerezo implements Historia {
  private sitio: Vec3 | null | undefined;
  private ruta: Vec3[] | null | undefined;
  private escena: Escena | null = null;
  private paso = 0;
  /** Qué taza hay en cada lugar, y cuál se levantó. */
  private tazas: number[] = [];
  private levanta: number | null = null;
  private mesa: MesaTe | null = null;
  private te: { t: Tetera; objeto: ReturnType<typeof tetera> } | null = null;
  private gotea = 0;
  private farol: { f: Farol; dibujo: FarolPapel } | null = null;
  private parada = 0;
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); }
  private lugarMesa(j: Juego): Vec3 | null { if (this.sitio === undefined) { const c = this.m.centro(j, 'cerezo'); this.sitio = c && (hueco(j.mundo, c, 2, 5, 26) ?? hueco(j.mundo, c, 1, 4, 26)); } return this.sitio; }
  private lugares(j: Juego): Vec3[] | null { if (this.ruta === undefined) this.ruta = camino(j, this.m.centro(j, 'cerezo'), 'cerezo', 40)?.slice(0, HASTA) ?? null; return this.ruta; }
  /** Por dónde va el farol: sale de cerca de la casa de té. */
  private vuelo(l: Vec3[]): Vec3[] { const q = l.slice(Math.min(5, l.length - 2), VUELO + 6); return [q[0]!, ...paradas(q, ENTRE)]; }
  meta(j: Juego) {
    const p = this.m.g().pasos.cerezo, s = p >= 1 && p <= 3 ? this.lugarMesa(j) : null, l = p === 2 || p === 3 ? this.lugares(j) : null;
    if (p === 1) return s ? { nombre: 'La mesa del té', detalle: 'Leé la tarjeta y acomodá las tazas', pos: s } : null;
    if (p === 2 && s && l) return this.te ? { nombre: 'La mesa, con el té', detalle: 'Sin apuro: se vuelca al frenar, doblar o saltar', pos: s } : { nombre: 'La fuente', detalle: 'Llená la tetera', pos: l[l.length - 1]! };
    return p === 3 && l ? { nombre: 'El último farolito', detalle: 'Llevá el farol a soplidos, sin que toque el piso', pos: this.vuelo(l).at(-1)! } : null;
  }
  van(): string { const p = this.m.g().pasos.cerezo; return p === 1 ? 'la tarjeta de la mesa dice cómo' : p === 2 ? (this.te ? `queda ${Math.round(this.te.t.lleno * 100)} % del té` : 'el agua es de la fuente') : p === 3 ? 'cada farolito que pasa, queda' : 'en la casa de té'; }
  persona(): Opciones { return []; }
  senor(): Opciones { return []; }

  /* ---- La ronda ---- */
  private sentar(j: Juego, s: Vec3): void {
    const e = (this.escena = new Escena(j)), x = mesaDe(j.semilla);
    // Empiezan todas corridas un lugar: ninguna está bien.
    if (!this.tazas.length) this.tazas = x.quien.map((_, i) => x.quien[(i + 1) % 4]!);
    this.levanta = null;
    this.mesa = new MesaTe(s); this.mesa.acomodar(this.tazas, null); e.poner(this.mesa.objeto);
    LUGARES_MESA.forEach((lado, i) => {
      const [a, b] = [[0, -1], [1, 0], [0, 1], [-1, 0]][i] as [number, number], yo = this;
      e.charla({ radio: 0.24, get nombre() { return `La taza de ${INVITADOS[yo.tazas[i]!]}, al ${lado}`.replace('de el ', 'del '); }, get rotulo() { return yo.levanta === null ? 'Levantar la taza' : yo.levanta === i ? 'Dejarla donde estaba' : 'Cambiarlas de lugar'; }, centro: () => [s[0] + 0.5 + a * 0.62, s[1] + 0.72, s[2] + 0.5 + b * 0.62], alUsar: () => this.mover(i) });
    });
    e.charla({ radio: 0.26, nombre: 'La tarjeta', rotulo: 'Leer la tarjeta', centro: () => medio(s, 0.75), alUsar: (q) => this.leer(q) });
  }
  private mover(i: number): void {
    if (this.levanta === null) this.levanta = i;
    else { const k = this.levanta; [this.tazas[k], this.tazas[i]] = [this.tazas[i]!, this.tazas[k]!]; this.levanta = null; }
    sonar({ tono: this.levanta === null ? 1500 : 1900, dura: 0.12, onda: 'triangle', volumen: 0.06 });
    this.mesa!.acomodar(this.tazas, this.levanta);
  }
  private leer(j: Juego): void {
    const x = mesaDe(j.semilla), estan = LUGARES_MESA.map((l, i) => `al ${l}, ${INVITADOS[this.tazas[i]!]}`).join('; ');
    this.m.decir(j, 'cerezo', 'La tarjeta', 'letra chiquita y prolija', [...pistasDe(x), `Ahora están: ${estan}.`], [{ texto: 'Acomodar un poco más' }, { texto: 'Así está bien', accion: () => {
      if (!comodos(x, this.tazas)) { sonar({ tono: 240, hasta: 180, dura: 0.3, onda: 'triangle', volumen: 0.07 }); return j.avisar('Una taza tiembla sola. Alguien está sentado donde no va.', 3500); }
      this.limpiar(); this.m.avanza(j, 'cerezo', 2); j.avisar('Las cuatro quedan quietas. Falta el té: el agua es de la fuente, y se trae a pie y sin apuro.', 6000);
    } }]);
  }

  /* ---- El té ---- */
  private servir(j: Juego, dt: number, s: Vec3, l: Vec3[]): void {
    const f = l[l.length - 1]!, u = j.jugador;
    if (!this.escena) {
      const e = (this.escena = new Escena(j)), x = mesaDe(j.semilla);
      this.mesa = new MesaTe(s); this.mesa.acomodar(x.quien, null); e.poner(this.mesa.objeto); e.poner(fuente(f));
      e.charla({ radio: 0.8, nombre: 'La fuente', rotulo: 'Llenar la tetera', centro: () => medio(f, 0.8), alUsar: (q) => this.llenar(q) });
    }
    const x = this.te;
    if (!x) return;
    if (u.montura) { this.soltar(); return j.avisar('Con las riendas en la mano no hay té que aguante. La tetera volvió a la fuente.', 4000); }
    const vuelca = x.t.pasar(dt, u.vel);
    // Adelante y a la derecha, inclinada para donde se va el té.
    const o = x.objeto, sy = Math.sin(u.yaw), cy = Math.cos(u.yaw), ojos = u.ojos;
    o.position.set(ojos[0] + sy * 1.05 + cy * 0.16, ojos[1] - 0.6, ojos[2] - cy * 1.05 + sy * 0.16); o.rotation.set(x.t.z * 0.35, 0, -x.t.x * 0.35);
    if (vuelca && (this.gotea -= dt) <= 0) { this.gotea = 0.16; j.render.particulas.estallar([o.position.x - 0.5, o.position.y - 0.4, o.position.z - 0.5], { arriba: '#d7e08a', lado: '#a9b84f' }, 4); sonar({ tono: 700, hasta: 1100, dura: 0.07, onda: 'sine', volumen: 0.05 }); }
    this.m.tarjeta({ titulo: vuelca ? '¡Se vuelca!' : x.t.ola > 0.6 ? 'Dejalo asentar' : 'Té para cinco', grande: `${Math.round(x.t.lleno * 100)} %`, parte: Math.max(0, (x.t.lleno - ALCANZA_TE) / (1 - ALCANZA_TE)), apura: vuelca });
    if (x.t.lleno <= ALCANZA_TE) { this.soltar(); return j.avisar('Con esto no llega para todos. La tetera volvió a la fuente: probá más parejo, sin correr, y esperá un momento después de cada salto.', 5500); }
    if (plano(medio(s), u.pos) > 2.6) return;
    const queda = Math.round(x.t.lleno * 100);
    this.te = null; this.limpiar(); this.m.avanza(j, 'cerezo', 3);
    this.m.decir(j, 'cerezo', 'La taza que sobra', `llegaste con ${queda} % del té`, TAZA, [{ texto: 'Encender el farol' }]);
  }
  private llenar(j: Juego): void {
    if (this.te || this.m.g().pasos.cerezo !== 2) return;
    if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 2000);
    this.te = { t: new Tetera(), objeto: tetera() }; this.te.objeto.scale.setScalar(0.72); this.escena!.poner(this.te.objeto);
    sonar({ tono: 500, hasta: 1200, dura: 0.7, onda: 'sine', volumen: 0.07 });
    j.avisar('Llena hasta el borde. Se mueve cuando arrancás, frenás, doblás o saltás. Si la dejás asentar, no se cae una gota.', 6000);
  }
  private soltar(): void { if (this.te) this.escena?.sacar(this.te.objeto); this.te = null; this.m.tarjeta(null); }

  /* ---- El farol ---- */
  private soplar(j: Juego, dt: number, l: Vec3[]): void {
    const v = this.vuelo(l), sale = (): Vec3 => medio(v[this.parada]!, 1.9), u = j.jugador;
    if (!this.escena) {
      const e = (this.escena = new Escena(j)), dibujo = new FarolPapel(v);
      e.poner(dibujo.objeto); e.poner(dibujo.guia);
      this.farol = { f: new Farol(sale()), dibujo };
      const yo = this;
      e.blanco({ nombre: 'El farol sin nombre', get radio() { return yo.farol ? 0.65 : 0; }, centro: () => this.farol?.f.pos ?? [0, -99, 0], alGolpear: (_, d) => { this.farol?.f.soplar(d); this.quieto = false; sonar({ tono: 420, hasta: 760, dura: 0.22, onda: 'sine', volumen: 0.07 }); } });
    }
    const x = this.farol!, f = x.f;
    // Espera en el aire al primer soplido.
    if (!this.quieto) {
      const cayo = f.pasar(dt, suelo(j.mundo, ...f.pos)), lejos = plano(f.pos, u.pos) > 22;
      if (cayo || lejos) { x.f = new Farol(sale()); this.quieto = true; sonar({ tono: 330, hasta: 200, dura: 0.4, onda: 'triangle', volumen: 0.07 }); j.avisar(`El farol ${cayo ? 'rozó el piso' : 'se quedó sin quien lo sople'}, y volvió ${this.parada ? 'al último farolito' : 'al principio'}.`, 3000); }
      else for (let i = v.length - 1; i > this.parada; i--) if (plano(medio(v[i]!), f.pos) < 2.6) { this.parada = i; acorde(587, 740, 880); break; }
    }
    x.dibujo.actualizar(dt, x.f.pos, this.parada);
    this.m.tarjeta({ titulo: this.quieto ? 'Clic izquierdo: soplar' : 'Que no toque el piso', grande: `Farolito ${this.parada}/${v.length - 1}`, parte: this.parada / (v.length - 1), apura: !this.quieto && x.f.vel[1] < 0 && x.f.pos[1] - suelo(j.mundo, ...x.f.pos) < 1.1 });
    if (this.parada < v.length - 1) return;
    this.limpiar(); this.terminar(j);
  }
  private quieto = true;
  private terminar(j: Juego): void { acorde(392, 494, 587, 784, 988); this.m.avanza(j, 'cerezo', LISTA); this.m.decir(j, 'cerezo', 'El farol sin nombre', 'ya va solo', FAROL_ARRIBA, [{ texto: 'Volver a la casa de té' }]); }

  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.escena?.limpiar(); this.escena = null; this.mesa = null; this.te = null; this.farol = null; this.quieto = true; }
  actualizar(j: Juego, dt: number): void {
    const p = this.m.g().pasos.cerezo, u = j.jugador.pos;
    if (this.escena && p !== this.paso) this.limpiar();
    this.paso = p;
    if (p < 1 || p > 3) return;
    const s = this.lugarMesa(j), l = this.lugares(j);
    // Sin lugar para la mesa o el camino, la maestra lo resuelve sola.
    if (!s || !l) return this.terminar(j);
    if (p === 1) { if (plano(medio(s), u) > SE_VE) return this.limpiar(); if (!this.escena) this.sentar(j, s); return; }
    if (p === 2) { if (!this.te && plano(medio(s), u) > SE_VE && plano(medio(l[l.length - 1]!), u) > SE_VE) return this.limpiar(); return this.servir(j, dt, s, l); }
    if (plano(medio(this.vuelo(l)[this.parada]!), u) > SE_VE) return this.limpiar();
    this.soplar(j, dt, l);
  }
  olvidar(): void { this.sitio = undefined; this.ruta = undefined; this.escena = null; this.tazas = []; this.levanta = null; this.mesa = null; this.te = null; this.farol = null; this.parada = 0; this.quieto = true; this.paso = 0; this.gotea = 0; }
}
