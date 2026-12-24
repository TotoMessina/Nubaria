import type { Bloque } from '../motor/tipos';

export const $ = (id: string) => document.getElementById(id)!;

export function nodo<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = clase;
  e.append(...hijos);
  return e;
}

/** Cómo se agrupan las cosas en la mochila y en el buscador. */
export const CLASES = ['Herramientas', 'Bloques', 'Comida y semillas', 'Materiales'] as const;
export const clase = (b: Bloque): (typeof CLASES)[number] => (b.herramienta || b.utensilio || b.equipo ? 'Herramientas' : b.enMano ? 'Comida y semillas' : b.colocable ? 'Bloques' : 'Materiales');
