import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from '../criaturas/andante';

/** Metros: hasta dónde deja que se acerquen antes de seguir, y a qué distancia se olvida y vuelve a empezar. */
const ESPERA = 5, OLVIDA = 38;
const PASO = 5.4, TRABADO = 1.5;

/** Tritón que brilla. Va adelante por la cueva, espera a quien lo sigue y termina al lado del cofre. */
export class Triton {
  readonly cuerpo: Andante;
  /** Rapidez actual, para mover las patas. */
  rapidez = 0;
  private i: number;
  private quieto = 0;

  /** `ruta` va de la entrada al fondo; `inicio` es desde qué paso espera. */
  constructor(private ruta: Vec3[], private inicio: number) {
    this.i = inicio;
    this.cuerpo = new Andante(this.punto(inicio), 0.16, 0.25);
  }
  /** El último paso es la celda del cofre: se queda uno antes. */
  private get fin(): number { return Math.max(this.inicio, this.ruta.length - 2); }
  private punto(i: number): Vec3 { const [x, y, z] = this.ruta[i]!; return [x + 0.5, y, z + 0.5]; }
  get llego(): boolean { return this.i >= this.fin; }

  /** Devuelve true en el momento en que llega al fondo. */
  actualizar(m: Mundo, quien: Vec3, dt: number): boolean {
    const c = this.cuerpo, d = Math.hypot(...quien.map((v, k) => v - c.pos[k]!));
    if (d > OLVIDA && this.i !== this.inicio) { this.i = this.inicio; this.saltar(); return false; }
    let [dx, dz, lejos] = hacia(c.pos, this.punto(this.i));
    let llega = false;
    if (lejos < 0.25 && d < ESPERA && !this.llego) { this.i++; llega = this.llego; [dx, dz, lejos] = hacia(c.pos, this.punto(this.i)); }
    const va = lejos >= 0.2;
    c.andar(m, dx, dz, va ? PASO : 0, dt, false);
    this.rapidez = Math.hypot(c.vel[0], c.vel[2]);
    if (!va) c.rumbo = Math.atan2(quien[0] - c.pos[0], quien[2] - c.pos[2]);
    this.quieto = va && this.rapidez < 0.4 ? this.quieto + dt : 0;
    if (this.quieto > TRABADO || Math.abs(c.pos[1] - this.ruta[this.i]![1]) > 3) this.saltar();
    return llega;
  }
  private saltar(): void { this.cuerpo.pos.splice(0, 3, ...this.punto(this.i)); this.cuerpo.vel = [0, 0, 0]; this.quieto = 0; }
}
