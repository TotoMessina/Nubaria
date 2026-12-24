import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from './andante';

const PASEA = 0.9, CORRE = 8.5;
/** Metros a los que se asusta según cómo se le acerquen. */
const DE_PIE = 9, CORRIENDO = 14, AGACHADO = 1;
/** Sustos que aguanta antes de irse del todo, y segundos que se queda si nadie lo encuentra. */
const SUSTOS = 3, ESTADIA = 150;

export type Suceso = 'asusta' | 'seVa';
export interface Visita { pos: Vec3; agachado: boolean; rapidez: number }

/** Ciervo muy asustadizo: sólo deja que se le acerquen agachados. */
export class Albor {
  animo: 'pasta' | 'mira' | 'huye' = 'pasta';
  readonly cuerpo: Andante;
  /** Veces que comió de la mano. */
  comidas = 0;
  private masca = 0;
  private sustos = 0;
  private reloj = 2;
  private queda = ESTADIA;
  private camina = false;
  private dir: [number, number] = [0, 1];

  constructor(pos: Vec3, private azar: () => number = Math.random) { this.cuerpo = new Andante([...pos], 0.35, 1.3); }
  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + 0.9, z]; }

  /** Huyendo no se deja: no alcanza con acorralarlo. */
  get tranquilo(): boolean { return this.animo !== 'huye' && this.masca <= 0; }
  /** Le convidaron: se queda más tiempo, pero sólo mientras no lo asusten. */
  comer(): void { this.comidas++; this.masca = 1.2; this.queda = Math.max(this.queda, 60); }

  /** Se dejó acariciar: se aleja al trote y no vuelve por un rato. */
  despedir(de: Vec3): void {
    const [x, z] = hacia(de, this.cuerpo.pos);
    this.animo = 'huye'; this.dir = [x, z]; this.reloj = 99; this.queda = 3.5;
  }
  /** Un golpe o un ruido fuerte: se va para siempre. */
  espantar(): void { this.sustos = SUSTOS; this.queda = 0; }

  actualizar(m: Mundo, v: Visita, dt: number): Suceso | null {
    const c = this.cuerpo, [dx, dz, plano] = hacia(c.pos, v.pos), lejos = Math.hypot(plano, v.pos[1] - c.pos[1]);
    this.reloj -= dt;
    this.masca -= dt;
    if ((this.queda -= dt) <= 0 || c.pos[1] < -14) return 'seVa';
    if (this.animo === 'huye') {
      // En un borde cambia de lado en vez de tirarse.
      if (c.andar(m, ...this.dir, CORRE, dt, true)) { const a = Math.atan2(...this.dir) + (this.azar() < 0.5 ? 1 : -1) * 1.1; this.dir = [Math.sin(a), Math.cos(a)]; }
      if (this.reloj <= 0) { this.animo = 'pasta'; this.reloj = 1; }
      return null;
    }
    if (lejos < (v.agachado ? AGACHADO : v.rapidez > 5.5 ? CORRIENDO : DE_PIE)) {
      if (++this.sustos >= SUSTOS) return 'seVa';
      this.animo = 'huye';
      this.reloj = 1.8;
      this.dir = [-dx, -dz];
      return 'asusta';
    }
    // Con alguien cerca se queda quieto, mirándolo.
    this.animo = lejos < CORRIENDO ? 'mira' : 'pasta';
    if (this.animo === 'mira') { c.andar(m, 0, 0, 0, dt, true); c.rumbo = Math.atan2(dx, dz); return null; }
    if (this.reloj <= 0) { this.reloj = 1.5 + this.azar() * 3; this.camina = !this.camina; const a = this.azar() * Math.PI * 2; this.dir = [Math.sin(a), Math.cos(a)]; }
    if (c.andar(m, ...this.dir, this.camina ? PASEA : 0, dt, true)) this.reloj = 0;
    return null;
  }
}
