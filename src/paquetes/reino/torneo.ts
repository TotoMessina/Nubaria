import { rayo } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Golpe, Golpeable, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { CULTURAS } from '../ciudades';
import { Guardia } from '../guardias/guardia';
import { libre } from '../guardias/reglas';
import { enfrente } from '../magia/duelo';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { CABALLO } from './caballo';
import { ALZA, BLANCOS, ESGRIMA, JUSTA, punteria, respuesta, RIVALES, TIRO, TOQUES, veredicto, type Disciplina, type Final, type Nivel } from './reglas';

/** Lo que tienen en común las tres disciplinas. */
export interface Encuentro { readonly clase: Disciplina; readonly nivel: Nivel; final: Final | null; marcador(): string; actualizar(dt: number): void; /** Saca todo lo que puso. */ cerrar(): void }
type Azar = () => number;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Metros a los que se da por abandonado, y segundos de la cuenta para empezar. */
const SE_FUE = 30, CUENTA = 3;
/** Alguien de la ciudad, vestido de lo suyo. */
const rival = (j: Juego, c: Ciudad, semilla: number, pos: Vec3): Guardia => { const l = CULTURAS[c.cultura]!.roles.filter((r) => !r.nino && !r.vela); const g = new Guardia(j, c, semilla, pos, l[semilla % l.length]); g.soltarFarol(); return g; };

/* ---- Tiro con arco ---- */
export interface Blanco { pos: Vec3; radio: number }
export interface VistaTiro { pone(b: Blanco): void; saca(acerto: boolean): void }
/** De a un blanco por vez, colgado de un globo. */
export class Tiro implements Encuentro {
  readonly clase = 'arco';
  final: Final | null = null;
  aciertos = 0;
  van = 0;
  cuenta = CUENTA;
  blanco: Blanco | null = null;
  private medio: Vec3 = [0, 0, 0];
  private costado: Vec3 = [1, 0, 0];
  private queda = 0;
  private t = 0;
  private readonly inicio: Vec3;
  private readonly rumbo: number;
  private readonly cosa: Golpeable;
  constructor(private j: Juego, readonly nivel: Nivel, private vista: VistaTiro, private azar: Azar = Math.random) {
    this.inicio = [...j.jugador.pos];
    this.rumbo = j.jugador.yaw;
    const yo = this;
    this.cosa = {
      cosa: true, nombre: 'Blanco', get radio() { return yo.blanco?.radio ?? 0; }, centro: () => this.blanco?.pos ?? [0, -99, 0],
      alGolpear: (_, __, g) => { if (this.blanco && !g.magia && plano(this.blanco.pos, this.j.jugador.pos) > 5) { this.aciertos++; this.soltar(true); } },
    };
    j.golpeables.add(this.cosa);
  }
  marcador(): string { return `${this.aciertos} de ${TIRO[this.nivel]!.acertar}`; }
  private soltar(acerto: boolean): void {
    this.blanco = null; this.van++; this.cuenta = 0.7;
    this.vista.saca(acerto);
    const f = TIRO[this.nivel]!;
    if (this.aciertos >= f.acertar) this.final = 'gano'; else if (this.aciertos + BLANCOS - this.van < f.acertar) this.final = 'perdio';
  }
  /** Un lugar en el aire que se vea desde donde está quien tira. Al principio busca lejos; si hay paredes, más cerca. */
  private poner(): boolean {
    const o = this.j.jugador.ojos, f = TIRO[this.nivel]!;
    for (let k = 0; k < 60; k++) {
      const abre = k < 30 ? 1.1 : Math.PI, a = this.rumbo + (this.azar() - 0.5) * 2 * abre, alza = 0.1 + this.azar() * 0.45, c = Math.cos(alza), d: Vec3 = [Math.sin(a) * c, Math.sin(alza), -Math.cos(a) * c];
      const lejos = f.lejos[0] + this.azar() * (f.lejos[1] - f.lejos[0]) * (1 - k / 90);
      if (rayo(this.j.mundo, o, d, lejos + 2, true)) continue;
      this.medio = o.map((v, i) => v + d[i]! * lejos) as Vec3;
      this.costado = [Math.cos(a), 0, Math.sin(a)];
      this.blanco = { pos: [...this.medio], radio: f.radio };
      this.queda = f.dura; this.t = 0;
      this.vista.pone(this.blanco);
      return true;
    }
    return false;
  }
  actualizar(dt: number): void {
    if (this.final) return;
    if (plano(this.inicio, this.j.jugador.pos) > SE_FUE) { this.final = 'nada'; return; }
    if (!this.blanco) { if ((this.cuenta -= dt) <= 0 && !this.poner()) this.final = 'nada'; return; }
    this.t += dt;
    const s = Math.sin(this.t * 1.5) * TIRO[this.nivel]!.mueve;
    this.blanco.pos = [this.medio[0] + this.costado[0] * s, this.medio[1] + Math.sin(this.t * 2.3) * 0.12, this.medio[2] + this.costado[2] * s];
    if ((this.queda -= dt) <= 0) this.soltar(false);
  }
  cerrar(): void { this.j.golpeables.delete(this.cosa); if (this.blanco) { this.blanco = null; this.vista.saca(false); } }
}

