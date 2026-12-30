import { choca } from '../../motor/fisica';
import type { Intencion, Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from './andante';

const ATRAS = 0.4, SALTO = 10.4;
/** Cómo es un animal que se monta: metros por segundo al paso y al galope, alto que ocupa solo y con alguien encima, y altura de la montura. */
export interface Porte { paso: number; galope: number; solo: number; jinete: number; asiento: number }
const CIERVO: Porte = { paso: 6.5, galope: 11, solo: 1.3, jinete: 2.35, asiento: 0.62 };
/** Metros a los que empieza a seguir y a los que se queda; más lejos o trabado tanto tiempo, aparece al lado. */
const SIGUE = 5, CERCA = 3, PERDIDO = 28, TRABADO = 3.5;
/** Metros de cada tranco. */
const TRANCO = 2.2;

/** Ciervo, o caballo, que ya confía: sigue a quien juega, espera donde le digan y se deja montar. */
export class Ciervo implements Montura {
  readonly manos = 'crin' as const;
  readonly lejos = 4.4;
  readonly corrido = [0.32, 0.12] as const;
  animo: 'pasta' | 'mira' = 'pasta';
  readonly cuerpo: Andante;
  montado = false;
  /** Se queda donde está. */
  quieto = false;
  /** Quien monta pidió bajarse. */
  pideBajar = false;
  private agachaba = true;
  private trabado = 0;
  private va = false;

  constructor(pos: Vec3, private readonly porte: Porte = CIERVO) { this.cuerpo = new Andante([...pos], 0.35, porte.solo); }
  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + 0.9, z]; }

  /** Devuelve false si no hay lugar para la cabeza. */
  montar(m: Mundo, j: Jugador): boolean {
    if (choca(m, ...this.cuerpo.pos, this.cuerpo.medio, this.porte.jinete)) return false;
    this.cuerpo.alto = this.porte.jinete;
    this.montado = this.agachaba = true;
    this.pideBajar = this.quieto = false;
    this.animo = 'mira';
    j.montura = this;
    return true;
  }
  bajar(m: Mundo, j: Jugador): void {
    if (j.montura === this) {
      j.montura = null;
      j.pos = junto(m, this.cuerpo.pos, 0.9, 1.3, 0.3, 1.72, 1) ?? [...this.cuerpo.pos];
      j.vel = [0, 0, 0];
    }
    this.montado = this.pideBajar = false;
    this.cuerpo.alto = this.porte.solo;
  }

  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void {
    const c = this.cuerpo, cs = Math.cos(j.yaw), sn = Math.sin(j.yaw), x = i.lateral * cs + i.avance * sn, z = i.lateral * sn - i.avance * cs, l = Math.hypot(x, z), antes: Vec3 = [...c.pos];
    if (i.agacha && !this.agachaba) this.pideBajar = true;
    this.agachaba = !!i.agacha;
    if (i.salta && c.enSuelo) { c.vel[1] = SALTO; c.enSuelo = false; }
    c.andar(m, l ? x / l : 0, l ? z / l : 0, l ? (i.avance < 0 ? ATRAS : 1) * (i.corre ? this.porte.galope : this.porte.paso) : 0, dt, false);
    // Quieto o hacia atrás, mira hacia donde mira quien lo monta.
    if (!l || i.avance < 0) c.rumbo = Math.atan2(sn, -cs);
    j.pos = [c.pos[0], c.pos[1] + this.porte.asiento, c.pos[2]];
    j.vel = [...c.vel];
    j.enSuelo = c.enSuelo;
    if (!c.enSuelo) return;
    const pie = Math.floor(j.marcha);
    j.marcha += Math.hypot(c.pos[0] - antes[0], c.pos[2] - antes[2]) / TRANCO;
    if (Math.floor(j.marcha) > pie) j.alPisar?.(undefined, 0);
  }

  /** Suelto. Devuelve true si apareció al lado de quien juega. */
  seguir(m: Mundo, quien: Vec3, firme: boolean, dt: number): boolean {
    const c = this.cuerpo, [dx, dz, plano] = hacia(c.pos, quien), lejos = Math.hypot(plano, quien[1] - c.pos[1]), cayo = c.pos[1] < -10;
    if (this.quieto && !cayo) { this.animo = 'pasta'; c.andar(m, 0, 0, 0, dt, true); return false; }
    this.va = plano > (this.va ? CERCA : SIGUE);
    this.animo = lejos < 9 ? 'mira' : 'pasta';
    const antes: Vec3 = [...c.pos], v = this.va ? Math.min(this.porte.galope, 2 + (plano - CERCA) * 1.6) : 0, corte = c.andar(m, dx, dz, v, dt, true);
    // Contra una pared salta; en un borde se queda.
    if (corte && this.va && c.enSuelo && Andante.piso(m, [c.pos[0] + dx * 0.9, c.pos[1] + 2, c.pos[2] + dz * 0.9], 4)) c.vel[1] = SALTO;
    if (!this.va) c.rumbo = Math.atan2(dx, dz);
    this.trabado = lejos > SIGUE + 1 && Math.hypot(c.pos[0] - antes[0], c.pos[2] - antes[2]) < dt ? this.trabado + dt : 0;
    if (!firme || !(cayo || lejos > PERDIDO || this.trabado > TRABADO)) return false;
    const p = junto(m, quien, 2, 4, c.medio, this.porte.solo, 3);
    if (!p) return false;
    c.pos.splice(0, 3, ...p);
    c.vel = [0, 0, 0];
    this.trabado = 0;
    return true;
  }
}

/** Un lugar libre con piso, entre `min` y `max` metros de un punto y a no más de `desnivel` de su altura; null si no hay. */
export function junto(m: Mundo, [x, y, z]: Vec3, min: number, max: number, medio: number, alto: number, desnivel: number): Vec3 | null {
  for (let k = 0; k < 24; k++) {
    const a = k * 2.4, d = min + ((max - min) * k) / 23, p: Vec3 = [x + Math.cos(a) * d, 0, z + Math.sin(a) * d];
    for (let b = Math.floor(y) + desnivel; b >= Math.floor(y) - desnivel; b--) {
      p[1] = b;
      if (!choca(m, ...p, medio, alto) && Andante.piso(m, p, 0)) return p;
    }
  }
  return null;
}
