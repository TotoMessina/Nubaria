import type { MapaEventos } from './tipos';

type Oyente<T> = (dato: T) => void;

export class Eventos {
  /** Con el paquete que escucha, para no molestar a los que duermen. */
  private oyentes = new Map<keyof MapaEventos, Map<Oyente<never>, string>>();
  /** De qué paquete es lo que se anota ahora. */
  quien = '';

  constructor(private dormidos: ReadonlySet<string> = new Set()) {}

  /** Devuelve una función para dejar de escuchar. */
  on<K extends keyof MapaEventos>(tipo: K, f: Oyente<MapaEventos[K]>): () => void {
    let s = this.oyentes.get(tipo);
    if (!s) this.oyentes.set(tipo, (s = new Map()));
    s.set(f as Oyente<never>, this.quien);
    return () => s.delete(f as Oyente<never>);
  }

  emitir<K extends keyof MapaEventos>(tipo: K, dato: MapaEventos[K]): void {
    this.oyentes.get(tipo)?.forEach((de, f) => { if (!this.dormidos.has(de)) (f as Oyente<MapaEventos[K]>)(dato); });
  }
}
