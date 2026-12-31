import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Golpeable, Vec3 } from '../../motor/tipos';
import { Senal } from '../bandos/dibujo';
import type { Cultura } from '../ciudades/tipos';
import type { Reino } from '../cosido/dominios';
import { Guardia } from '../guardias/guardia';
import { libre } from '../guardias/reglas';
import { caminoA, celdaDe } from '../pueblo/caminos';
import { baranda, type Campo } from './campo';
import { arma, type Pendon, Volador } from './dibujo';
import { type Modo, modoDe } from './modos';
import { type Bando, descanso, GENTE, type Orden, ORDENES, PESA, RADIO, siguienteOrden, type Tipo, vidaDe } from './reglas';
import { ALIENTO, HACE, type Oficio, oficioDe, type Saber, tropaDe } from './tropas';

/** Cómo se ve cada lado. */
export interface Lado { id: Reino; nombre: string; color: Color; cultura: string; suya?: Pick<Cultura, 'roles' | 'aspecto'> | undefined }
/** Segundos antes del golpe en los que levanta el arma, los que tarda en irse a sentar, y lo que corre quien quedó atrás de quien juega. */
const ANTES = 0.4, CAE = 1.1, ALCANZA = 5.4;
const LEJOS = 55;
export const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];

/** Alguien de un lado. Cuando no puede más se sienta un rato en su campamento, y vuelve. */
export class Peleador {
  estado: 'pelea' | 'cae' | 'sienta' = 'pelea';
  vida: number;
  va: number;
  readonly oficio: Oficio;
  private readonly hace: Saber;
  private readonly cuerpo: Guardia;
  private readonly senal: Senal;
  private readonly blanco: Golpeable | null = null;
  private t = 0;
  private golpe = Math.random() * 0.5;
  private quieto = 0;
  private piensa: number;
  private elige = 3 + Math.random() * 3;
  private atras = false;
  constructor(private p: Pelea, readonly de: Bando, readonly n: number, pos: Vec3) {
    const { j } = p, l = p.lados[de];
    this.va = n % 3;
    this.piensa = n * 0.09;
    this.oficio = oficioDe(l.id, n);
    this.hace = HACE[this.oficio];
    this.cuerpo = new Guardia(j, { cultura: l.cultura }, 401 + n * 37 + de * 13, medio(pos), undefined, l.suya);
    this.cuerpo.soltarFarol();
    this.cuerpo.empunar(arma(this.oficio, l.color));
    this.senal = new Senal('flecha', l.color);
    j.render.objetos.add(this.senal.objeto);
    this.vida = this.entera;
    if (de === p.mio) return;
    const frena = (s: number) => { this.quieto = Math.max(this.quieto, s); };
    this.blanco = { radio: 0.65, hostil: true, nombre: this.oficio === 'comun' ? `Gente de ${l.nombre}` : tropaDe(l.id)!.nombre, centro: () => [this.pos[0], this.pos[1] + 1, this.pos[2]], alGolpear: (_, __, g) => this.recibir(g.dano, g.congela), atrapar: frena, dormir: frena };
    j.golpeables.add(this.blanco);
  }
  private get entera(): number { return vidaDe(this.de !== this.p.mio, this.p.ganadas, this.p.guerra) * this.hace.vida; }
  get pos(): Vec3 { return this.cuerpo.pos; }
  get pelea(): boolean { return this.estado === 'pelea'; }
  /** Ya descansó: espera el momento de volver. */
  listo = false;
  aliviar(n: number): void { this.vida = Math.min(this.entera, this.vida + n); }
  /** Oyó una orden: la piensa ya. */
  oir(): void { this.piensa = Math.min(this.piensa, 0.05 + (this.n % 4) * 0.08); if (this.pelea) this.cuerpo.reaccionar('asiente'); }
  recibir(dano: number, congela = 0): void {
    if (!this.pelea) return;
    const { j } = this.p;
    this.vida -= dano; this.golpe = Math.min(this.golpe, 0.4); this.quieto = Math.max(this.quieto, 0.4, congela);
    j.render.particulas.estallar([this.pos[0] - 0.5, this.pos[1] + 0.8, this.pos[2] - 0.5], { arriba: '#efe4cc', lado: this.p.lados[this.de].color }, 5);
    if (this.vida > 0) return;
    this.estado = 'cae'; this.t = 0; this.cuerpo.a.ruta = [];
    if (this.blanco) j.golpeables.delete(this.blanco);
    this.cuerpo.reaccionar('niega');
    this.p.modo.cayo?.(this.de);
    sonar({ tono: 440, hasta: 260, dura: 0.18, onda: 'triangle', volumen: 0.05 });
  }
  actualizar(dt: number): void {
    const { p, cuerpo: c, hace } = this, { j } = p;
    this.t += dt; this.quieto -= dt;
    let trabaja = false;
    if (this.estado === 'cae') { if (this.t > CAE) this.sentarse(); }
    else if (this.estado === 'sienta') { this.listo = this.t > descanso(...p.modo.marcas(this.de)) - p.brio(this.de); if (this.listo && (p.modo.vuelve?.(this.de) ?? true)) { this.listo = false; this.estado = 'pelea'; this.vida = this.entera; c.sentar(null); if (this.blanco) j.golpeables.add(this.blanco); } }
    else if (this.quieto <= 0) {
      const rival = this.rival(), cosa = rival && rival.d < hace.alcance ? null : p.modo.cosa?.(this) ?? null;
      if (cosa || (rival && rival.d < hace.alcance)) {
        c.a.ruta = []; c.mirar(cosa ? cosa.pos : rival!.pos);
        this.golpe += dt; trabaja = this.golpe > hace.cada - ANTES;
        if (this.golpe >= hace.cada) { this.golpe = 0; if (cosa) cosa.golpear(hace.dano); else this.pegar(rival!); }
      } else {
        this.golpe = Math.max(0, this.golpe - dt);
        if ((this.elige -= dt) <= 0) { this.elige = 3 + Math.random() * 2; this.va = p.modo.elegir?.(this) ?? this.va; }
        if ((this.piensa -= dt) <= 0) this.pensar(rival?.pos ?? null);
      }
    }
    c.animar(trabaja ? 'trabaja' : this.estado === 'sienta' ? 'sentado' : 'quieto');
    c.actualizar(dt, this.pelea && this.quieto <= 0 ? (this.atras ? ALCANZA : hace.corre) : 0, false);
    this.senal.objeto.visible = this.pelea;
    this.senal.actualizar(this.pos, dt);
  }
  private pegar(r: { pos: Vec3; quien: Peleador | null }): void {
    const { p, hace } = this;
    if (this.oficio !== 'tira') { if (r.quien) r.quien.recibir(hace.dano, hace.frena); else p.pegar(this.pos); return; }
    const a: Vec3 = [...this.pos], b: Vec3 = [...r.pos];
    // Quien juega se puede correr: cae donde apuntaron, no donde está.
    p.tirar(new Volador(p.j, a, b, p.lados[this.de].color, () => { if (r.quien) { if (r.quien.pelea && plano(r.quien.pos, b) < 2) r.quien.recibir(hace.dano); } else if (plano(p.j.jugador.pos, b) < 1.2 && Math.abs(p.j.jugador.pos[1] - b[1]) < 1.6) p.pegar(a); }));
  }
  /** El más cercano del otro lado, contando a quien juega. */
  private rival(): { pos: Vec3; d: number; quien: Peleador | null } | null {
    const { p } = this, u = p.j.jugador, ve = Math.max(p.modo.ve, this.hace.alcance);
    let mejor: ReturnType<Peleador['rival']> = null;
    const mira = (pos: Vec3, quien: Peleador | null) => { const d = plano(pos, this.pos); if (d < (mejor?.d ?? ve) && Math.abs(pos[1] - this.pos[1]) < 2 + d * 0.15 && (d < 2 || this.oficio !== 'tira' || libre(p.j.mundo, this.pos, pos))) mejor = { pos, d, quien }; };
    for (const q of p.gente) if (q.de !== this.de && q.pelea) mira(q.pos, q);
    // A quien juega lo encaran de a tres, como mucho.
    if (this.de !== p.mio && this.n % 2 === 0) mira(u.pos, null);
    return mejor;
  }
  private pensar(rival: Vec3 | null): void {
    const { p, cuerpo: { a } } = this, m = p.j.mundo, de = celdaDe(m, a.pos), pide = this.de === p.mio && p.orden !== 'avanzar' ? (p.orden === 'conmigo' ? p.j.jugador.pos : p.ancla) : null;
    this.piensa = 0.6 + (this.n % 4) * 0.08;
    this.atras = false;
    if (!de) return;
    const correa = pide ? { de: pide, radio: 7 } : p.modo.correa(this), tras = rival && plano(rival, correa.de) < correa.radio ? celdaDe(m, rival) : null;
    let meta: Vec3 | null = tras;
    if (!meta && pide) {
      const d = plano(a.pos, pide);
      // Se quedan alrededor, sin encimarse.
      if (d < 1.6 + (this.n % 4) * 0.7) { a.ruta = []; return; }
      this.atras = d > 7;
      meta = celdaDe(m, pide);
    }
    meta ??= pide ? null : p.modo.destino(this);
    if (!meta || plano(de, meta) < 0.6) { a.ruta = []; return; }
    const r = caminoA(m, de, meta, 900, p.estorba);
    if (r) a.ruta = r.slice(1);
  }
  private sentarse(): void {
    const { p, cuerpo: c } = this, l = p.campo.tiendas[this.de], q = medio(l[(this.n * 7 + 2) % l.length]!), nube = () => p.j.render.particulas.estallar([c.pos[0] - 0.5, c.pos[1] + 0.6, c.pos[2] - 0.5], { arriba: '#c9463d', lado: '#ffe3a6' }, 14);
    nube(); c.a.pos = q; nube();
    c.mirar(medio(p.campo.sitio.centro));
    this.estado = 'sienta'; this.t = 0; this.piensa = 0;
    c.sentar(0);
  }
  liberar(): void { if (this.blanco) this.p.j.golpeables.delete(this.blanco); this.senal.liberar(); this.cuerpo.liberar(); }
}

