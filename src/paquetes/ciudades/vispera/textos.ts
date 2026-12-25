/** Las seis ciudades, en el orden en que pasaron las cosas. La letra que guarda cada una forma el nombre. */
export const ORDEN = ['prisma', 'volcan', 'cerezos', 'escarcha', 'bosque', 'hongos'] as const;
export type Tierra = (typeof ORDEN)[number];
/** Los tres reclamos: quién con quién. */
export const PARES: readonly (readonly [Tierra, Tierra])[] = [['escarcha', 'cerezos'], ['prisma', 'volcan'], ['bosque', 'hongos']];

export interface Pieza { letra: string; ciudad: string; /** Cómo se la nombra al ordenar. */ que: string; texto: string }
export const PIEZAS: Record<Tierra, Pieza> = {
  prisma: { letra: 'S', ciudad: 'el observatorio', que: 'Alguien calcula que la bruma va a subir', texto: 'La cuenta estaba hecha tres años antes, y las cartas, escritas. No salió ninguna. En el margen de la última hay un faro chiquito, y al lado una S.' },
  volcan: { letra: 'E', ciudad: 'la fragua', que: 'La fragua entrega cinco llaves', texto: 'Cinco llaves para apagar cinco faros, al triple del precio y sin preguntar. El recibo está firmado con un faro chiquito, y al lado una E.' },
  cerezos: { letra: 'R', ciudad: 'la ciudad de los nombres', que: 'Llega alguien que pide ser el primer nombre', texto: 'Llegó la víspera, con las llaves en el cinturón. «Mañana sí. Empiecen por mí». Lo escribieron y lo borraron. Atrás de la tablilla quedaron un faro chiquito y una R.' },
  escarcha: { letra: 'E', ciudad: 'la ciudad del fuego', que: 'Las cinco llamas se van al norte', texto: 'Cinco salieron a buscar calor y volvieron con las llamas de los faros. Esa noche se apagaron las luces. En el bronce de la lente rajada hay un faro chiquito, y al lado una E.' },
  bosque: { letra: 'N', ciudad: 'las copas', que: 'Cortan la raíz que bebía la bruma', texto: 'La bruma ya llegaba a las ramas bajas. Cortaron la raíz mayor para que la isla subiera, y nadie más la bebió. Al lado del nudo, bajo la corteza, hay un faro chiquito y una N.' },
  hongos: { letra: 'A', ciudad: 'la ciudad que escucha', que: 'Tapan el pozo donde la bruma dormía', texto: 'Rugía toda la noche, buscando dónde dormir, y taparon el pozo con cera. No pudo volver a bajar. En la cera hay apretado un sello: un faro chiquito, y una A.' },
};
export const NOMBRE = ORDEN.map((t) => PIEZAS[t].letra).join('');

/** Los pedazos, dados vuelta, eran una sola carta. */
export const CARTA: readonly string[] = [
  '«Me llamo Serena y cuido los cinco faros. En el norte hay cien chicos que no pasan de este invierno, y yo tengo cinco llamas. Los del observatorio me mostraron la cuenta: si las apago, la bruma sube. Pero mientras la raíz beba y el pozo esté abierto, hay tiempo. Una noche. Quizás dos».',
  '«Presto el fuego hoy y lo vuelvo a encender mañana. Mandé hacer las llaves y pagué para que no preguntaran, porque me daba vergüenza contestar. A cada ciudad le dejo un pedazo de esta carta. Júntenlos y van a entender. Sobre todo: no corten la raíz y no tapen el pozo».',
  '«Por las dudas, que me anoten primera. Mi ayudante Ormo tiene nueve años y duerme. No lo despierten: déjenle la lámpara cerca».',
];
/** Nadie juntó los pedazos: cada una encontró el suyo y lo escondió. */
export const MORALEJA = 'Seis ciudades, seis pedazos, y noventa años. Cada una leyó el suyo, no lo entendió y lo escondió de las demás. Por eso subió la bruma.';

