/** Altura a la que se dibuja la bruma (ver `cieloF` en render/shaders.ts): ahí flota el corcho. */
export const BRUMA = -6;

/** Cómo está la bruma para pescar. La cambia quien organiza algo especial, y vuelve sola a lo normal en cada mundo. */
export const aguas = {
  nivel: BRUMA,
  /** Cuánto más rápido pican. */
  prisa: 1,
  /** Lo que pasa esta noche: habilita las capturas que tienen ese `evento`. */
  evento: null as string | null,
  /** Lo que suman los encantamientos de la caña: cuántas veces más seguido pican y capturas que se descuentan de la espera por un tesoro. */
  atraccion: 1,
  suerte: 0,
  /** Cómo quedó la bruma con la gente: si volvió a dormir no hay mareas, y si viene de visita no lastima. */
  trato: null as 'dormir' | 'visita' | null,
};
export function calmar(): void { aguas.nivel = BRUMA; aguas.prisa = 1; aguas.evento = null; }