/** Lo que hace falta para empezar. `fuerza`: de 0 a 1, la parte de la gente de los dos que es de quien ataca. */
export interface Arranque { tipo: Tipo | 'frontera'; mio: Bando; ganadas: number; fuerza?: number; avisar(t: string): void }
/** Una batalla en marcha: dos lados con su gente, y un modo que dice a qué se juega y cuándo termina. */
export class Pelea {
  readonly gente: Peleador[] = [];
  readonly modo: Modo;
  readonly mio: Bando;
  readonly ganadas: number;
  readonly guerra: boolean;
  final: Bando | 'empate' | 'lejos' | null = null;
  orden: Orden = 'avanzar';
  /** Donde se pidió aguantar. */
  ancla: Vec3 = [0, 0, 0];
  t = 0;
  private readonly fuerza: number;
  private vuelan: Volador[] = [];
  private lejos = 0;
  private late = 0;
  private dichos = new Map<string, number>();
  constructor(readonly j: Juego, readonly campo: Campo, readonly lados: readonly [Lado, Lado], private a: Arranque) {
    this.mio = a.mio; this.ganadas = a.ganadas; this.guerra = a.tipo !== 'frontera'; this.fuerza = Math.max(0.2, Math.min(0.8, a.fuerza ?? 0.5));
    this.modo = modoDe(this, a.tipo, this.fuerza);
    for (const de of [0, 1] as const) for (let i = 0; i < GENTE + Number(de !== this.mio); i++) { const l = campo.tiendas[de]; this.gente.push(new Peleador(this, de, i, l[(i * 7) % l.length]!)); }
  }
  readonly estorba = (x: number, y: number, z: number): boolean => baranda(this.j.mundo)(x, y, z) || (this.modo.tapa?.(x, z) ?? false);
  /** Segundos que descansa de menos quien trajo más gente a la guerra. */
  brio(de: Bando): number { return (de ? 0.5 - this.fuerza : this.fuerza - 0.5) * 5; }
  dice(t: string): void { if ((this.dichos.get(t) ?? -99) > this.t - 14) return; this.dichos.set(t, this.t); this.a.avisar(t); }
  tirar(v: Volador): void { this.vuelan.push(v); }
  /** Pasa a la orden que sigue. */
  ordenar(): void {
    this.orden = siguienteOrden(this.orden);
    if (this.orden === 'aguantar') this.ancla = [...this.j.jugador.pos];
    for (const q of this.gente) if (q.de === this.mio) q.oir();
    this.a.avisar(ORDENES.find((o) => o.id === this.orden)!.dice);
    sonar({ tono: 330, hasta: 440, dura: 0.22, onda: 'sawtooth', volumen: 0.05 });
  }
  /** Quiénes están alrededor de un lugar. */
  cuantos(c: Readonly<Vec3>, radio = RADIO): [number, number] {
    const en = (p: Vec3) => plano(p, c) < radio && Math.abs(p[1] - c[1]) < 3, n: [number, number] = [0, 0], u = this.j.jugador;
    for (const q of this.gente) if (q.pelea && en(q.pos)) n[q.de]++;
    if (en(u.pos) && !u.montura) n[this.mio] += PESA;
    return n;
  }
  /** Un almohadonazo a quien juega. Con poca vida, sólo empuja: acá nadie termina en el piso. */
  pegar(desde: Readonly<Vec3>): void {
    const { j } = this, u = j.jugador, d = plano(u.pos, desde) || 1, empuje: Vec3 = [((u.pos[0] - desde[0]) / d) * 4, 2, ((u.pos[2] - desde[2]) / d) * 4];
    if (j.salud.vida >= 3) { j.herir(1, 'Te dieron con un almohadón.', { empuje }); return; }
    if (!j.cubierto) u.empujar(empuje);
    this.dice('Estás sin aire. No te van a sacar más vida, pero tomate un respiro.');
  }
  actualizar(dt: number, pendones: readonly (Pendon | null)[]): void {
    this.t += dt; this.late += dt;
    for (const q of this.gente) q.actualizar(dt);
    if (this.late > 0.5) {
      for (const q of this.gente) if (q.oficio === 'alienta' && q.pelea) for (const o of this.gente) if (o !== q && o.de === q.de && o.pelea && plano(o.pos, q.pos) < ALIENTO.radio) o.aliviar(ALIENTO.cura * this.late);
      this.late = 0;
    }
    this.vuelan = this.vuelan.filter((v) => v.actualizar(dt));
    const fin = this.modo.actualizar(dt, pendones);
    this.lejos = plano(this.j.jugador.pos, this.campo.sitio.centro) > LEJOS ? this.lejos + dt : 0;
    this.final = this.lejos > 10 ? 'lejos' : fin;
  }
  liberar(): void { for (const q of this.gente) q.liberar(); for (const v of this.vuelan) v.liberar(); this.vuelan = []; this.modo.liberar(); }
}
