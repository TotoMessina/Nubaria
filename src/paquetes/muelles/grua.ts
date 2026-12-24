import type { Vec3 } from '../../motor/tipos';
import { cuanto, CUPO, type Bote, type Carga } from '../botes/bote';

/** Metros a los que llega el brazo, y cuánto más abajo o arriba puede estar el bote. */
export const BRAZO = 2.4, DESNIVEL = 2.6;
/** Segundos de cada viaje del brazo, y cosas iguales que lleva de una vez. */
export const VUELTA = 1.6, PUNADO = 8;
/** Cosas que guarda la grúa. */
export const GUARDA = 300;
/** Segundos sin que llegue nada para que salga el bote, aunque no esté lleno. */
export const PACIENCIA = 30;
export interface Guardado { pos: Vec3; cosas: Carga }

export const sumar = (c: Carga, id: string, k: number): void => { const n = (c[id] ?? 0) + k; if (n > 0) c[id] = n; else delete c[id]; };
/** Hasta un puñado de lo primero que haya. */
const tomar = (c: Carga): { id: string; k: number } | null => { const id = Object.keys(c)[0]; if (!id) return null; const k = Math.min(PUNADO, c[id]!); sumar(c, id, -k); return { id, k }; };

/** Una grúa de muelle: pasa cosas entre lo que guarda y el bote que tenga al alcance. No sabe nada de dibujo ni de bloques. */
export class Grua {
  /** Lo que cuelga del gancho. */
  lleva: { id: string; k: number } | null = null;
  bote: Bote | null = null;
  /** Avance del viaje: 0 sobre la grúa, 0,5 sobre el bote. */
  ciclo = 0;
  private quieta = 0;
  /** El que ya se mandó a andar: no se lo vuelve a retener hasta que se vaya. */
  private despachado: Bote | null = null;

  constructor(readonly pos: Vec3, public descarga: boolean, readonly cosas: Carga = {}) {}

  get centro(): Vec3 { return [this.pos[0] + 0.5, this.pos[1] + 0.5, this.pos[2] + 0.5]; }
  /** Lo que tiene, contando lo que cuelga: así no se pierde al guardar. */
  get todo(): Carga { const c = { ...this.cosas }; if (this.lleva) sumar(c, this.lleva.id, this.lleva.k); return c; }
  meter(id: string, k: number): number {
    const n = Math.max(0, Math.min(k, GUARDA - cuanto(this.todo)));
    if (n) { sumar(this.cosas, id, n); this.quieta = 0; }
    return n;
  }
  /** Deja ir al bote sin esperar más. */
  despachar(): void { if (this.bote) this.soltar(this.bote); }
  cambiar(): void {
    this.descarga = !this.descarga;
    this.devolver();
    this.ciclo = this.quieta = 0;
    this.despachado = null;
  }

  private alcanza(b: Bote): boolean {
    const [x, y, z] = this.centro;
    return b.flota && Math.hypot(b.pos[0] - x, b.pos[2] - z) <= BRAZO && Math.abs(b.pos[1] - y) <= DESNIVEL;
  }
  private devolver(): void { if (this.lleva) sumar(this.cosas, this.lleva.id, this.lleva.k); this.lleva = null; }
  private soltar(b: Bote): void {
    this.despachado = b;
    this.quieta = 0;
    // Vacío, la corriente no se lo lleva: se lo empuja de vuelta para que lo carguen de nuevo.
    if (this.descarga) b.vuelve = b.enCanal && !cuanto(b.carga);
  }

  actualizar(dt: number, botes: Iterable<Bote>): void {
    const cerca = [...botes].filter((b) => this.alcanza(b));
    if (this.despachado && !cerca.includes(this.despachado)) this.despachado = null;
    const sirve = (b: Bote) => b !== this.despachado && (!this.descarga || cuanto(b.carga) > 0 || (b === this.bote && !!this.lleva));
    if (!this.bote || !cerca.includes(this.bote) || !sirve(this.bote)) {
      this.bote = cerca.find(sirve) ?? null;
      this.quieta = 0;
    }
    const b = this.bote;
    if (b) { b.amarrado = true; if (!this.descarga) b.vuelve = false; }
    if (this.descarga) this.descargar(b, dt); else this.cargar(b, dt);
  }

  private cargar(b: Bote | null, dt: number): void {
    if (this.ciclo === 0) {
      if (!b) return;
      const lugar = CUPO - cuanto(b.carga);
      this.quieta += dt;
      if (lugar <= 0 || (this.quieta >= PACIENCIA && cuanto(b.carga))) return this.soltar(b);
      this.lleva = tomar(this.cosas);
      if (!this.lleva) return;
      this.quieta = 0;
    }
    const antes = this.ciclo;
    this.ciclo += dt / VUELTA;
    if (antes < 0.5 && this.ciclo >= 0.5 && this.lleva) {
      if (b) {
        const n = Math.min(this.lleva.k, CUPO - cuanto(b.carga));
        if (n > 0) sumar(b.carga, this.lleva.id, n);
        this.lleva = this.lleva.k > n ? { id: this.lleva.id, k: this.lleva.k - n } : null;
      }
    }
    if (this.ciclo >= 1) { this.devolver(); this.ciclo = 0; }
  }
  private descargar(b: Bote | null, dt: number): void {
    if (this.ciclo === 0 && (!b || cuanto(this.cosas) + PUNADO > GUARDA)) return;
    const antes = this.ciclo;
    this.ciclo += dt / VUELTA;
    if (antes < 0.5 && this.ciclo >= 0.5 && b) { this.lleva = tomar(b.carga); if (!cuanto(b.carga)) this.soltar(b); }
    if (this.ciclo >= 1) { this.devolver(); this.ciclo = 0; }
  }
}
