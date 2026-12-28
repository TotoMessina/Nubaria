import type { Cual } from '../cosido/dominios';
import type { Final } from './reglas';

/** Lo que cuenta Retal cuando se le pregunta. */
export const RELATO: readonly string[] = [
  '«Antes había muchos mundos, cada uno en lo suyo. Llegó la bruma y se los empezó a comer de a bocados. Ella fue juntando lo que quedaba, y lo cosió a los apurones, con el hilo que tenía a mano.»',
  '«Le dicen la Costurera. Yo soy lo que le sobró: el primer retazo. Por eso no mando en nada. Sé dónde va cada cosa, nomás.»',
  '«Hace mucho que sostiene el nudo, del otro lado. Si querés que vuelva, hay que llamarla con una hebra de cada dominio. Dadas, no arrancadas. Y con los cinco faros prendidos, para que la bruma no se cuele mientras ella no mira.»',
];
/** Lo que dice cada señor al dar su hebra. */
export const HEBRA: Readonly<Partial<Record<Cual, string>>> = {
  corona: 'Es del primer estandarte del reino. Lo bordaron tres hermanas que no se hablaban. Llevala con la frente alta.',
  voltaje: 'Filamento de la primera lámpara de Voltaje. Ya no alumbra. Lo guardábamos por motivos que no pudimos calcular.',
  canon: 'De la gorra del guarda que esperó el primer tren. Todavía huele a carbón y a paciencia.',
  selva: 'La hiló una araña grande como vos. Le dije para qué era, y no te comió. Tomalo como un sí.',
  noche: 'De mi velo de novia. Doscientos años guardado, y resulta que era para esto.',
  escarcha: 'De la vela del barco de mi abuela. Cruzó un mar que ya no existe. Si la perdés, no me lo cuentes.',
  palmares: 'Del mejor parche de mi mejor pantalón. Con lo cual, hoy no me doy vuelta. ¡Suerte!',
  tinta: 'Es un renglón. El primero que escribí. Decía «había una vez», y mirá todo lo que hubo.',
  umbria: 'La tejieron las raíces de los hongos, por abajo, sin que nadie lo pidiera. Si la acercás al oído, no se escucha nada. Es de la mejor calidad.',
  prisma: 'Con esto colgaba el primer péndulo. Desde entonces atrasa un poco todo, y nadie se quejó.',
  cerezo: 'De la cinta donde anoté el primer nombre. Volvió a su casa hace mucho, así que ya no la necesita.',
  brasa: 'Es alambre. ¿Qué esperabas, seda? Está templado tres veces. Va a durar más que el mundo.',
};
/** Lo que piensa cada señor, en la asamblea. */
export const OPINA: Readonly<Partial<Record<Cual, string>>> = {
  corona: 'Un reino sin nadie al frente es una discusión larga. Que alguien tome el hilo. Vos lo harías bien, y lo digo sentada en un trono.',
  escarcha: 'Yo sigo a quien va adelante en la nieve. Vos fuiste adelante. Agarrá el hilo y no aflojes.',
  voltaje: 'Análisis terminado: una costura es un cable que nadie pidió. Recomendamos soltar. Dejaríamos la puerta sin llave. Es un número lindo, una puerta sin llave.',
  selva: 'Lo que está vivo no se cose: se poda o se suelta. Soltá. Las raíces igual se van a buscar por abajo.',
  noche: 'Llevo siglos atada a gente que se ríe al sol. Descosé. Prometo visitarlos. De noche. Con aviso.',
  canon: 'Ahora que hay vecinos, un día va a haber vías. Si soltás todo, ¿adónde va el tren? Dejalo como está.',
  palmares: '¿Y con quién me peleo los domingos? ¡Dejalo así! Torcido, remendado y con goteras, como todo buen barco.',
  tinta: 'Un borrador con tachones tiene más vida que una hoja en limpio. No toques nada. Bueno, una coma.',
  umbria: 'Descoser hace ruido. Gobernar, muchísimo más. Dejalo. Así se escucha cómo respira.',
  prisma: 'Cada mundo tenía su cielo, y ahora se tapan entre ellos. Soltá. Quiero ver qué había atrás de esa montaña.',
  cerezo: 'Un hilo sin quien lo cuide se enreda. Tomalo vos. Con las dos manos, como se toma una taza.',
  brasa: 'Lo que nadie sostiene se cae. Agarrá el hilo, y si pesa, avisá: te hago una manija.',
};
/** Cómo se cuenta cada final. `pasa` es exactamente lo que cambia, para poder decidir sin sorpresas. */
export const CUENTA: Readonly<Record<Final, { nombre: string; ella: string; pasa: readonly string[]; hace: string; cada: string; epilogo: readonly string[]; saluda: string }>> = {
  descoser: {
    nombre: 'Descoser el mundo',
    ella: 'Los pedazos ya no se deshacen solos: los curaste vos, faro por faro. Podríamos soltarlos. Cada mundo volvería a ser suyo.',
    pasa: ['Desaparecen los arcos de hilo que cruzan el cielo de las costuras. Los puentes de abajo quedan: se sigue yendo a pie a todos lados.', 'Alrededor de la aguja queda una puerta a cada dominio, y desde cada señor se puede volver.', 'Sin costura no hay frontera: se terminan las batallas.'],
    hace: 'Pasá al lado de cada señor y soltá su hebra.', cada: 'Soltaste la hebra',
    epilogo: ['El último nudo se abrió sin ruido. Por un momento no pasó nada, y todos miraron el piso, por las dudas.', 'Después los arcos se deshicieron en el aire, uno por uno, y cada cielo se quedó con su color. Nadie se fue. Pero ahora, si se quedan, es porque quieren.', '«Mirá vos», dijo la Costurera, abriendo y cerrando las manos. «No me acordaba de que tenía dedos.»'],
    saluda: 'Duermo la siesta. Todos los días. ¿Sabés lo que es una siesta después de coser un mundo?',
  },
  dejar: {
    nombre: 'Dejarlo como está',
    ella: 'Quedó torcido. Se me fue la mano en las esquinas. Pero la gente ya se acostumbró a cruzar, y hay cosas que recién se quieren cuando están gastadas.',
    pasa: ['No cambia nada del mapa: los arcos, las fronteras y los rivales siguen ahí.', 'La Costurera se queda a cuidar el nudo, y te guarda un retazo por día.', 'Las batallas de frontera pagan más: 25 monedas extra si ganás.'],
    hace: 'Pasá al lado de cada señor y ajustá su nudo.', cada: 'Ajustaste el nudo',
    epilogo: ['Ajustaste el último nudo y la tela dio un tironcito, como un perro cuando se acomoda.', 'Los señores se miraron, se encogieron de hombros y volvieron a discutir por lo mismo de siempre. Sonaba distinto, eso sí. Sonaba a familia.', '«Torcido, pero firme», dijo la Costurera, y cortó el hilo con los dientes. «Es lo mejor que hice.»'],
    saluda: 'Acá sigo, repasando puntadas. Lo que está bien usado se vuelve a coser, no se tira.',
  },
  gobernar: {
    nombre: 'Gobernarlo',
    ella: 'También podés llevarlo vos. El hilo le hace caso a quien lo sostiene. No pesa mucho. Lo que pesa es que te pregunten todo.',
    pasa: ['El hilo de los arcos se vuelve de oro.', 'Todos los rivales quedan en tregua: podés jurar alianza con todos, y se terminan las batallas. La tregua queda, aunque después cambies de idea.', 'Cada día te mandan un tributo, y te traen un pleito para que decidas.'],
    hace: 'Pasá al lado de cada señor y tomá su hebra.', cada: 'Tomaste la hebra',
    epilogo: ['Con la última hebra en la mano, sentiste todos los dominios a la vez: la nieve, las chimeneas, un perro ladrando en los Palmares.', 'El rojo del hilo se fue aclarando hasta quedar de oro. Los señores no se arrodillaron, porque ninguno sabe hacerlo. Pero hicieron silencio, que es más difícil.', '«Ahora te van a preguntar por las goteras», dijo la Costurera. «Paciencia. A mí me preguntaban si iba a llover.»'],
    saluda: 'Ahí viene quien lleva el hilo. Hay gente esperando. Siempre hay gente esperando.',
  },
};
/** Lo primero que dice al conocerla. */
export const LLEGA: readonly string[] = [
  '«Así que una hebra de cada uno. Dadas. Hacía mucho que nadie me daba nada: siempre me pedían.»',
  '«No soy quien mandó en todo esto. Soy quien no quiso que se perdiera. Se venía la bruma, tenía hilo y una noche. Salió lo que salió.»',
  '«Pero estuve sosteniendo el nudo tanto tiempo que ya no sé si hace falta. Vos caminaste todo esto. Yo lo vi siempre del revés. Decidí vos, que después lo hacemos juntos.»',
];

