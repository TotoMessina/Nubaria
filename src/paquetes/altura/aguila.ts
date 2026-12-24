import type { Vec3 } from '../../motor/tipos';

const VUELA = 9, PICA = 17, GIRO = 0.9;
/** Metros a los que defiende el nido, segundos entre picadas, y lo que tarda en caer encima. */
export const DEFIENDE = 7, CADA = 7;
const AVISA = 1.1;

/** Águila: planea en círculos sobre la cumbre, se posa en el nido y cae sobre quien se le acerque de pie. */
export class Aguila {
  animo: 'vuela' | 'baja' | 'posada' | 'avisa' | 'pica' = 'vuela';
  readonly vel: Vec3 = [VUELA, 0, 0];
  rumbo = 0;
  inclina = 0;
  bate = false;
  private reloj: number;
  private calma = 2;
  private seg: number;
  private blanco: Vec3 = [0, 0, 0];
  constructor(readonly pos: Vec3, readonly nido: Vec3, private azar: () => number = Math.random) { this.reloj = 15 + azar() * 25; this.seg = azar() * 60; }

  espantar(): void { this.animo = 'vuela'; this.vel[1] = 4; this.reloj = 25 + this.azar() * 30; this.calma = CADA; }
  /** Devuelve 'chilla' al empezar una picada y 'golpea' si llegó a tocar a quien juega. */
  actualizar(quien: Vec3, agachado: boolean, noche: boolean, dt: number): 'chilla' | 'golpea' | null {
    const { pos, vel, nido } = this;
    this.reloj -= dt; this.calma -= dt; this.seg += dt;
    const cerca = Math.hypot(quien[0] - nido[0], quien[1] - nido[1], quien[2] - nido[2]) < DEFIENDE;
    if (cerca && !agachado && !noche && this.calma <= 0 && this.animo !== 'avisa' && this.animo !== 'pica') { this.animo = 'avisa'; this.reloj = AVISA; return 'chilla'; }
    if (this.animo === 'posada') {
      this.inclina = 0; this.bate = false;
      if (!noche && this.reloj <= 0) this.espantar();
      return null;
    }
    let meta: Vec3, rapidez = VUELA, giro = GIRO, golpe: 'golpea' | null = null;
    const alMedio: Vec3 = [quien[0] - pos[0], quien[1] + 1.3 - pos[1], quien[2] - pos[2]];
    if (this.animo === 'avisa') {
      // Sube, se frena y apunta: ahí hay tiempo de agacharse o correrse.
      meta = [alMedio[0] * 0.2, 5, alMedio[2] * 0.2]; rapidez = 6; giro = 3;
      if (this.reloj <= 0) { this.animo = 'pica'; this.reloj = 2.2; this.blanco = [quien[0], quien[1] + 1.2, quien[2]]; }
    } else if (this.animo === 'pica') {
      meta = this.blanco.map((v, e) => v - pos[e]!) as Vec3; rapidez = PICA; giro = 6;
      if (Math.hypot(...alMedio) < 1.3 && !agachado) golpe = 'golpea';
      if (golpe || this.reloj <= 0 || Math.hypot(...meta) < 0.9) this.espantar();
    } else {
      if (this.animo === 'vuela' && (noche || this.reloj <= 0) && !cerca) this.animo = 'baja';
      if (this.animo === 'baja') {
        const plano = Math.hypot(nido[0] - pos[0], nido[2] - pos[2]);
        meta = [nido[0] - pos[0], nido[1] + 0.45 + Math.min(9, plano * 0.7) - pos[1], nido[2] - pos[2]];
        rapidez = Math.min(VUELA, 1.2 + Math.hypot(...meta) * 1.1); giro = 2.4;
        if (cerca) this.espantar();
        else if (plano < 0.4 && Math.abs(meta[1]) < 0.4) {
          pos[0] = nido[0]; pos[1] = nido[1] + 0.45; pos[2] = nido[2]; vel.fill(0);
          this.animo = 'posada'; this.reloj = 20 + this.azar() * 30;
          return null;
        }
      } else {
        const a = Math.atan2(pos[0] - nido[0], pos[2] - nido[2]) + 0.5, R = 17 + Math.sin(this.seg * 0.13) * 6;
        meta = [nido[0] + Math.sin(a) * R - pos[0], nido[1] + 9 + Math.sin(this.seg * 0.2) * 4 - pos[1], nido[2] + Math.cos(a) * R - pos[2]];
      }
    }
    const l = Math.hypot(...meta) || 1, k = 1 - Math.exp(-dt * giro), antes = this.rumbo;
    for (const e of [0, 1, 2] as const) { vel[e] += ((meta[e] / l) * rapidez - vel[e]) * k; pos[e] += vel[e] * dt; }
    if (Math.hypot(vel[0], vel[2]) > 0.3) this.rumbo = Math.atan2(vel[0], vel[2]);
    const gira = Math.atan2(Math.sin(this.rumbo - antes), Math.cos(this.rumbo - antes)) / Math.max(dt, 0.001);
    this.inclina += (Math.max(-0.7, Math.min(0.7, -gira * 0.9)) - this.inclina) * (1 - Math.exp(-dt * 3));
    this.bate = this.animo === 'baja' || this.animo === 'avisa' || (this.animo === 'vuela' && vel[1] > 1.2);
    return golpe;
  }
}
