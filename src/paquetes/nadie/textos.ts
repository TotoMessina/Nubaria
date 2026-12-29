/** Lo que se dice en el tramo final de los hilos negros. A Nadie no se le dice «él» ni «ella»: ni siquiera tiene nombre. */
export const CUENTA = (n: number): string[] => [
  `Le mostrás ${n === 1 ? 'el hilo negro' : `los ${n} hilos negros`}. Retal los anuda por las puntas, y el nudo se mueve solo: tira para un lado.`,
  '«Mirá vos. Era uno solo, larguísimo, cortado en pedazos. Y la otra punta la tiene alguien. Está acá nomás. En La Costura. En mi propia casa.»',
  '«Quien descose así, sin romper la tela, sabe coser. Andá con cuidado. Y si podés, preguntale por qué.»',
];
export const SIN_LUGAR = '«Tira para todos lados a la vez. Está todo tan construido que no encuentra dónde asomarse. Dejá un claro parejo por acá, y probamos de nuevo.»';
export const VISTE = ['Alguien de capucha, de espaldas, descose el borde del camino. Puntada por puntada, con una paciencia enorme.', 'El nudo que traés en la mano pega un tirón. La capucha se da vuelta. Abajo hay una cara de tela, cosida a los apurones, con dos puntadas negras por ojos.', '«¿Quién te mandó?», dice. «No. No me digas. Nadie. Qué casualidad.»'] as const;
export const ACORRALADO = ['El camino se termina en un agujero. No en el suelo: en el aire. Tiene los bordes descosidos, y del otro lado se ve el revés del mundo, lleno de nudos.', '«Hasta acá», dice la capucha, y saca una aguja larga como un brazo. «No quiero lastimarte. Quiero que me dejes terminar de no terminar.»'] as const;
/** Lo que se le escapa al perder cada ronda. */
export const PIERDE = [
  '«¡No lo cortes! Un tren que nunca llega todavía puede parar en cualquier lado. ¡Hasta donde estoy yo!»',
  '«Un estandarte en pedazos tiene lugar para un paño más. ¿Entendés? ¡Lo que no se termina, no se cierra!»',
  '«Un cuento sin principio puede empezar con cualquiera. Conmigo, por ejemplo.» La aguja se le cae de la mano.',
] as const;
export const TREGUA = (cerezo: boolean): string[] => [
  'Baja las manos. La capucha se le corre, y es eso: un retazo, con los cuatro bordes deshilachados.',
  '«La noche de la bruma ella cosió todo lo que pudo. Yo estaba al final de la pila, y se le terminó el hilo. Quedé del otro lado, mirando el revés. Desde ahí se ven todos los nudos, ¿sabías?»',
  `«El nombre se me fue soltando de a una letra. Por eso, si preguntan quién fue, digo la verdad: Nadie. Hay un traje en una percha que se llama igual. No somos parientes.»${cerezo ? ' Se queda un rato en silencio. «Esa quinta taza, en el valle. Todavía estaba tibia.»' : ''}`,
  '«No quería romper nada. Quería que me quedara un lugar.»',
];
export const PREGUNTA = ['El agujero respira despacio atrás de los dos. Alcanza el hilo para una sola costura.', '«Con las hebras claras me podés coser al mundo. O me voy para mi lado, cerrás, y no descoso más. Las dos me sirven. Bueno. Una me sirve más.»', 'Ninguna toca lo que construiste. Si cerrás, más adelante podés volver a abrir.'] as const;

/** Los nombres que se le pueden dar. */
export const NOMBRES = [
  { nombre: 'Ojal', dice: '«Ojal. Un agujero al que alguien le hizo un borde lindo.» Se toca el pecho. «Sí. Eso soy.»' },
  { nombre: 'Hilván', dice: '«Hilván. La primera puntada, la que todavía se anima a cambiar de idea.» Lo dice tres veces, para que no se le suelte.' },
  { nombre: 'Pespunte', dice: '«Pespunte. La que vuelve un paso para atrás antes de seguir. Por eso no se suelta.» Se ríe. Suena a tela nueva.' },
] as const;
export const COSIDO = (n: string): string[] => ['La última puntada entra sin hacer fuerza. El agujero se cierra, y donde estaba queda una costura de todos los colores.', `Los bordes de ${n} ya no se deshilachan. Hay un pedacito de cada dominio prendido en su abrigo, y ninguno combina.`, '«Pesa», dice, y se mira los pies en el suelo. «Tener lugar pesa. Qué lindo.»'];
export const AFUERA = ['Desde el borde, te mira una vez más. «Es justo. Gracias por escuchar hasta el final. Eso no lo hace nadie. Lo digo con conocimiento.»', 'Cruza. Del otro lado te sostiene la tela para que cosas mejor.', 'Ajustás la última puntada, y el hilo negro que queda se vuelve gris, y después no se ve. En el suelo quedó una tijera. Tiene filo de un solo lado, como si le hubiera dado pena.'] as const;

/** Lo que cuenta cada día quien quedó cosido, y lo que trae. */
export const DIARIO = [
  'Hoy arreglé una puerta que chillaba. No era la puerta: era el piso, que estaba celoso.',
  'Fui a pedir perdón a la estación. Me dieron un boleto. No dice adónde. Me pareció un detalle finísimo.',
  'Encontré esto abajo de una costura vieja. La gente no sabe todo lo que se le cae entre dos mundos.',
  'Me preguntaron cómo me llamo y contesté enseguida. ¡Enseguida!',
  'Llueve distinto de este lado. Del revés, la lluvia sube.',
  'Cosí un botón. El botón no hacía falta. Lo cosí igual.',
] as const;
export const RETAL_COSIDO = (n: string): string => `«${n}, ¿eh? Pasó por acá, y me corrigió una puntada. Tenía razón, y no se lo voy a perdonar. El domingo viene a comer.»`;
export const RETAL_AFUERA = '«Así que era un retazo. Como yo.» Se queda mirando el nudo, que ya no tira. «A mí me cosieron primero. Es pura suerte, ¿sabés? El orden de la pila.»';
export const OREJA = ['Apoyás la oreja en la costura. Del otro lado alguien tararea, bajito, y desafina en el mismo lugar cada vez.', 'El tarareo se corta. «¿Hola?», pregunta la tela.'] as const;
/** En la asamblea de la Costurera. */
export const ANTE_ELLA = (n: string): string[] => ['«Me pidió perdón ella. A mí. Y yo tenía preparado un discurso.»', `«Dice que me buscó toda la noche con la mano, en el fondo de la pila, y que no me encontró. Después me preguntó cómo me llamo.» ${n} mira la aguja gigante. «Hagas lo que hagas, ya tengo adónde volver.»`];
export const ELLA_DICE: Readonly<Record<'cosido' | 'afuera', string>> = {
  cosido: '«Y me trajiste el retazo que me faltaba. Creí que se lo había comido la bruma. Dejame mirarlo un poco más, y después hablamos de lo otro.»',
  afuera: '«Me faltó un retazo, esa noche. Todavía lo busco con la mano. Si sabés dónde está, no me digas que está mal. Decime que tiene quien lo escuche.»',
};
