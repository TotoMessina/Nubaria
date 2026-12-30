import { ANCHO } from './mundo';

const NADA = -32768;
/** Un número por columna del mundo, que se usa igual que un `Map`. Mientras se hace el mundo se consulta millones de veces, y así es varias veces más rápido. */
export class Planilla {
  private readonly datos = new Int16Array(ANCHO * ANCHO).fill(NADA);
  get(k: number): number | undefined { const v = this.datos[k]; return v === NADA ? undefined : v; }
  set(k: number, v: number): void { this.datos[k] = v; }
}
