/** Lo que pasa alrededor de quien sube. */
export interface Aire {
  /** Metros sobre el llano. */
  alto: number;
  noche: boolean;
  /** De 0 a 1: cuánto llueve o nieva. */
  cae: number;
  invierno: boolean;
  /** Tiene algo encima que lo cubre. */
  techo: boolean;
  /** Hay fuego cerca, o lleva un farol cálido. */
  fuego: boolean;
  /** De 0 a 1: cuánto frena lo que lleva puesto. */
  abrigo: number;
}
/** Desde qué altura hace frío, y dónde ya no hace más. */
export const HIELA = 12, HELADO = 26;
/** Segundos hasta congelarse, de día y sin abrigo, al empezar la altura y en lo más alto. */
const LENTO = 110, RAPIDO = 65;
/** Segundos en entrar en calor junto al fuego, bajando, o solo por moverse. */
const FUEGO = 9, ABAJO = 25, SOLO = 260;
/** Segundos entre cada daño, y la vida que siempre deja, en medios corazones. */
export const DUELE = 5, DEJA = 2;
/** Lo que aporta cada prenda. */
export const ABRIGA: Record<string, number> = { 'altura:gorro': 0.25, 'altura:abrigo': 0.4, 'altura:botas': 0.2 };

/** Cuánto cambia por segundo. */
export function cambia(a: Aire): number {
  if (a.fuego) return -1 / FUEGO;
  if (a.alto < HIELA) return -1 / ABAJO;
  const t = Math.min(1, (a.alto - HIELA) / (HELADO - HIELA)), base = 1 / (LENTO + (RAPIDO - LENTO) * t);
  return base * (a.noche ? 1.6 : 1) * (1 + a.cae * 0.5) * (a.invierno ? 1.25 : 1) * (a.techo ? 0.35 : 1) * (1 - a.abrigo) - 1 / SOLO;
}

export class Frio {
  /** De 0 a 1. */
  nivel = 0;
  private reloj = 0;
  /** Devuelve 'avisa' al empezar a tiritar y 'duele' cada vez que hay que sacar vida. */
  actualizar(a: Aire, dt: number): 'avisa' | 'duele' | null {
    const antes = this.nivel;
    this.nivel = Math.max(0, Math.min(1, antes + cambia(a) * dt));
    if (this.nivel < 1) { this.reloj = 0; return antes < 0.5 && this.nivel >= 0.5 ? 'avisa' : null; }
    if ((this.reloj -= dt) > 0) return null;
    this.reloj = DUELE;
    return 'duele';
  }
}