/** Lo que le traen a quien gobierna. `entre` es la rivalidad (ver `RIVALIDADES`), y `a` y `b`, lo que dice cada lado. */
export interface Pleito { entre: string; que: string; a: string; b: string }
export const PLEITOS: readonly Pleito[] = [
  { entre: 'corona-voltaje', que: 'Un caballo de La Corona se comió los cables de una farola de Voltaje. El caballo está bien. Ahora relincha en la hora justa.', a: 'El caballo tenía hambre y la farola estaba en el camino.', b: 'La farola no estaba en el camino. El camino estaba en la farola.' },
  { entre: 'escarcha-canon', que: 'Escarcha mandó hielo para las bebidas de Cañón Rojo, y llegó agua. Quieren saber quién la paga.', a: 'Salió hielo. Lo que pase después es problema del sol.', b: 'Pedimos cubos. Esto es un balde.' },
  { entre: 'selva-tinta', que: 'Una enredadera de la Selva cruzó a Tinta y dio una flor. Tinta la puso en un cuadro. La Selva la quiere de vuelta.', a: 'Es una hija. No se la enmarca.', b: 'Entró sola, posó sola, y salió muy bien.' },
  { entre: 'palmares-noche', que: 'La fiesta de los Palmares no deja dormir a Noche Larga. En Noche Larga nadie duerme, pero dicen que es por principios.', a: 'Los invitamos siete veces. Contestaron con murciélagos.', b: 'Un murciélago es una respuesta educadísima.' },
  { entre: 'corona-voltaje', que: 'Un autómata de Voltaje se anotó en el torneo de La Corona y ganó. No sabía que era un torneo: iba a comprar tornillos.', a: 'La copa es para quien jura. Eso no juró, hizo un clic.', b: 'Fue un clic muy sincero.' },
  { entre: 'escarcha-canon', que: 'Cañón Rojo puso una campana para avisar que no viene el tren. Escarcha dice que la campana le provoca avalanchas.', a: 'Son tres por día. Avalanchas, no trenes.', b: 'Si no la tocamos, la gente se ilusiona.' },
  { entre: 'selva-tinta', que: 'Doña Viñeta dibujó a la Abuela Liana con bigotes. La Abuela Liana dice que no tiene. Hay quien opina que un poco, sí.', a: 'Que los borre. Los del dibujo.', b: 'Yo dibujo lo que veo. Y vi de cerca.' },
  { entre: 'palmares-noche', que: 'Encontraron un cofre justo en el medio de la costura. Los Palmares dicen que es botín; Noche Larga, que es una herencia. Adentro hay medias.', a: 'Si está enterrado, es nuestro. Es casi una ley.', b: 'Reconozco el zurcido. Eran de mi tío.' },
  { entre: 'umbria-cerezo', que: 'Valle Cerezo soltó cien farolitos con nombres, y noventa cayeron en Umbría. Los hongos no pegaron un ojo.', a: 'Los hongos no tienen ojos. Igual. Es una falta de respeto.', b: 'Les devolvemos el silencio en cuotas.' },
  { entre: 'brasa-prisma', que: 'El humo de Tierra Brasa tapó un eclipse. Prisma lo esperaba hace cuarenta años.', a: 'Era un eclipse. Iba a estar oscuro igual.', b: 'Oscuro, sí, pero del bueno.' },
  { entre: 'umbria-cerezo', que: 'En Umbría creció un hongo con forma de tetera. Valle Cerezo dice que es suyo. Echa vapor a las cinco.', a: 'Creció solo, callado y de nuestro lado.', b: 'A las cinco. Nadie nace sabiendo eso.' },
  { entre: 'brasa-prisma', que: 'Prisma encargó mil bisagras para un telescopio. Tierra Brasa hizo mil una, y quiere cobrar la que sobra.', a: 'Es la mejor de todas. Sobra porque no la merecen.', b: 'Pedimos mil. Contamos muy bien. Es lo único que hacemos.' },
];
