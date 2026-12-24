export const NUDOS = 5;
/** Golpes normales que aguanta cada nudo. */
export const AGUANTE = 5;
/** Lo más que afloja un golpe: con una espada muy buena, el encuentro no se termina en un suspiro. */
const TOPE = 2;

export type Fase = 'sube' | 'lagrimas' | 'suspiro' | 'avisa' | 'posado' | 'calma';
/** Lo que pasa en un instante, para que el resto lo dibuje, lo haga sonar o lastime. */
export type Suceso = 'llora' | 'inhala' | 'sopla' | 'avisa' | 'cae' | 'levanta' | 'calma';

const DURA: Record<Fase, number> = { sube: 3.5, lagrimas: 4.2, suspiro: 3.4, avisa: 1.9, posado: 8, calma: Infinity };
const INHALA = 1.7;

/** El ritmo del encuentro. No sabe de posiciones ni de dibujo. */
export class Combate {
  fase: Fase = 'sube';
  reloj = DURA.sube;
  aguante = AGUANTE;
  private ronda: Fase[] = [];
  private soplo = false;

  constructor(public rotos = 0) {}

  avanzar(dt: number): Suceso[] {
    this.reloj -= dt;
    if (this.fase === 'suspiro' && !this.soplo && this.reloj <= DURA.suspiro - INHALA) { this.soplo = true; return ['sopla']; }
    return this.reloj > 0 ? [] : this.siguiente();
  }

  /** Sólo se lo puede tocar posado. Devuelve qué se logró con el golpe. */
  golpear(dano: number): 'dano' | 'nudo' | 'calma' | null {
    if (this.fase !== 'posado') return null;
    this.aguante -= Math.min(TOPE, dano);
    if (this.aguante > 0) return 'dano';
    this.rotos++;
    this.aguante = AGUANTE;
    if (this.rotos >= NUDOS) { this.entrar('calma'); return 'calma'; }
    this.reloj = Math.min(this.reloj, 0.9);
    return 'nudo';
  }

  private siguiente(): Suceso[] {
    if (this.rotos >= NUDOS) { this.entrar('calma'); return ['calma']; }
    const antes: Suceso[] = this.fase === 'posado' ? ['levanta'] : [];
    if (this.fase === 'avisa') { this.entrar('posado'); return ['cae']; }
    // Cada ronda termina posándose; con más nudos sueltos, llora dos veces.
    if (!this.ronda.length) this.ronda = ['lagrimas', 'suspiro', ...(this.rotos >= 2 ? ['lagrimas' as const] : []), 'avisa'];
    const f = this.ronda.shift()!;
    this.entrar(f);
    return [...antes, f === 'lagrimas' ? 'llora' : f === 'suspiro' ? 'inhala' : 'avisa'];
  }
  private entrar(f: Fase): void { this.fase = f; this.reloj = DURA[f]; this.soplo = false; }
}
