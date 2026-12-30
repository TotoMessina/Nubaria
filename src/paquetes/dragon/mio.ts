import { choca, tope } from '../../motor/fisica';
import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import { ALTO as TECHO, DESDE, HASTA, type Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { junto } from '../criaturas/ciervo';
import { PATAS, type Pose } from './dragon';

/** Comidas que hacen falta para que crezca, y segundos hasta que vuelve a tener hambre. */
export const COMIDAS = 3, LLENO = 150;
/** Tamaño después de cada comida: 1 es como el de la cumbre. */
export const TAMANOS = [0.28, 0.45, 0.65, 0.85] as const;
/** Metros por segundo: caminando, volando, apurado, planeando sin acelerar, y subiendo o bajando con las teclas. */
const CAMINA = 4.5, VUELA = 14, APURA = 20, SUBE = 7;
const DESPEGA = 8, GRAVEDAD = 24, TIMON = 2.6;
/** Lo que ocupa con alguien encima, y altura a la que van los pies de quien monta. */
export const MEDIO = 0.9, ALTO = 3.4, ASIENTO = 1.55;
/** Suelto: metros a los que empieza a seguir, desde los que aparece al lado, y a los que ya llegó. */
const SIGUE = 11, PERDIDO = 70, LLEGO = 0.5;
/** Lo más bajo que vuela, cuánto se aleja del archipiélago, y el escalón que sube caminando. */
const FONDO = -3, AFUERA = 14, ESCALON = 1.05;

const cerca = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** El dragón propio: crece, sigue a quien lo crió y se deja montar. `pie` es donde apoya las patas. No sabe nada de dibujo. */
export class Mio implements Montura, Pose {
  readonly manos = 'crin' as const;
  readonly lejos = 9;
  readonly corrido = [0, 0.4] as const;
  readonly pos: Vec3 = [0, 0, 0];
  readonly vel: Vec3 = [0, 0, 0];
  modo: Pose['modo'] = 'cansado';
  /** Como el de los animales: 0 mira hacia +z. */
  gira = 0;
  inclina = 0;
  alza = 0;
  paso = 0;
  readonly ataques = 0;
  readonly furioso = false;
  abordo = false; pideBajar = false; volando = false;
  /** Se queda donde está. */
  quieto = false;
  salida: [x: number, z: number] | null = null;
  /** Segundos que se le ve echar fuego. */
  sopla = 0;
  vira = 0;
  private agachaba = true;
  private saltaba = true;
  private destino: Vec3 | null = null;
  private busca = 0;

  constructor(readonly pie: Vec3, public comidas = 0) { this.posar(); }
  get tam(): number { return TAMANOS[Math.min(COMIDAS, this.comidas)]!; }
  get grande(): boolean { return this.comidas >= COMIDAS; }
  get enPiso(): boolean { return !this.volando; }
  /** Para la cámara y quien monta: 0 mira hacia −z. */
  get rumbo(): number { return Math.PI - this.gira; }
  get centro(): Vec3 { return [this.pie[0], this.pie[1] + 1.5 * this.tam, this.pie[2]]; }
  private posar(): void { this.pos[0] = this.pie[0]; this.pos[1] = this.pie[1] + PATAS * this.tam; this.pos[2] = this.pie[2]; }
  private posa(): void { this.modo = this.volando ? (this.sopla > 0 ? 'sopla' : 'ronda') : 'cansado'; this.posar(); }

  /** Devuelve false si todavía es chico o no hay lugar para quien monta. */
  montar(m: Mundo, j: Jugador): boolean {
    if (!this.grande || (!this.volando && choca(m, ...this.pie, MEDIO, ALTO))) return false;
    this.abordo = this.agachaba = this.saltaba = true;
    this.pideBajar = this.quieto = false;
    this.destino = null;
    j.montura = this;
    j.yaw = this.rumbo;
    this.dejar(j);
    return true;
  }
  bajar(m: Mundo, j: Jugador): void {
    if (j.montura === this) {
      j.montura = null;
      j.pos = junto(m, this.pie, 1.6, 3, 0.3, 1.72, 2) ?? [this.pie[0], this.pie[1] + 0.1, this.pie[2]];
      j.vel = [0, 0, 0];
    }
    this.abordo = this.pideBajar = false;
  }
  private dejar(j: Jugador): void { j.pos = [this.pie[0], this.pie[1] + ASIENTO, this.pie[2]]; j.vel = [...this.vel]; j.enSuelo = !this.volando; }

  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    const { vel } = this;
    this.sopla -= dt;
    j.yaw += i.lateral * TIMON * 0.6 * dt;
    // Dobla de a poco hacia donde mira quien lo monta.
    const falta = Math.atan2(Math.sin(j.yaw - this.rumbo), Math.cos(j.yaw - this.rumbo)), dobla = Math.max(-TIMON * dt, Math.min(TIMON * dt, falta * Math.min(1, dt * 6)));
    this.gira -= dobla;
    this.vira += ((dt ? dobla / (TIMON * dt) : 0) - this.vira) * (1 - Math.exp(-dt * 6));
    if (!this.volando && i.salta && !this.saltaba) { this.volando = true; vel[1] = DESPEGA; }
    this.saltaba = i.salta;
    const fx = Math.sin(this.gira), fz = Math.cos(this.gira), [, my] = j.mirada;
    let va = 0, sube = 0;
    if (this.volando) {
      va = i.avance > 0 ? (i.corre ? APURA : VUELA) : i.avance < 0 ? -3 : 0;
      // Va hacia donde mira; quieto se queda aleteando en el lugar.
      sube = (va > 0 ? my * va : 0) + (i.salta ? SUBE : 0) - (i.agacha ? SUBE : 0) + j.ascenso * 0.4;
      if (va > 0) va *= Math.max(0.35, Math.sqrt(1 - my * my));
    } else va = i.avance > 0 ? CAMINA * (i.corre ? 1.6 : 1) : i.avance < 0 ? -2 : 0;
    const k = 1 - Math.exp(-dt * (this.volando ? 1.8 : 7));
    vel[0] += (fx * va - vel[0]) * k; vel[2] += (fz * va - vel[2]) * k;
    this.mover(m, this.volando ? sube : null, dt);
    if (i.agacha && !this.agachaba && !this.volando) this.pideBajar = true;
    this.agachaba = !!i.agacha;
    this.inclina += ((this.volando ? this.vira * 0.45 : 0) - this.inclina) * (1 - Math.exp(-dt * 4));
    if (!this.volando) this.paso += Math.hypot(vel[0], vel[2]) * dt * 1.5;
    this.posa();
    this.dejar(j);
  }

  /** `sube` es la velocidad vertical buscada; si es null, manda la gravedad. */
  private mover(m: Mundo, sube: number | null, dt: number): void {
    const { pie, vel } = this, n = Math.max(1, Math.ceil(dt * 60)), h = dt / n;
    this.salida = null;
    for (let s = 0; s < n; s++) {
      if (choca(m, ...pie, MEDIO, ALTO)) { pie[1] += h * 6; vel[1] = 0; continue; }
      vel[1] = sube === null ? Math.max(-30, vel[1] - GRAVEDAD * h) : vel[1] + (sube - vel[1]) * (1 - Math.exp(-h * 3));
      for (const e of [0, 2] as const) {
        const p: Vec3 = [...pie];
        p[e] += vel[e] * h;
        if (!choca(m, ...p, MEDIO, ALTO)) { pie[e] = p[e]; continue; }
        p[1] += ESCALON;
        if (!choca(m, ...p, MEDIO, ALTO)) { pie[1] += Math.min(ESCALON, h * 9); pie[e] += choca(m, pie[0] + (e ? 0 : vel[0] * h), pie[1], pie[2] + (e ? vel[2] * h : 0), MEDIO, ALTO) ? 0 : vel[e] * h; vel[1] = Math.max(0, vel[1]); continue; }
        vel[e] = 0;
      }
      const y = pie[1] + vel[1] * h;
      // El agua lo sostiene como si fuera piso, sin dejar que se apoye.
      const agua = !!m.liquido(Math.floor(pie[0]), Math.floor(y), Math.floor(pie[2]));
      if (choca(m, pie[0], y, pie[2], MEDIO, ALTO)) {
        if (vel[1] <= 0) { pie[1] = Math.min(pie[1], tope(m, pie[0], y, pie[2], MEDIO) + 0.001); if (sube === null || sube < 0) { this.volando = false; sube = null; } }
        vel[1] = 0;
      } else if (agua && vel[1] < 0) { vel[1] = 0; this.volando = true; }
      else {
        pie[1] = y;
        // Caminó fuera de un borde: abre las alas.
        if (!this.volando && vel[1] < -7) { this.volando = true; sube = 0; }
      }
      for (const e of [0, 2] as const) if (pie[e] < DESDE - AFUERA || pie[e] > HASTA + AFUERA) { const l = Math.sign(pie[e]); if (vel[e] * l > 1) this.salida = e ? [0, l] : [l, 0]; pie[e] = Math.max(DESDE - AFUERA, Math.min(HASTA + AFUERA, pie[e])); }
      if (pie[1] > TECHO - 4) { pie[1] = TECHO - 4; vel[1] = Math.min(0, vel[1]); }
      if (pie[1] < FONDO) { pie[1] = FONDO; vel[1] = Math.max(0, vel[1]); this.volando = true; }
    }
  }

  /** Va al lado de alguien. Devuelve false si ahí no entra. */
  llamar(m: Mundo, quien: Readonly<Vec3>): boolean {
    const t = this.tam, p = junto(m, [...quien], 2 + 2 * t, 5 + 4 * t, MEDIO * t, 2.4 * t, 3);
    if (!p) return false;
    this.quieto = false;
    this.destino = p;
    if (cerca(this.pie, p) > PERDIDO) { const a = Math.atan2(this.pie[0] - p[0], this.pie[2] - p[2]); this.pie.splice(0, 3, p[0] + Math.sin(a) * 32, p[1] + 16, p[2] + Math.cos(a) * 32); }
    return true;
  }
  /** Suelto: se queda, o vuela hasta quedar cerca. `firme` es si quien lo crió está parado en algún lado. */
  esperar(m: Mundo, quien: Readonly<Vec3>, firme: boolean, dt: number): void {
    const { pie, vel } = this, plano = Math.hypot(quien[0] - pie[0], quien[2] - pie[2]);
    this.vira = 0; this.sopla -= dt; this.busca -= dt;
    if (!this.destino) {
      const enAire = !choca(m, pie[0], pie[1] - 0.1, pie[2], 0.3, 0.2);
      if (this.busca <= 0 && firme && ((!this.quieto && cerca(pie, quien) > SIGUE) || (enAire && this.volando))) { this.busca = 1; const q = this.quieto; this.llamar(m, quien); this.quieto = q; }
      if (!this.destino) {
        // Sin dónde ir, se queda mirando.
        vel.fill(0);
        this.volando = enAire;
        this.inclina *= Math.exp(-dt * 4);
        if (plano > 1 && plano < 14 && !this.quieto) this.mirar(Math.atan2(quien[0] - pie[0], quien[2] - pie[2]), dt, 2);
        this.posa();
        return;
      }
    }
    const d = this.destino, falta = Math.hypot(d[0] - pie[0], d[2] - pie[2]), meta: Vec3 = [d[0] - pie[0], d[1] + Math.min(7, falta * 0.5) - pie[1], d[2] - pie[2]], l = Math.hypot(...meta) || 1, v = Math.min(18, 1.5 + l * 1.4), k = 1 - Math.exp(-dt * 4);
    this.volando = true;
    for (const e of [0, 1, 2] as const) { vel[e] += ((meta[e] / l) * v - vel[e]) * k; pie[e] += vel[e] * dt; }
    if (falta > 0.5) this.mirar(Math.atan2(vel[0], vel[2]), dt, 5);
    if (l < LLEGO) { pie.splice(0, 3, ...d); vel.fill(0); this.volando = false; this.destino = null; }
    else if (cerca(d, quien) > SIGUE * 2 && firme && this.busca <= 0) { this.busca = 1; this.llamar(m, quien); }
    this.posa();
  }
  private mirar(a: number, dt: number, k: number): void { this.gira += Math.atan2(Math.sin(a - this.gira), Math.cos(a - this.gira)) * (1 - Math.exp(-dt * k)); }
}
