/** Hasta cuántos milisegundos se toma como respuesta a algo que se acaba de hacer: esa no espera. */
const CORTO = 3500;
/** Cuántos esperan como mucho, y cuánto antes de que ya no vengan a cuento. */
const ESPERAN = 5, VENCE = 25_000;
/** Lo que se tarda en leer un texto, en milisegundos. */
export const lectura = (texto: string): number => 900 + texto.length * 45;

interface Aviso { texto: string; ms: number; visto: number; hace: number }
const largo = (a: Aviso): boolean => a.ms > CORTO;

/**
 * Los avisos hacen fila, de a uno. Los cortos contestan algo y salen en el momento; el largo que
 * estaba vuelve después si no dio tiempo a leerlo. Con otros atrás, cada uno queda lo que se tarda en leerlo.
 */
export class Fila {
  actual: Aviso | null = null;
  private espera: Aviso[] = [];
  get vacia(): boolean { return !this.actual && !this.espera.length; }

  sumar(texto: string, ms: number): void {
    const { actual, espera } = this, nuevo: Aviso = { texto, ms, visto: 0, hace: 0 };
    if (actual?.texto === texto) { actual.visto = 0; actual.ms = ms; return; }
    if (espera.some((a) => a.texto === texto)) return;
    if (!largo(nuevo)) {
      if (actual && largo(actual) && actual.visto < Math.min(actual.ms, lectura(actual.texto))) espera.unshift({ ...actual, visto: 0, hace: 0 });
      this.actual = nuevo;
    } else if (actual) espera.push(nuevo);
    else this.actual = nuevo;
    while (espera.length > ESPERAN) espera.shift();
  }
  /** `quieta`: hay una ventana abierta delante. Los largos esperan a que se cierre. */
  pasar(ms: number, quieta = false): void {
    if (quieta && (!this.actual || largo(this.actual))) return;
    if (this.actual) this.actual.visto += ms;
    if (!quieta) for (const a of this.espera) a.hace += ms;
    const a = this.actual;
    if (a && a.visto < (this.espera.length ? Math.min(a.ms, lectura(a.texto)) : a.ms)) return;
    this.espera = this.espera.filter((x) => x.hace < VENCE);
    this.actual = quieta ? null : this.espera.shift() ?? null;
  }
}
