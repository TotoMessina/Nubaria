/** Lo que quien juega hace mejor que al empezar. El motor y los paquetes lo leen; alguien, como el árbol de habilidades, lo cambia. */
export class Dotes {
  /** Multiplican: 1 es lo de siempre. */
  paso = 1;
  salto = 1;
  nado = 1;
  /** Lo que se baja al planear. */
  planeo = 1;
  /** El daño al caer. */
  caida = 1;
  pica = 1;
  /** Qué tan rápido vuelve la vida sola. */
  cura = 1;
  aprende = 1;
  /** Cada cuánto pican los peces. */
  pesca = 1;
  /** Se suman: bloques más lejos que se llega con la mano, y medios corazones de más al comer. */
  alcance = 0;
  comida = 0;
  /** Probabilidades, de 0 a 1: no gastar la herramienta, pegar el doble, esquivar, cosechar uno más y sacar un mineral más. */
  cuida = 0;
  certero = 0;
  esquiva = 0;
  cosecha = 0;
  veta = 0;
  /** Al sacar un mineral salen también los iguales que están pegados. */
  vetaEntera = false;
  /** Segundos entre las veces que un golpe final deja con un corazón en vez de vencer; 0 si no pasa. */
  segundoAire = 0;

  reiniciar(): void { Object.assign(this, new Dotes()); }
}
/** ¿Sale algo que pasa esa parte de las veces? */
export const sale = (parte: number, azar: () => number = Math.random): boolean => parte > 0 && azar() < parte;
