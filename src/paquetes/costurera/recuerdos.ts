import type { Cual } from '../cosido/dominios';
import { type Final, QUIERE } from './reglas';

/** Lo que cuenta cada señor en la fiesta si se le dio una mano con su historia. */
const HISTORIA: Readonly<Partial<Record<Cual, string>>> = {
  corona: 'Te vi subir con el estandarte y esperar a que aflojara la ráfaga. Tres versiones escuchaste, enteras, sin bostezar. Yo reino hace años y nunca llegué a la tercera.',
  canon: 'Todavía escucho el silbato que hiciste sonar en la plaza. Vino tarde, vacío y de humo. Anoté la hora de llegada, y al lado puse: «valió la pena».',
  tinta: 'Te metiste en un dibujo a buscar tres palabras. ¡Tres! Yo por tres palabras no me levanto de la silla. Ahora el cuento empieza, y empieza bien.',
  voltaje: 'Registro del día que tocaste las luces del sueño: orden correcto, todas las veces. Desde entonces el Núcleo sueña con un tobogán. Averiguamos qué es. Estamos construyendo uno.',
  selva: 'Entraste a ver a la tejedora y saliste con las dos piernas. Y le diste una mano con el remiendo. Los bichos hablan de vos. Hablan bien, que es raro en los bichos.',
  noche: 'Me trajiste al novio. Doscientos años tarde, despeinado y arrepentido. Bailamos el vals entero. Me pisó dos veces, y conté cada una con cariño.',
  palmares: '¡El loro! ¡Me trajiste al loro! Dice que volvió por el banquito. Anoche se me durmió en el hombro, así que decile vos lo del banquito.',
  escarcha: 'Trajiste a casa el barco de mi abuela. Voy todas las mañanas y le toco la madera. No digas que te lo conté. En Escarcha eso es casi llorar.',
  brasa: 'Un golpe. Un solo golpe, y el martillo viejo paró. Mi gente todavía discute cómo le pegaste. Yo sé cómo: en el momento justo. No se enseña.',
  umbria: 'Arropaste a los brotes uno por uno, y el suelo se durmió. Nadie había hecho tanto por nosotros haciendo tan poco ruido. Es lo más lindo que sé decir de alguien.',
  prisma: 'La estrella que colgaste sigue saliendo cuatro minutos tarde. Todas las noches. Corregí los relojes. Es más fácil corregir los relojes que quererla puntual.',
  cerezo: 'Serviste cuatro tazas, y alcanzó para la quinta. Hay gente que cuenta las tazas y gente que cuenta las sillas. Vos contaste a quien faltaba.',
};
/** Y si sólo se ganó su confianza. */
const CONFIANZA: Readonly<Partial<Record<Cual, string>>> = {
  corona: 'La primera vez que entraste al salón pisaste la alfombra buena con las botas llenas de barro. Pensé: esta persona viene de trabajar. Y no me equivoqué.',
  canon: 'Llegaste a pie, sin horario y sin boleto. Te iba a cobrar una multa. Al final te guardé un asiento.',
  tinta: 'Te hice un retrato el día que llegaste. Te salió la nariz torcida. Volviste igual. A la gente que vuelve no se la borra.',
  voltaje: 'Calculamos que ibas a volver una vez. Volviste muchas más. El cálculo estaba mal. Fue un error agradable.',
  selva: 'Al principio te miraban desde los árboles con la lanza lista. Después, con la lanza. Ahora te miran, nada más, y corren la rama para que pases.',
  noche: 'Fuiste la primera visita en décadas que entró por la puerta. Las otras entraban con antorchas. Se agradece el cambio.',
  palmares: 'La primera vez te quise vender tu propio sombrero. ¡Y casi lo comprás! Ahí supe que íbamos a ser amigos.',
  escarcha: 'Viniste con nieve hasta la rodilla y no preguntaste cuánto faltaba. Acá con eso alcanza.',
  brasa: 'Me diste la mano sin mirarte después si te había quedado negra. Me quedé pensando en eso toda la semana.',
  umbria: 'Te sentaste al lado mío y no hablaste. Un rato largo. Fue una conversación buenísima.',
  prisma: 'Me preguntaste la hora y te quedaste a escuchar la respuesta completa. Duró hasta el atardecer. Nadie se queda.',
  cerezo: 'Dejaste los zapatos en la entrada, uno al lado del otro. El derecho a la izquierda. Se nota cuando alguien hace un esfuerzo.',
};
/** Cómo remata, según lo que se eligió y si era lo que quería. */
const REMATE: Readonly<Record<Final, { suyo: readonly string[]; otro: readonly string[] }>> = {
  descoser: {
    suyo: ['Y encima soltaste el hilo. Duermo mejor desde entonces.', 'Lo soltaste, como te pedí. Y mirá: igual vinimos todos.', 'Ahora cada cual tiene su cielo. El mío te lo presto cuando quieras.'],
    otro: ['Yo no lo hubiera descosido. Pero vine caminando, y vine porque quise. Algo de razón tenías.', 'Pensé que al soltarnos no nos íbamos a ver más. Acá estoy, con un plato en la mano.', 'Lo tuyo me pareció una locura. Me sigue pareciendo. ¡Salud!'],
  },
  dejar: {
    suyo: ['Y lo dejaste como estaba. Hay que saber mucho para no tocar algo.', 'No tocaste nada, y era lo que había que hacer. Casi nadie se aguanta.', 'Torcido y todo, es el nuestro. Gracias por no emprolijarlo.'],
    otro: ['Yo hubiera hecho otra cosa. Pero ya le tomé cariño a la gotera, así que no me quejo.', 'Sigo pensando que me tendrías que haber hecho caso. Lo pienso cada vez menos, eso sí.', 'No elegiste lo mío. Te perdoné a la tercera empanada.'],
  },
  gobernar: {
    suyo: ['Y ahora llevás el hilo. Si te cansás, sentate. Pero no lo sueltes.', 'Sabía que lo ibas a tomar vos. Lo dije. Nadie me escuchó, pero lo dije.', 'Con vos al frente, hasta los pleitos salen más cortos.'],
    otro: ['No quería a nadie al frente. Si tenía que ser alguien, bueno, que fueras vos.', 'Pensé que se te iba a subir a la cabeza. Te miro, y seguís con las mismas botas.', 'Tengo un pleito para mañana. Hoy no. Hoy bailo.'],
  },
};
/** Lo que agrega quien tiene una alianza jurada, y quien vino igual aunque no te abra la puerta. */
const ALIANZA = 'Y lo que juramos sigue en pie. Hoy, mañana y cuando se corte la música.', ENOJO = 'Conste que seguimos sin llevarnos bien. Vine por la comida. Y un poco por lo que te acabo de contar.';