/* ---- Espada ---- */
/** Dónde se para el rival: enfrente y a la vista; si no hay lugar, en el sitio más lejano desde el que pueda venir caminando. */
export function rincon(m: Mundo, pos: Readonly<Vec3>, azar: Azar): Vec3 | null {
  const bueno = enfrente(m, pos, azar), de = bueno ? null : celdaDe(m, [...pos]);
  if (!de) return bueno;
  const p = alcanzar(m, de, 500).lugares.filter((q) => { const d = plano(q, de); return d >= 2.5 && d <= 9 && Math.abs(q[1] - de[1]) <= 4; }).sort((a, b) => plano(b, de) - plano(a, de))[0];
  return p ? [p[0] + 0.5, p[1], p[2] + 0.5] : null;
}
export type Pose = 'acecha' | 'avisa' | 'abierto';
export interface VistaEspada { avisa(p: Vec3): void; toque(p: Vec3, aQuien: 'vos' | 'rival', parado: boolean): void }
const LLEGA = 2.9, SE_PLANTA = 2, RESPIRO = 0.8;
/** Se acerca, levanta la espada y pega. Con el escudo se lo frena, y queda abierto un momento. */
export class Combate implements Encuentro {
  readonly clase = 'espada';
  final: Final | null = null;
  mios = 0;
  suyos = 0;
  cuenta = CUENTA;
  pose: Pose = 'acecha';
  readonly cuerpo: Guardia;
  readonly blanco: Golpeable;
  private reloj = 0;
  private espera: number;
  private respiro = 0;
  private piensa = 0;
  constructor(private j: Juego, c: Ciudad, readonly nivel: Nivel, pos: Vec3, private vista: VistaEspada, private azar: Azar = Math.random) {
    this.espera = ESGRIMA[nivel]!.cada;
    this.cuerpo = rival(j, c, 401 + nivel * 13, pos);
    this.cuerpo.mirar(j.jugador.pos);
    this.blanco = { radio: 0.6, nombre: RIVALES.espada[nivel], centro: () => { const [x, y, z] = this.cuerpo.pos; return [x, y + 1, z]; }, alGolpear: (_, __, g) => this.recibir(g) };
    j.golpeables.add(this.blanco);
  }
  marcador(): string { return `${this.mios} a ${this.suyos}`; }
  private recibir(g: Golpe): void {
    if (this.final || this.cuenta > 0 || this.respiro > 0 || g.magia || plano(this.cuerpo.pos, this.j.jugador.pos) > 6) return;
    const para = this.pose === 'acecha' && this.azar() < ESGRIMA[this.nivel]!.para;
    this.respiro = para ? 0.35 : RESPIRO;
    if (!para) { this.mios++; this.pose = 'acecha'; this.espera = ESGRIMA[this.nivel]!.cada * 0.8; }
    this.vista.toque(this.blanco.centro(), 'rival', para);
    if (this.mios >= TOQUES) this.final = 'gano';
  }
  /** ¿Tiene el escudo en alto y está mirando al rival? */
  private ampara(): boolean {
    const { jugador: u, cubierto } = this.j, [x, , z] = this.cuerpo.pos, d = plano(this.cuerpo.pos, u.pos) || 1;
    return cubierto && ((x - u.pos[0]) * Math.sin(u.yaw) - (z - u.pos[2]) * Math.cos(u.yaw)) / d > 0.35;
  }
  private pegar(): void {
    const { jugador: u } = this.j, [x, y, z] = this.cuerpo.pos, d = plano(this.cuerpo.pos, u.pos);
    this.pose = 'abierto'; this.reloj = 0.7; this.espera = ESGRIMA[this.nivel]!.cada;
    if (d > LLEGA || Math.abs(y - u.pos[1]) > 1.6) return;
    const para = this.ampara(), l = d || 1;
    this.reloj = para ? 1.5 : 0.35;
    if (!para) { this.suyos++; u.empujar([((u.pos[0] - x) / l) * 4, 1.5, ((u.pos[2] - z) / l) * 4]); }
    this.vista.toque([u.pos[0], u.pos[1] + 1, u.pos[2]], 'vos', para);
    if (this.suyos >= TOQUES) this.final = 'perdio';
  }
  actualizar(dt: number): void {
    if (this.final) return;
    const { jugador: u, mundo: m } = this.j, x = this.cuerpo, f = ESGRIMA[this.nivel]!, d = plano(x.pos, u.pos);
    if (d > SE_FUE || Math.abs(x.pos[1] - u.pos[1]) > 20) { this.final = 'nada'; return; }
    this.respiro -= dt;
    if (this.cuenta > 0) { this.cuenta -= dt; x.mirar(u.pos); return x.actualizar(dt, 0, true); }
    if (this.pose === 'acecha') {
      if ((this.piensa -= dt) <= 0) {
        this.piensa = 0.4;
        const de = celdaDe(m, x.pos), l = de && d > SE_PLANTA ? alcanzar(m, de, 900, (p) => plano([p[0] + 0.5, p[1], p[2] + 0.5], u.pos) < SE_PLANTA && Math.abs(p[1] - u.pos[1]) < 2) : null;
        x.a.ruta = l?.hallado ? l.ruta(l.hallado).slice(1, 8) : [];
      }
      if ((this.espera -= dt) <= 0 && d < LLEGA - 0.2 && libre(m, x.pos, u.pos)) { this.pose = 'avisa'; this.reloj = f.avisa; x.a.ruta = []; this.vista.avisa([x.pos[0], x.pos[1] + 1.9, x.pos[2]]); }
    } else if ((this.reloj -= dt) <= 0) { if (this.pose === 'avisa') this.pegar(); else this.pose = 'acecha'; }
    x.actualizar(dt, this.pose === 'acecha' ? f.camina : 0, true);
    if (!x.a.ruta.length || this.pose !== 'acecha') x.mirar(u.pos);
  }
  cerrar(): void { this.j.golpeables.delete(this.blanco); this.cuerpo.liberar(); }
}

