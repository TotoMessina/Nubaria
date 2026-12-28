import type { Juego } from '../../motor/juego';
import type { Golpeable, Vec3 } from '../../motor/tipos';

/** Cómo está la tecla del poder en este cuadro. */
export interface Tecla { pide: boolean; /** Recién apretada. */ baja: boolean; /** Recién soltada. */ sube: boolean; /** Salto recién apretado. */ salta: boolean; /** Se puede usar un poder: ni montado, ni nadando, ni volando en creativo. */ libre: boolean }
/** Lo que cada rol le pide al resto. */
export interface Ayuda {
  /** Avisa solo si no alcanza. En modo creativo, siempre alcanza. */
  gastar(n: number): boolean;
  /** Lo hecho, para la prueba y los niveles. Con `practica`, sólo para los niveles. */
  usar(n: number, practica?: boolean): void;
  /** Lo que junta para el máximo. */
  cargar(n: number): void;
  /** Un aviso que no se repite enseguida. */
  avisar(texto: string): void;
  /** Quedó sin energía a mitad de camino. */
  agotar(): void;
  readonly nivel: number;
  /** Todavía lo tiene prestado. */
  readonly probando: boolean;
}
/** Lo que hace un rol con la tecla. */
export interface Poder {
  actualizar(j: Juego, dt: number, t: Tecla): void;
  /** Mientras está en eso, la energía no vuelve ni se abre ninguna charla. */
  readonly ocupado: boolean;
  /** Se cambió de rol, de mundo o de traje. */
  cortar(j: Juego): void;
  /** El poder máximo. Devuelve false si ahora no tiene sentido usarlo. */
  maximo?(j: Juego): boolean;
  /** Segundos que le quedan al máximo. */
  readonly furia?: number;
  /** Lo que deja pasar de un golpe, en medios corazones. `empuje` es la dirección en que venía. */
  guardia?(j: Juego, dano: number, empuje?: Vec3): number;
  /** Placas o esquirlas que tiene encima. */
  readonly cuenta?: { hay: number; tope: number };
}
export const metros = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Sólo lo que ataca: los poderes no lastiman animales, gente ni cosas. */
export const enemigos = (vivos: Iterable<Golpeable>, centro: Readonly<Vec3>, radio: number): Golpeable[] =>
  [...vivos].filter((g) => g.hostil && g.radio > 0 && metros(g.centro(), centro) - g.radio <= radio).sort((a, b) => metros(a.centro(), centro) - metros(b.centro(), centro));