export function recuerdo(d: Cual, i: number, { historia, final, nivel }: { historia: boolean; final: Final; nivel: number }): string[] {
  const { suyo, otro } = REMATE[final], l = QUIERE[d] === final ? suyo : otro;
  return [(historia ? HISTORIA : CONFIANZA)[d]!, l[i % l.length]!, ...(nivel >= 3 ? [ALIANZA] : nivel < 0 ? [ENOJO] : [])].map((t) => `«${t}»`);
}

export const RETAL: Readonly<Record<Final, readonly string[]>> = {
  descoser: ['«Yo soy lo que le sobró, ¿te acordás? Un pedazo suelto. Y ahora resulta que somos todos pedazos sueltos, y nadie se siente de sobra.»', '«Llegaste preguntando quién había cosido esto. Yo esa tarde pensaba barrer.»'],
  dejar: ['«Sé dónde va cada cosa. Es lo único que sé. Y te digo que vos vas acá, entre la aguja y la mesa de la comida.»', '«Llegaste preguntando quién había cosido esto. Yo esa tarde pensaba barrer.»'],
  gobernar: ['«Yo no mando en nada, y vos ahora mandás en todo. Nos vamos a complementar bárbaro: a mí preguntame dónde quedan las cosas.»', '«Llegaste preguntando quién había cosido esto. Yo esa tarde pensaba barrer.»'],
};
export const COSIDO = (nombre: string): string[] => [`«Hola. Soy ${nombre}. Lo digo cada vez que puedo, por si alguien no escuchó.»`, '«Yo descosía de noche para que alguien se diera cuenta de que faltaba yo. Y viniste vos, con la aguja del lado correcto. Nunca había estado en una fiesta desde adentro.»'];

