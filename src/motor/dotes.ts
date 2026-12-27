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
/** Cambios por un rato, por ejemplo al tomar una poción. Quien los da los vuelve a sumar cada vez que algo cambia. */
export class Efectos {
  /** De 0 a 1: cuánto se ve en la oscuridad. */
  vista = 0;
  /** Multiplican. En 0, no se gasta el aire, no lastima caer o no quema la lava. */
  aire = 1;
  caida = 1;
  lava = 1;
  nado = 1;
  salto = 1;
  golpe = 1;
  pica = 1;
  cura = 1;
  /** El daño que se recibe. */
  aguante = 1;

  reiniciar(): void { Object.assign(this, new Efectos()); }
  /** De cada cosa queda lo más fuerte: dos iguales no se acumulan. */
  sumar(da: Partial<Efectos>): void {
    const base = new Efectos();
    for (const k of ['vista', 'aire', 'caida', 'lava', 'nado', 'salto', 'golpe', 'pica', 'cura', 'aguante'] as const) if (Math.abs((da[k] ?? base[k]) - base[k]) > Math.abs(this[k] - base[k])) this[k] = da[k]!;
  }
}
/** ¿Sale algo que pasa esa parte de las veces? */
export const sale = (parte: number, azar: () => number = Math.random): boolean => parte > 0 && azar() < parte;
