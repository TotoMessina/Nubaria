import { Ajuste } from '../motor/ajustes';

/** Mostrar siempre todos los indicadores, como antes. */
export const todoALaVista = new Ajuste('nubaria-indicadores', 0, 0, 1);
/** Milisegundos que queda a la vista lo que acaba de cambiar. */
export const QUEDA = 7000;

/** Lo que no hace falta mirar todo el tiempo: se asoma cuando cambia y después se va. */
export class Discretos {
  private vistos = new Map<string, { valor: string; hasta: number }>();
  /** ¿Se muestra? La primera vez sólo se anota cuánto era. */
  ver(id: string, valor: string, ahora: number): boolean {
    const v = this.vistos.get(id);
    if (!v) this.vistos.set(id, { valor, hasta: 0 });
    else if (v.valor !== valor) { v.valor = valor; v.hasta = ahora + QUEDA; }
    return (v?.hasta ?? 0) > ahora;
  }
  /** Cuándo se va lo próximo, para volver a dibujar; 0 si no hay nada asomado. */
  proximo(ahora: number): number {
    let p = 0;
    for (const { hasta } of this.vistos.values()) if (hasta > ahora && (!p || hasta < p)) p = hasta;
    return p;
  }
  limpiar(): void { this.vistos.clear(); }
}