/** Los vecinos de las islas. Cada uno se acuerda de lo último que se hizo por él. */
export const VECINOS: Readonly<Record<string, { oficio: string; color: `#${string}`; abre?: string; por: readonly (readonly [encargo: string, dice: string])[]; cierra: string }>> = {
  tila: {
    oficio: 'tu vecina', color: '#ffd36b',
    abre: 'El primer día cerraste el borde de la isla con mi gallina colgando del otro lado. Miga manda saludos. Bueno, manda un picotazo, pero es lo mismo.',
    por: [['tila-guiso', 'Me hiciste el guiso de mi abuela. Le faltaba sal, igual que al de ella. Esa noche puse dos platos en la mesa.'], ['tila-noche', 'Espantaste a los murciélagos para que yo durmiera. Dormí once horas. Me desperté y pensé que me había muerto, de lo bien que estaba.'], ['tila-bayas', 'Me trajiste los arándanos sin romper la planta. El dulce salió perfecto. Había para vos, pero tardaste, así que lo terminé.'], ['tila-lena', 'Me trajiste seis troncos sin conocerme. Las lámparas todavía andan. Las dejo prendidas por si pasás.']],
    cierra: 'Yo hago dulces, lámparas y preguntas. Hoy tengo una sola: ¿te quedás a bailar?',
  },
  ormo: {
    oficio: 'cuidaba los faros', color: '#ffe2ad',
    por: [['ormo-topon', 'El jabalí no volvió. Corrió la voz, parece. La pared sigue en pie, y la miro seguido.'], ['ormo-tres', 'Tres faros prendiste, y lo de abajo empezó a respirar parejo. Eso es ser farero. El gorro es lo de menos.'], ['ormo-hielo', 'El hielo que me trajiste no tenía ni una burbuja. Hice las lentes. Se ve hasta la otra punta.'], ['ormo-faro', 'Prendiste el primer faro y volviste a contármelo. No hacía falta: lo había visto. Pero me gustó que volvieras.']],
    cierra: 'Mm. No bailo. Bueno. Una.',
  },
  pipa: {
    oficio: 'inventos', color: '#ffcf7a',
    por: [['pipa-farolito', '¡Tornillo está enorme! El pez, el que me trajiste. Le hice un frasco con escalera. No la usa, pero la mira.'], ['pipa-manto', 'El manto que te cosí todavía aguanta, ¿no? ¡Decime que sí! Porque usé pegamento en una parte. En una parte importante.'], ['pipa-resorte', 'La máquina de rebotar explotó para arriba, ¿te acordás? La reconstruí. Ahora explota para los costados. ¡Es un avance!']],
    cierra: 'Las lucecitas de las guirnaldas son mías. No las toques. No porque se rompan: porque te peinan.',
  },
  lirio: {
    oficio: 'cristales y canciones', color: '#ffc9a0',
    por: [['lirio-albor', 'Fuiste hasta el ciervo con mis manos prestadas y me contaste cómo era. Lo escribí. Lo leo cuando me tiemblan.'], ['lirio-cancion', 'La canción de los fareros quedó completa gracias a vos. Tres notas que bajan, y una que espera. Hoy dejó de esperar.'], ['lirio-notas', 'De los cuarzos que me trajiste, hay uno que desafina apenas. Lo puse en el medio. Todo lo demás se afina con él.']],
    cierra: 'Shh. ¿Escuchás? Es gente contenta. Está en si bemol.',
  },
};
/** Lo que recuerda, o null si con esa persona nunca se hizo nada. `apertura`: se cerró la isla del principio. */
export function delVecino(id: string, hecho: (encargo: string) => boolean, apertura: boolean): string[] | null {
  const v = VECINOS[id];
  if (!v) return null;
  const abre = apertura ? v.abre : undefined, ultimo = v.por.find(([e]) => hecho(e))?.[1];
  return abre || ultimo ? [abre, ultimo, v.cierra].filter((t): t is string => !!t).map((t) => `«${t}»`) : null;
}

/** La Costurera, antes y después del brindis. */
export const ANFITRIONA: readonly string[] = ['«Mirá lo que es esto. La última vez que los tuve a todos juntos estaban en un costurero.»', '«Date una vuelta y escuchalos: cada uno se trajo algo para contarte. Cuando quieras, brindamos.»'];
export const BRINDIS: Readonly<Record<Final, string>> = {
  descoser: '«Por los que se podían ir, y vinieron.»',
  dejar: '«Por lo que está torcido y aguanta.»',
  gobernar: '«Por quien lleva el hilo, y por los que se lo enredan.»',
};
export const LIBRO = '«Y esto es tuyo. Fui bordando lo que hacías, para no olvidarme. Hay hojas en blanco al final. No es que me haya sobrado tela: las dejé a propósito.»';
export const DESPUES: readonly string[] = ['«Quedó comida para tres días. Quedate lo que quieras.»', '«¿Otra vuelta? Yo no me canso. Estuve parada mucho más tiempo que esto.»', '«Mirá a esos dos. Mañana van a jurar que no bailaron juntos.»'];
/** Lo que dice alguien a quien ya se escuchó. */
export const YA: readonly string[] = ['«¡Después seguimos! Esta me la sé.»', '«Bailo como discuto: mucho y mal.»', '«¿Probaste la torta? Probá la torta.»', '«Si mañana alguien pregunta, yo me fui temprano.»'];