export interface Reclamo {
  /** Lo que se dicen, primero una y después la otra. */
  dicen: readonly [string, string];
  /** Lo que se puede poner en la mesa. `da` es a quién le da la razón: 0 a la primera, 1 a la segunda, y 2 a las dos. */
  pruebas: readonly { texto: string; da: 0 | 1 | 2; sigue: readonly string[] }[];
}
export const RECLAMOS: readonly Reclamo[] = [
  {
    dicen: ['«Teníamos chicos que se congelaban. Los faros estaban abiertos, y adentro alguien nos puso las llamas en las manos. No robamos nada».', '«Cuarenta y un nombres, la primera noche. Los digo todos los días. Ese calor lo pagó gente que tiene cara, y yo la tengo anotada».'],
    pruebas: [
      { texto: 'La tablilla que borraron en los cerezos', da: 0, sigue: ['Se hace un silencio. Sabían desde la víspera, y borraron el aviso. La enviada de los cerezos dobla su lista y no vuelve a hablar.', 'La del norte respira, aliviada. No es lo mismo que estar en paz.'] },
      { texto: 'La primera piedra de Escarcha: «Enterramos a tres»', da: 2, sigue: ['«¿Tres? ¿Cómo se llamaban?», pregunta la de los cerezos, y saca el pincel. Nadie se los había preguntado nunca.', 'La del norte los dice despacio. Quedan escritos en la misma hoja que los otros cuarenta y uno. Después comparten la manta.'] },
      { texto: 'La quinta piedra de Escarcha, la de abajo del sillón', da: 1, sigue: ['«Salvamos a nuestros hijos. No sabemos a cuántos ajenos ahogamos». Leído en voz alta, pesa el doble.', 'La de los cerezos asiente. La del norte se pone de pie, saluda y se sienta más lejos.'] },
    ],
  },
  {
    dicen: ['«Nosotros hacemos cuentas. Las llaves las hicieron ustedes, y ni siquiera preguntaron para qué».', '«Ustedes lo sabían con tres años de tiempo. Nosotros nos enteramos cuando ya estaba oscuro».'],
    pruebas: [
      { texto: 'El recibo de las cinco llaves', da: 0, sigue: ['«Pagan el triple si no se pregunta para qué». La de la fragua se mira las manos.', 'La del observatorio dice que lo sospechaba. Lo dice con una media sonrisa que no le hace bien a nadie.'] },
      { texto: 'El cajón con las cartas sin mandar', da: 1, sigue: ['Cuarenta y dos cartas, con la fecha a la vista. La de la fragua las cuenta en voz alta, una por una.', 'La del observatorio no discute el número. Es la primera vez que no discute un número.'] },
      { texto: 'La lente del faro, con la marca de los astros', da: 2, sigue: ['Las dos se inclinan al mismo tiempo. El vidrio lo pulieron unas y el aro lo fundieron otras. Encajan sin una sola luz en el medio.', '«Los faros los hicimos juntas», dice alguna de las dos. No se sabe cuál, porque la otra estaba por decir lo mismo.'] },
    ],
  },
  {
    dicen: ['«Nosotros cortamos una raíz, y lo lloramos cada día. Ustedes oyeron golpear noventa años y no abrieron».', '«Si el árbol hubiera seguido bebiendo, no habría habido nada que tapar. Con ese ruido no dormía nadie».'],
    pruebas: [
      { texto: 'La hoja pegada en la cera del pozo', da: 0, sigue: ['«Golpea para volver a su casa. No le contesten». La enviada de los hongos la escucha con los ojos cerrados.', 'La del bosque dice «pobrecita», y no aclara de quién habla.'] },
      { texto: 'El serrucho que quedó clavado en la raíz', da: 1, sigue: ['Todavía tiene savia seca entre los dientes. La del bosque lo reconoce antes de que termines de sacarlo.', 'La de los hongos corre su silla unos centímetros. No parece mucho, pero se nota.'] },
      { texto: 'El nudo donde se oye agua muy abajo', da: 2, sigue: ['«A ver, hacé el ruido», pide la de los hongos. La del bosque lo imita con los nudillos: tres, una pausa, y uno.', '«Ése es nuestro pozo». La raíz bajaba hasta ahí. Una bebía y el otro dormía, al lado, toda la vida. Se quedan hablando hasta tarde.'] },
    ],
  },
];

