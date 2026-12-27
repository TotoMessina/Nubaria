import type { Color } from '../../motor/tipos';

export type Cual = 'hambre' | 'energia' | 'diversion' | 'compania' | 'higiene';
export interface Necesidad { id: Cual; nombre: string; color: Color; /** Segundos que tarda en vaciarse. Un día dura 480. */ dura: number; baja: string; vacia: string }
export const NECESIDADES: readonly Necesidad[] = [
  { id: 'hambre', nombre: 'Comida', color: '#ff9d5c', dura: 1500, baja: 'Te está dando hambre. Comé algo: lo cocinado llena más.', vacia: 'Tenés mucha hambre' },
  { id: 'energia', nombre: 'Energía', color: '#8fb4ff', dura: 1250, baja: 'Te está dando sueño. Dormí en tu cama, o sentate un rato.', vacia: 'No das más de sueño' },
  { id: 'diversion', nombre: 'Diversión', color: '#ffd45c', dura: 1800, baja: 'Te estás aburriendo. Leé, tocá la guitarra, jugá, pescá o planeá un rato.', vacia: 'No aguantás más el aburrimiento' },
  { id: 'compania', nombre: 'Compañía', color: '#ff8fa6', dura: 2300, baja: 'Extrañás a la gente. Charlá con alguien o acariciá a un animal.', vacia: 'Te pesa la soledad' },
  { id: 'higiene', nombre: 'Higiene', color: '#6fdcc8', dura: 2000, baja: 'Te vendría bien un baño. Usá una tina, un lavamanos o nadá.', vacia: 'Tenés mucho olor' },
];
/** Desde dónde avisa, desde dónde cuenta como vacía y con cuánto se empieza. */
export const BAJA = 25, VACIA = 2, INICIAL = 85;
/** Con menos de esto se puede comer aunque la vida esté completa, o dormir de día. */
export const CON_HAMBRE = 90, CON_SUENO = 70;
/** Lo que llena cada medio corazón que cura una comida. */
export const POR_PUNTO = 6;
/** Lo que se camina y se pica de más con buen ánimo, lo que se pierde por cada necesidad vacía, y lo menos que queda. */
const RADIANTE = 1.12, PIERDE = 0.12, MINIMO = 0.7;
/** Lo mismo muy seguido: segundos que tarda en volver a rendir entero, y lo que rinde mientras. */
const CANSA = 40, REPETIDO = 0.3;
/** Lo que gasta de energía quien durmió muy bien. */
const DESCANSADO = 0.55;
/** Con cuánto queda como mínimo quien se levanta después de caer. */
const AL_VOLVER = 35;

export type Estado = 'radiante' | 'bien' | 'regular' | 'mal';
export const ESTADOS: Readonly<Record<Estado, string>> = { radiante: 'De maravilla', bien: 'Bien', regular: 'Más o menos', mal: 'Mal' };
/** Lo que está haciendo: algunas cosas gastan más. */
export interface Haciendo { corre?: boolean; pica?: boolean; nada?: boolean; acompanado?: boolean }
export type Aviso = { cual: Necesidad; vacia: boolean };

/** Las cinco necesidades de quien juega y el ánimo que dejan. Sin dibujo. */
export class Necesidades {
  readonly niveles: Record<Cual, number>;
  /** Por cuánto se multiplica lo que gasta cada una. */
  alivio: Partial<Record<Cual, number>> = {};
  /** La forma de ser de quien juega: multiplica lo que gasta y lo que llena cada una, y la rapidez. */
  natural: { gasta: Partial<Record<Cual, number>>; llena: Partial<Record<Cual, number>>; rapido: number } = { gasta: {}, llena: {}, rapido: 1 };
  /** Segundos que le quedan de haber dormido muy bien: mientras tanto, se cansa menos. */
  descanso = 0;
  private fuentes = new Map<string, number>();
  private tiempo = 0;
  constructor(de: Partial<Record<Cual, number>> = {}) {
    this.niveles = Object.fromEntries(NECESIDADES.map(({ id }) => { const n = de[id]; return [id, typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : INICIAL]; })) as Record<Cual, number>;
  }
  /** Pasa el tiempo. Devuelve las que acaban de bajar del límite o de vaciarse. */
  pasar(dt: number, h: Haciendo = {}): Aviso[] {
    this.tiempo += dt;
    this.descanso = Math.max(0, this.descanso - dt);
    const avisos: Aviso[] = [];
    for (const n of NECESIDADES) {
      const antes = this.niveles[n.id];
      let gasta = 100 / n.dura;
      if (n.id === 'energia') gasta *= (h.corre ? 1.5 : 1) * (h.pica ? 1.4 : 1);
      if (n.id === 'hambre' && h.corre) gasta *= 1.25;
      if (n.id === 'higiene') gasta *= h.pica ? 1.7 : 1;
      gasta *= (this.alivio[n.id] ?? 1) * (this.natural.gasta[n.id] ?? 1);
      if (n.id === 'energia' && this.descanso) gasta *= DESCANSADO;
      if (n.id === 'higiene' && h.nada) gasta = -5;
      if (n.id === 'compania' && h.acompanado) gasta = -0.05;
      const ahora = (this.niveles[n.id] = Math.max(0, Math.min(100, antes - gasta * dt)));
      if (antes > VACIA && ahora <= VACIA) avisos.push({ cual: n, vacia: true }); else if (antes > BAJA && ahora <= BAJA) avisos.push({ cual: n, vacia: false });
    }
    return avisos;
  }
  /** Suma (o resta) a una. Con `fuente`, repetir lo mismo muy seguido rinde menos. */
  llenar(cual: Cual, puntos: number, fuente?: string): void {
    if (fuente && puntos > 0) {
      const ultima = this.fuentes.get(fuente);
      if (ultima !== undefined && this.tiempo - ultima < CANSA) puntos *= REPETIDO;
      this.fuentes.set(fuente, this.tiempo);
    }
    if (puntos > 0) puntos *= this.natural.llena[cual] ?? 1;
    this.niveles[cual] = Math.max(0, Math.min(100, this.niveles[cual] + puntos));
  }
  dormir(): void { this.niveles.energia = 100; }
  volver(): void { for (const { id } of NECESIDADES) this.niveles[id] = Math.max(AL_VOLVER, this.niveles[id]); }
  /** De 0 a 100. Pesa el promedio, pero también la que peor está. */
  get animo(): number { const l = Object.values(this.niveles); return (l.reduce((a, b) => a + b, 0) / l.length) * 0.6 + Math.min(...l) * 0.4; }
  get vacias(): Necesidad[] { return NECESIDADES.filter((n) => this.niveles[n.id] <= VACIA); }
  get estado(): Estado { return this.vacias.length ? 'mal' : this.animo >= 75 ? 'radiante' : this.animo >= 45 ? 'bien' : this.animo >= 22 ? 'regular' : 'mal'; }
  /** Por cuánto se multiplica lo que camina y trabaja. Nunca lastima. */
  get ritmo(): number { const k = this.vacias.length; return k ? Math.max(MINIMO, 1 - PIERDE * k) : this.estado === 'radiante' ? RADIANTE : 1; }
}
