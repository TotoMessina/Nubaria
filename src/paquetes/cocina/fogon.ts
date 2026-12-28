import type { Vec3 } from '../../motor/tipos';
import { platoCon, type Plato } from './platos';

/** Segundos que tarda en estar, y segundos que espera después antes de quemarse. */
export const COCCION = 12, ESPERA = 40;
export interface Guardado { pos: Vec3; echado: string[]; reloj: number }

/** Lo que hay en la sartén de un hogar. No sabe nada de dibujo. */
export class Fogon {
  /** Ids de lo que se puso, en orden. */
  echado: string[] = [];
  reloj = 0;
  constructor(readonly pos: Vec3) {}

  get estado(): 'vacio' | 'crudo' | 'listo' | 'quemado' {
    return !this.echado.length ? 'vacio' : this.reloj < COCCION ? 'crudo' : this.reloj < COCCION + ESPERA ? 'listo' : 'quemado';
  }
  get plato(): Plato | null { return platoCon(this.echado); }
  get falta(): number { return Math.max(0, Math.ceil(COCCION - this.reloj)); }
  /** De 0 a 1, qué tan cerca está de quemarse lo que ya está listo. */
  get apuro(): number { return Math.max(0, Math.min(1, (this.reloj - COCCION) / ESPERA)); }

  /** Qué saldría si se agrega eso; null si no combina o ya es tarde. */
  daria(id: string): Plato | null { return this.estado === 'vacio' || this.estado === 'crudo' ? platoCon([...this.echado, id]) : null; }
  /** Cada cosa que se agrega vuelve a empezar la cocción. */
  echar(id: string): boolean {
    if (!this.daria(id)) return false;
    this.echado.push(id);
    this.reloj = 0;
    return true;
  }
  /** Devuelve true justo cuando queda listo o se quema. */
  avanzar(dt: number, { rapida, paciencia }: { rapida: number; paciencia: number } = { rapida: 1, paciencia: 1 }): boolean {
    if (!this.echado.length) return false;
    const antes = this.estado;
    this.reloj += antes === 'listo' ? dt / paciencia : dt * rapida;
    return this.estado !== antes;
  }
  /** Lo deja a punto de estar listo. */
  apurar(): boolean {
    if (this.estado !== 'crudo') return false;
    this.reloj = COCCION - 0.001;
    return true;
  }
  vaciar(): void { this.echado = []; this.reloj = 0; }
}
