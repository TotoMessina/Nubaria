import type { MapaEventos } from './tipos';

type Oyente<T> = (dato: T) => void;

export class Eventos {
  private oyentes = new Map<keyof MapaEventos, Set<Oyente<never>>>();

  /** Devuelve una función para dejar de escuchar. */
  on<K extends keyof MapaEventos>(tipo: K, f: Oyente<MapaEventos[K]>): () => void {
    let s = this.oyentes.get(tipo);
    if (!s) this.oyentes.set(tipo, (s = new Set()));
    s.add(f as Oyente<never>);
    return () => s.delete(f as Oyente<never>);
  }

  emitir<K extends keyof MapaEventos>(tipo: K, dato: MapaEventos[K]): void {
    this.oyentes.get(tipo)?.forEach((f) => (f as Oyente<MapaEventos[K]>)(dato));
  }
}
