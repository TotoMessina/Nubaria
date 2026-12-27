import { sonar } from '../../motor/sonido';
import { canciones, pifia } from './reglas';

/** Una canción: semitonos desde la nota base, de a medio tiempo; null es silencio. Debajo, los bajos de cada compás de ocho. */
interface Cancion { nombre: string; base: number; pulso: number; canto: readonly (number | null)[]; bajo: readonly number[] }
const _ = null;
export const CANCIONES: readonly Cancion[] = [
  { nombre: 'Tres nubes', base: 262, pulso: 0.27, bajo: [0, 5, 7, 0], canto: [0, _, 4, _, 7, _, 4, _, 5, _, 9, _, 5, _, 9, _, 7, _, 11, _, 7, _, 2, _, 4, _, 2, _, 0, _, _, _] },
  { nombre: 'La siesta del ciervo', base: 294, pulso: 0.25, bajo: [0, 9, 5, 7], canto: [7, _, 4, 5, 7, _, 12, _, 9, _, 7, 5, 4, _, _, _, 5, 7, 9, _, 5, _, 4, 2, 4, _, 2, _, -1, _, 2, _] },
  { nombre: 'Farol en la niebla', base: 330, pulso: 0.23, bajo: [0, 8, 3, 10], canto: [0, 3, 7, _, 10, 7, 3, _, 8, _, 7, 3, 0, _, 3, _, 7, 10, 15, _, 14, 10, 7, _, 10, 8, 7, 5, 2, _, 5, _] },
  { nombre: 'Donde termina el viento', base: 294, pulso: 0.18, bajo: [0, 7, 9, 5], canto: [0, 4, 7, 12, 11, 7, 4, 7, 2, 7, 11, 14, 12, 11, 7, 11, 9, 12, 16, 12, 14, 12, 9, 7, 5, 9, 12, 17, 16, 14, 12, 11] },
];
/** Cada cuántas notas se fija si hay alguien escuchando. */
const ESCUCHAN = 20;

/** Lo que suena cuando toca quien juega: mejor cuanto más practicó. */
export class Musico {
  private cual = -1;
  private paso = 0;
  private reloj = 0;
  private notas = 0;
  get nombre(): string { return CANCIONES[this.cual]?.nombre ?? ''; }
  /** Empieza otra, de las que se sabe. */
  empezar(nivel: number): void { this.cual = (this.cual + 1) % canciones(nivel); this.paso = this.reloj = this.notas = 0; }
  /** Devuelve true cada tanto, cuando ya se la escuchó un rato. */
  tocar(nivel: number, dt: number): boolean {
    if (this.cual < 0) this.empezar(nivel);
    if ((this.reloj -= dt) > 0) return false;
    const c = CANCIONES[this.cual]!, k = this.paso++, n = c.canto[k]!, mal = pifia(nivel), falla = Math.random() < mal;
    // Quien recién empieza también se traba.
    this.reloj = c.pulso * (1 + mal * 0.5) * (falla && Math.random() < 0.4 ? 1.8 : 1);
    if (n !== null) sonar({ tono: c.base * 2 ** ((n + (falla ? (Math.random() < 0.5 ? 1 : -1) : 0)) / 12), dura: 0.55, onda: 'triangle', volumen: 0.09 });
    if (k % 8 === 0) sonar({ tono: (c.base / 2) * 2 ** (c.bajo[k >> 3]! / 12), dura: 0.9, onda: 'triangle', volumen: 0.075 });
    // El acompañamiento llega cuando la mano ya sabe.
    if (nivel >= 3 && k % 8 === 4) for (const s of [4, 7]) sonar({ tono: (c.base / 2) * 2 ** ((c.bajo[k >> 3]! + s) / 12), dura: 0.4, onda: 'triangle', volumen: 0.03 });
    if (this.paso >= c.canto.length) this.empezarSiguiente(nivel);
    return ++this.notas % ESCUCHAN === 0;
  }
  private vuelta = 0;
  /** Dos vueltas de cada una. */
  private empezarSiguiente(nivel: number): void { this.paso = 0; if (++this.vuelta % 2 === 0) this.cual = (this.cual + 1) % canciones(nivel); }
}
