import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from '../criaturas/andante';
import { junto } from '../criaturas/ciervo';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import type { Datos } from '../pueblo/gente';
import type { Animo } from '../pueblo/poblador';

const RAPIDO = 7.6, SALTO = 8.4;
/** Metros a los que empieza a seguir y a los que para; más lejos, o trabado tanto tiempo, aparece al lado. */
const SIGUE = 4.5, CERCA = 2.6, PERDIDO = 30, TRABADO = 4;
/** Lugares que mira para rodear algo, y segundos entre un intento y otro. */
const MIRA = 1400, REINTENTO = 1.5;

/** Cómo anda quien acompaña: sigue, espera, rodea lo que haya en el medio y no se tira al vacío. Sin dibujo. */
export class Caminante {
  animo: Animo = 'quieto';
  readonly cuerpo: Andante;
  private va = false;
  private trabado = 0;
  private espera = 0;
  private ruta: Vec3[] = [];

  constructor(public datos: Datos, pos: Vec3) { this.cuerpo = new Andante([...pos], 0.26, 1.7); }
  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + (this.animo === 'sentado' ? 0.35 : 0.95), z]; }
  get rapidez(): number { return this.animo === 'camina' ? Math.hypot(this.cuerpo.vel[0], this.cuerpo.vel[2]) : 0; }
  mudar(p: Vec3): void { this.cuerpo.pos.splice(0, 3, ...p); this.cuerpo.vel = [0, 0, 0]; this.trabado = 0; this.ruta = []; }
  /** Aparece al lado de alguien. Devuelve false si no hay lugar. */
  aparecer(m: Mundo, quien: Vec3): boolean {
    // Cada quien por su lado, así no caen encimados.
    const a = this.datos.id * 2.4, corrido: Vec3 = [quien[0] + Math.cos(a) * 2, quien[1], quien[2] + Math.sin(a) * 2], p = junto(m, corrido, 0, 1, 0.26, 1.7, 2) ?? junto(m, quien, 1.4, 4, 0.26, 1.7, 3);
    if (p) this.mudar(p);
    return !!p;
  }
  /** Le hace lugar a otra persona si quedaron encimadas. */
  apartarse(m: Mundo, otra: Caminante, dt: number): void {
    const [a, b, c] = this.cuerpo.pos, [x, y, z] = otra.cuerpo.pos, l = Math.hypot(a - x, c - z);
    if (l > 0.75 || Math.abs(b - y) > 1.2) return;
    const rumbo = this.cuerpo.rumbo, k = l < 0.05 ? [Math.cos(this.datos.id), Math.sin(this.datos.id)] : [(a - x) / l, (c - z) / l];
    this.cuerpo.andar(m, k[0]!, k[1]!, 1.4, dt, true);
    this.cuerpo.rumbo = rumbo;
  }
  parar(m: Mundo, dt: number): void { this.cuerpo.andar(m, 0, 0, 0, dt, true); this.animo = 'quieto'; }

  /**
   * Va hacia un punto y para a `cerca` metros. Devuelve true si apareció al lado porque se había perdido:
   * eso sólo pasa si quien juega está `firme`, con los pies en algún lado.
   */
  ir(m: Mundo, meta: Vec3, firme: boolean, dt: number, cerca = CERCA, arranca = SIGUE): boolean {
    const c = this.cuerpo, [dx, dz, plano] = hacia(c.pos, meta), alto = meta[1] - c.pos[1], lejos = Math.hypot(plano, alto), cayo = c.pos[1] < -8;
    this.va = plano > (this.va ? cerca : arranca) || (Math.abs(alto) > 2.5 && lejos > arranca);
    this.espera -= dt;
    if (!this.va && !cayo) { this.ruta = []; this.trabado = 0; this.parar(m, dt); return false; }
    this.animo = 'camina';
    const antes: Vec3 = [...c.pos], v = Math.min(RAPIDO, 2.2 + Math.max(0, lejos - cerca) * 1.5);
    let [x, z] = [dx, dz];
    // Con un camino armado, va de celda en celda.
    while (this.ruta.length && hacia(c.pos, [this.ruta[0]![0] + 0.5, 0, this.ruta[0]![2] + 0.5])[2] < 0.35) this.ruta.shift();
    const sig = this.ruta[0];
    if (sig) [x, z] = hacia(c.pos, [sig[0] + 0.5, 0, sig[2] + 0.5]);
    const corte = c.andar(m, x, z, sig ? Math.min(v, 5.5) : v, dt, true);
    if (corte && c.enSuelo) {
      // Primero busca cómo rodearlo; si no hay por dónde, prueba saltar.
      if (this.espera <= 0) { this.espera = REINTENTO; this.buscar(m, meta); }
      if (!this.ruta.length && Andante.piso(m, [c.pos[0] + x * 0.9, c.pos[1] + 1.5, c.pos[2] + z * 0.9], 3)) c.vel[1] = SALTO;
    }
    this.trabado = Math.hypot(c.pos[0] - antes[0], c.pos[2] - antes[2]) < dt * 0.6 ? this.trabado + dt : Math.max(0, this.trabado - dt * 0.5);
    if (!firme || !(cayo || lejos > PERDIDO || this.trabado > TRABADO)) return false;
    return this.aparecer(m, meta);
  }
  private buscar(m: Mundo, meta: Vec3): void {
    const aqui = celdaDe(m, this.cuerpo.pos);
    if (!aqui) return;
    const a = alcanzar(m, aqui, MIRA, (p) => Math.hypot(p[0] + 0.5 - meta[0], p[2] + 0.5 - meta[2]) < 2.2 && Math.abs(p[1] - meta[1]) < 2.5);
    this.ruta = a.hallado ? a.ruta(a.hallado).slice(1) : [];
  }
}
