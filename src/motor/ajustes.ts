/** Un número que elige quien juega y queda guardado en el navegador. */
export class Ajuste {
  private actual: number;

  constructor(private clave: string, readonly inicial: number, readonly min: number, readonly max: number) {
    let g: string | null = null;
    try { g = localStorage.getItem(clave); } catch { /* sin almacenamiento */ }
    this.actual = this.limitar(g === null || g === '' ? NaN : Number(g));
  }
  get valor(): number { return this.actual; }
  set valor(v: number) {
    this.actual = this.limitar(v);
    try { localStorage.setItem(this.clave, String(this.actual)); } catch { /* vale sólo por ahora */ }
  }
  /** Para los ajustes de sí o no, que van de 0 a 1. */
  get activo(): boolean { return this.actual > 0; }
  private limitar(v: number): number { return Number.isFinite(v) ? Math.max(this.min, Math.min(this.max, v)) : this.inicial; }
}