/** Cómo llega cada una, según cómo terminó la historia de su ciudad. */
export const LLEGAN: Record<Tierra, Record<string, string>> = {
  escarcha: { contar: 'En casa lo saben todos. Me despidieron en la muralla, en silencio, con una vianda enorme.', guardar: 'Dije que venía a comprar lana. En casa todavía no lo saben. Vos sí, y con eso me alcanzó para venir.' },
  bosque: { injerto: 'La raíz agarró. Le conté al Abuelo que venía, y movió una rama. O fue el viento.', semilla: 'El brote ya tiene cuatro hojas. Le prometí que iba a volver con buenas noticias.' },
  hongos: { abrir: 'Hace días que duermo bien. Así que si me ves de mal humor, es de verdad.', contestar: 'Dejé a mi hija a cargo del tambor. Tres, pausa, y uno. Si se olvida, lo voy a sentir desde acá.' },
  prisma: { cartas: 'Recibimos cuarenta respuestas. Dos son insultos. Las contesté igual, con letra clara.', calcular: 'Las cartas siguen en el cajón. Pero vine yo, que es otra manera de mandarlas.' },
  volcan: { fundir: 'El molde ya no existe. Me traje un pedacito, para no hacerme la distraída.', grabar: 'Antes de salir pregunté para qué era el viaje. Es la regla nueva. Me gustó la respuesta.' },
  cerezos: { encender: 'Soltamos su farol sin saber el nombre. Ahora sé cómo se dice. Vine practicando todo el camino.', contar: 'La gente que pasa deja pistas en la entrada. Ninguna decía Serena. Qué lindo que era eso.' },
};
/** Lo que dice cada una en su propia ciudad, después de la mesa: si quedó en paz, si le dieron la razón o si no. */
export const DESPUES: Record<Tierra, readonly [paz: string, razon: string, dolida: string]> = {
  escarcha: ['De los cerezos nos mandaron tres faroles. Uno por cada nombre. Los prendimos en la nieve.', 'Me diste la razón, sí. Pero no me saco de la cabeza la cara de la de los cerezos.', 'Volví callada. En la mesa se dijo la verdad, y la verdad raspa.'],
  cerezos: ['Llegó una carta del norte. Mal escrita y preciosa. Nos invitan a pasar el invierno.', 'La lista estaba bien. Siempre estuvo bien. Igual, con el norte no nos hablamos.', 'Nos lo merecíamos. Pero duele que lo sepan todos.'],
  prisma: ['La fragua nos hizo un aro nuevo para el telescopio. Encajó al primer intento.', 'La cuenta me dio la razón, y vos también. No sé por qué duermo peor.', 'Cuarenta y dos cartas. No hace falta que me lo recuerde nadie más.'],
  volcan: ['Los del observatorio nos preguntan antes de pedir, y nosotros antes de hacer. Se tarda una eternidad. Es hermoso.', 'Contamos las cartas en voz alta. Me gustó más de lo que debería.', '«No se preguntó». Lo tengo escrito arriba del yunque, desde que volví.'],
  bosque: ['Vinieron de los hongos a escuchar al Abuelo. Se quedaron dormidos todos, apoyados en el tronco.', 'Nos diste la razón, y al Abuelo le dio igual. Los árboles son así.', 'Quemé el serrucho. Tarde, ya sé.'],
  hongos: ['Los del bosque nos enseñaron a silbarle a la raíz. Ella contesta. Bueno, creemos que es ella.', 'La razón hace menos ruido de lo que esperaba.', 'Noventa años sin abrir. No hay tambor que tape eso.'],
};
