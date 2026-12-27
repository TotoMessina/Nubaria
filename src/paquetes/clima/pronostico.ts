import { climas, INICIAL, type DefClima } from './climas';
import { tendencia } from './tendencia';

type Mezcla = Pick<DefClima, 'lluvia' | 'nubes' | 'viento' | 'alcance' | 'grados'>;
const CAMPOS = ['lluvia', 'nubes', 'viento', 'alcance', 'grados'] as const;
/** Segundos que tarda, más o menos, en pasar de un clima a otro. */
const TRANSICION = 5;
/** Segundos que dura un clima elegido a mano. */
const IMPUESTO = 1800;

/** Decide qué clima hay y hace los cambios de a poco. No dibuja ni suena. */
export class Pronostico {
  actual = INICIAL;
  queda = 100;
  /** Rumbo del viento, en radianes. */
  rumbo: number;
  readonly ahora: Mezcla;

  constructor(private azar: () => number = Math.random) {
    this.rumbo = azar() * Math.PI * 2;
    const { lluvia, nubes, viento, alcance, grados } = climas[INICIAL]!;
    this.ahora = { lluvia, nubes, viento, alcance, grados };
    this.cambiar(INICIAL);
  }
  get def(): DefClima { return climas[this.actual]!; }

  cambiar(id: string, queda?: number): void {
    if (!climas[id]) throw Error(`No existe el clima "${id}".`);
    this.actual = id;
    const [a, b] = this.def.dura;
    this.queda = queda ?? a + this.azar() * (b - a);
  }
  /** Lo cambia ya mismo, sin transición, y lo deja por un buen rato. */
  imponer(id: string): void {
    this.cambiar(id, IMPUESTO);
    for (const c of CAMPOS) this.ahora[c] = this.def[c];
  }
  /** Devuelve true en el momento en que cambia el clima. */
  avanzar(dt: number): boolean {
    const k = 1 - Math.exp(-dt / TRANSICION);
    for (const c of CAMPOS) this.ahora[c] += (this.def[c] - this.ahora[c]) * k;
    this.rumbo += Math.sin(this.queda * 0.05) * 0.02 * dt;
    if ((this.queda -= dt) > 0) return false;
    this.cambiar(this.sortear());
    return true;
  }
  private sortear(): string {
    const opciones = Object.entries(this.def.sigue).map(([id, p]) => [id, p * tendencia.peso(id)] as const);
    let t = this.azar() * opciones.reduce((s, [, p]) => s + p, 0);
    for (const [id, p] of opciones) if ((t -= p) < 0) return id;
    return INICIAL;
  }
}
