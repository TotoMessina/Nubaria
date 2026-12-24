import { sonar } from '../../motor/sonido';

/** Tonadas propias: semitonos desde la nota base, de a medio tiempo; null es silencio. Debajo, el bajo de cada compás de ocho. */
export interface Tonada { nombre: string; base: number; pulso: number; canto: readonly (number | null)[]; bajo: readonly number[] }
export const TONADAS: readonly Tonada[] = [
  { nombre: 'Vals del amarradero', base: 392, pulso: 0.2, bajo: [0, 5, 7, 0], canto: [0, null, 4, 7, null, 4, 9, null, 7, null, 5, 9, null, 5, 12, null, 11, null, 7, 11, 14, null, 11, null, 12, 7, 4, null, 0, null, null, null] },
  { nombre: 'La molinera', base: 440, pulso: 0.16, bajo: [0, 0, 5, 7], canto: [0, 2, 3, null, 7, null, 7, 5, 3, null, 2, null, 0, null, -2, 0, 5, 7, 8, null, 12, null, 8, 7, 11, null, 7, null, 2, null, 0, null] },
  { nombre: 'Soltá la amarra', base: 349, pulso: 0.18, bajo: [0, 7, 5, 0], canto: [7, 7, 9, null, 7, null, 4, null, 2, 4, 7, null, 11, null, null, null, 9, 9, 12, null, 9, 7, 5, null, 4, 2, 4, null, 0, null, null, null] },
];
/** Metros a los que se la oye. */
export const SE_OYE = 26;

export class Orquesta {
  cual = 0;
  private paso = 0;
  private reloj = 0;
  get tonada(): Tonada { return TONADAS[this.cual]!; }
  cambiar(): void { this.cual = (this.cual + 1) % TONADAS.length; this.paso = this.reloj = 0; }
  actualizar(dt: number, lejos: number): void {
    const t = this.tonada;
    this.reloj -= dt;
    if (this.reloj > 0) return;
    this.reloj = Math.max(0, this.reloj + t.pulso);
    const k = this.paso++ % t.canto.length, n = t.canto[k], v = Math.max(0, 1 - lejos / SE_OYE) ** 1.5 * 0.05;
    // Dos veces cada una, y sigue la otra.
    if (this.paso >= t.canto.length * 2) this.cambiar();
    if (v < 0.001) return;
    const tono = (s: number, base = t.base) => base * 2 ** (s / 12);
    if (n !== null && n !== undefined) sonar({ tono: tono(n), dura: 0.42, onda: 'triangle', volumen: v });
    const bajo = t.bajo[Math.floor(k / 8)]!;
    if (k % 8 === 0) sonar({ tono: tono(bajo, t.base / 4), dura: 0.6, onda: 'triangle', volumen: v * 1.1 });
    else if (k % 8 === 3 || k % 8 === 6) for (const s of [bajo + 4, bajo + 7]) sonar({ tono: tono(s, t.base / 2), dura: 0.16, onda: 'triangle', volumen: v * 0.35 });
  }
}