/* ---- Justa ---- */
/** Metros de cada carrera, del medio de la valla a cada carril, y lo que aceleran y corren. */
export const CARRERA = 40, CARRIL = 0.85;
const ACELERA = 5, CORRE = 9.5, FRENA = 8;
/** Metros entre los dos cuando la lanza ya no se corrige, y cuando chocan. */
const APUNTA = 7, CHOCA = 1.8;
/** Segundos parado antes de cada pasada, y los que tarda en dar la vuelta. */
const LISTA = 2.6, GIRA = 1.8;
export interface Liza { /** El medio de la pasarela, a la altura del piso. */ pos: Vec3; /** A lo largo de z, o de x. */ rumbo: number }
export interface VistaJusta { sale(n: number): void; choca(donde: Vec3, mio: 0 | 1 | 2, suyo: 0 | 1 | 2, cubierto: boolean): void }
/** Un lugar en el aire para la pasarela, cerca de la ciudad y lo más bajo que se pueda. */
export function dondeLiza(m: Mundo, [cx, cy, cz]: Readonly<Vec3>, largo: number, ancho: number): Liza {
  let mejor: Liza | null = null, puntos = Infinity;
  for (const rumbo of [0, Math.PI / 2]) for (const a of [-50, -35, 0, 35, 50]) for (const b of [-50, -35, 0, 35, 50]) {
    const x = Math.round(cx + a), z = Math.round(cz + b), [lx, lz] = rumbo ? [largo / 2 + 2, ancho / 2 + 2] : [ancho / 2 + 2, largo / 2 + 2];
    let alto = -1;
    for (let p = -lx; p <= lx; p += 2) for (let q = -lz; q <= lz; q += 2) if (m.dentro(Math.floor(x + p), 0, Math.floor(z + q))) alto = Math.max(alto, m.techo[m.columna(Math.floor(x + p), Math.floor(z + q))]!);
    const y = Math.max(alto + 4, cy + 3), n = y - cy + Math.hypot(a, b) * 0.05;
    if (n < puntos) { puntos = n; mejor = { pos: [x, y, z], rumbo }; }
  }
  return mejor!;
}
/** Tres pasadas, cada uno por su lado de la valla. Lleva a quien juega: no se maneja, se apunta. */
export class Justa implements Encuentro, Montura {
  readonly clase = 'justa';
  readonly manos = 'crin' as const;
  readonly ocupa = true;
  final: Final | null = null;
  mios = 0;
  suyos = 0;
  pasada = 0;
  fase: 'lista' | 'carga' | 'gira' = 'lista';
  /** Metros que se recorrieron en esta pasada, y a qué velocidad. */
  s = 0;
  v = 0;
  cubierto = false;
  /** Lo que se sacó en esta pasada, desde que la lanza ya no se corrige hasta el choque. */
  private fijo: { mio: 0 | 1 | 2; suyo: 0 | 1 | 2 } | null = null;
  private pego = false;
  private lado: 1 | -1 = 1;
  private reloj = LISTA;
  private t = 0;
  private alzado = 0;
  readonly cuerpo: Guardia;
  constructor(private j: Juego, c: Ciudad, readonly nivel: Nivel, readonly liza: Liza, private vista: VistaJusta, private azar: Azar = Math.random) {
    this.cuerpo = rival(j, c, 501 + nivel * 7, [...liza.pos]);
    this.cuerpo.sentar(1.45);
    j.jugador.montura = this;
    j.jugador.vel = [0, 0, 0];
    this.encarar(j.jugador);
    this.ubicar(j.jugador);
  }
  marcador(): string { return `${this.mios} a ${this.suyos}`; }
  /** Hacia dónde corre quien juega. */
  private get frente(): [number, number] { const { rumbo } = this.liza; return [Math.sin(rumbo) * this.lado, Math.cos(rumbo) * this.lado]; }
  /** Dónde está un jinete: 1, quien juega; −1, el rival. `gira` va de 0 a 1 al dar la vuelta en la punta. */
  private en(quien: 1 | -1, gira = 0): Vec3 {
    const [fx, fz] = this.frente, { pos: [x, y, z] } = this.liza, a = (this.s - CARRERA / 2) * quien + Math.sin(gira * Math.PI) * 1.4 * quien, b = CARRIL * quien * Math.cos(gira * Math.PI);
    return [x + 0.5 + fx * a - fz * b, y, z + 0.5 + fz * a + fx * b];
  }
  private get vuelta(): number { return this.fase === 'gira' ? 1 - Math.max(0, this.reloj) / GIRA : 0; }
  get mio(): { pos: Vec3; rumbo: number } { const [fx, fz] = this.frente; return { pos: this.en(1, this.vuelta), rumbo: Math.atan2(fx, fz) + this.vuelta * Math.PI }; }
  get suyo(): { pos: Vec3; rumbo: number } { const [fx, fz] = this.frente; return { pos: this.en(-1, this.vuelta), rumbo: Math.atan2(-fx, -fz) + this.vuelta * Math.PI }; }
  /** Metros que faltan para cruzarse. */
  get falta(): number { return CARRERA - 2 * this.s; }
  /** El escudo del rival, que es adonde hay que apuntar. */
  get objetivo(): Vec3 {
    const [fx, fz] = this.frente, [x, y, z] = this.en(-1, this.vuelta), k = JUSTA[this.nivel]!.mueve, b = Math.cos(this.t * 1.7) * k;
    return [x - fz * 0.25 - fz * b - fx * 0.3, y + CABALLO.asiento + 0.95 + Math.sin(this.t * 2.3) * k, z + fx * 0.25 + fx * b - fz * 0.3];
  }
  /** Grados entre donde se mira y el escudo del rival. */
  error(u: Pick<Jugador, 'ojos' | 'mirada'>): number { const o = u.ojos, d = this.objetivo.map((v, i) => v - o[i]!), l = Math.hypot(...d) || 1; return (Math.acos(Math.max(-1, Math.min(1, u.mirada.reduce((s, v, i) => s + (v * d[i]!) / l, 0)))) * 180) / Math.PI; }
  private encarar(u: Jugador): void { const [fx, fz] = this.frente; u.yaw = Math.atan2(fx, -fz); u.pitch = -0.04; }
  private ubicar(u: Jugador): void {
    const { pos: [x, y, z] } = this.mio, r = this.suyo, trote = this.v > 1 ? Math.abs(Math.sin(this.t * 7)) * 0.05 : 0;
    u.pos = [x, y + CABALLO.asiento + trote, z];
    u.vel = [0, 0, 0];
    const p = this.cuerpo.a.pos;
    p[0] = r.pos[0]; p[1] = r.pos[1]; p[2] = r.pos[2];
    this.cuerpo.a.rumbo = r.rumbo;
  }
  llevar(u: Jugador, _m: Mundo, i: Intencion, dt: number): void {
    if (this.final) return;
    if (i.agacha) { this.final = 'nada'; return; }
    this.t += dt;
    this.alzado = this.j.entrada.coloca ? this.alzado + dt : 0;
    this.cubierto = this.alzado > 0 && this.alzado <= ALZA;
    if (this.fase === 'lista') {
      if ((this.reloj -= dt) <= 0) { this.fase = 'carga'; this.vista.sale(this.pasada); }
    } else if (this.fase === 'carga') {
      const queda = CARRERA - this.s;
      this.v = queda < FRENA ? Math.max(1.2, CORRE * (queda / FRENA)) : Math.min(CORRE, this.v + ACELERA * dt);
      this.s = Math.min(CARRERA, this.s + this.v * dt);
      // El galope mueve la mano, y más con el escudo en alto.
      const tiembla = (this.v / CORRE) * (this.alzado ? 0.011 : 0.005) * dt * 60;
      if (this.falta > 0) u.girar(Math.sin(this.t * 5.3) * tiembla * 0.35, Math.sin(this.t * 14) * tiembla * 0.5);
      if (!this.fijo && this.falta <= APUNTA) this.fijo = { mio: punteria(this.error(u)), suyo: respuesta(this.nivel, this.cubierto, this.azar()) };
      if (this.fijo && !this.pego && this.falta <= CHOCA) this.chocar(this.fijo);
      if (this.s >= CARRERA) this.acabar();
    } else {
      const antes = this.vuelta;
      this.reloj -= dt;
      u.yaw += (this.vuelta - antes) * -Math.PI;
      if (this.reloj <= 0) { this.lado = this.lado === 1 ? -1 : 1; this.s = 0; this.fase = 'lista'; this.reloj = LISTA; this.encarar(u); }
    }
    this.ubicar(u);
  }
  private chocar({ mio, suyo }: { mio: 0 | 1 | 2; suyo: 0 | 1 | 2 }): void {
    this.pego = true;
    this.mios += mio; this.suyos += suyo;
    this.vista.choca(this.objetivo, mio, suyo, this.cubierto);
  }
  private acabar(): void {
    this.pasada++; this.v = 0; this.fijo = null; this.pego = false;
    this.final = veredicto(this.pasada, this.mios, this.suyos);
    if (!this.final) { this.fase = 'gira'; this.reloj = GIRA; }
  }
  actualizar(dt: number): void { this.cuerpo.actualizar(dt, 0, false); }
  cerrar(): void { if (this.j.jugador.montura === this) this.j.jugador.montura = null; this.cuerpo.liberar(); }
}
