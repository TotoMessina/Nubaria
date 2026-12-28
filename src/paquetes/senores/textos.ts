import type { Cual } from '../cosido/dominios';

/** Lo que dice cada señor. `saluda` va de peor a mejor: enojado, desconocido, de confianza y con alianza. */
export interface Voz {
  /** Quien vive en una ciudad ya tiene nombre: el de ahí. */
  nombre?: string;
  titulo: string;
  saluda: readonly [string, string, string, string];
  delRival: string;
  jura: string;
  rompe: string;
  tributo: string;
  /** Lo que dice al encenderse el faro de su dominio, si lo tiene. */
  faro?: string;
  trae: string;
  carta: string;
  pendon: string;
  gracias: string;
  recibe: string;
  /** Lo que da cada día a quien tiene una alianza. */
  da: readonly (readonly [id: string, cantidad: number])[];
  /** Lo que suele pedir. */
  pide: readonly (readonly [id: string, cantidad: number, paga: number])[];
  /** Quién sale a buscarte si te tienen en la lista negra, y qué dice al alcanzarte. */
  patrulla: { nombre: string; dice: string };
}
export const VOCES: Readonly<Record<Cual, Voz>> = {
  costura: {
    nombre: 'Retal', titulo: 'quien remienda La Costura',
    saluda: ['Se te descosió algo con alguien. Se nota. Sentate, que acá no se le cierra la puerta a nadie.', 'Bienvenida la visita. Yo no mando: emparejo. Cada señor con su genio, y una sola mesa.', 'Ya sos parte del dobladillo. Eso es un elogio.', 'Ya sos parte del dobladillo.'],
    delRival: '', jura: '', rompe: '', tributo: '',
    trae: 'Se está soltando una punta de la tela. Necesito algo con qué sujetarla.', carta: 'Hay que avisarle a alguien que su orilla se está deshilachando. Con tacto.', pendon: '',
    gracias: 'Quedó parejo. Vos y yo sabemos dónde está el nudo, pero nadie más.', recibe: 'A ver… Letra prolija y malas noticias. Lo de siempre. Gracias.',
    da: [], pide: [['base:nubita', 8, 18], ['base:tabla', 16, 16], ['jardin:soplo', 6, 18]], patrulla: { nombre: '', dice: '' },
  },
  corona: {
    titulo: 'quien reina en La Corona',
    saluda: ['Te conozco. Preferiría no.', 'Acercate. En esta corte se habla de pie, pero se escucha a todos.', 'Tu nombre suena bien en este salón. Que siga así.', 'Mi reino es tu casa. La corona, no. La corona es mía.'],
    delRival: 'Voltaje tiene torres más altas. También tiene menos ventanas que se abran.', jura: 'Entonces juro ante el hilo rojo: quien te toque, toca a La Corona.', rompe: 'Una palabra rota no se cose. Salí por donde entraste.', tributo: 'Del horno del castillo. Un aliado con hambre es una vergüenza para el reino.',
    faro: 'Anoche el faro alumbró hasta mi ventana. Hacía años que no veía mi propio prado de noche.',
    trae: 'La guardia necesita provisiones y los carros no llegan.', carta: 'Una carta con mi sello. Que llegue cerrada. Voy a saberlo.', pendon: 'Quiero un pendón del reino atado en la costura de Voltaje. Que lo vean desde la torre más alta.',
    gracias: 'Cumpliste. No sabés lo poco que escucho esa palabra.', recibe: 'Una carta. Qué antiguo, qué correcto. Decile que la leí parada.',
    da: [['cocina:pan', 2]], pide: [['maquinas:lingote-hierro', 4, 26], ['cocina:pan', 3, 22], ['base:tronco', 14, 16]], patrulla: { nombre: 'Caballero de La Corona', dice: '¡Alto en nombre de la reina!' },
  },
  voltaje: {
    titulo: 'la voz del Núcleo de Voltaje',
    saluda: ['Registro encontrado. Categoría: molestia. Hable rápido.', 'Visita sin registrar. Registrando. Listo: ahora existe.', 'Probabilidad de que cumpla: alta. Es un número lindo.', 'Conexión estable. El Núcleo le guarda un lugar. Es tibio.'],
    delRival: 'La Corona resuelve todo a caballo. Hicimos la cuenta: es un caballo de más.', jura: 'Alianza guardada en tres copias. Ahora, si a usted lo tocan, a nosotros nos suena.', rompe: 'Borrando. Borrando. Hay cosas que no se borran.', tributo: 'Excedente del día. No lo llame regalo: nos confunde.',
    trae: 'Faltan piezas para que la ciudad siga despierta.', carta: 'Un mensaje que no puede ir por cable. El cable escucha.', pendon: 'Ate nuestra señal en la costura de La Corona. Queremos que sepan que alcanzamos hasta ahí.',
    gracias: 'Tarea completa. Aplauso. (Estoy aplaudiendo.)', recibe: 'Papel. Qué soporte tan valiente. Leído y guardado.',
    da: [['voltaje:neon', 2]], pide: [['maquinas:lingote-cobre', 4, 26], ['maquinas:carbon', 10, 18], ['corral:miel', 2, 22]], patrulla: { nombre: 'Centinela de Voltaje', dice: 'Deténgase. Su visita venció.' },
  },
  canon: {
    titulo: 'quien dirige la estación de Cañón Rojo',
    saluda: ['Para vos no hay boleto. Ni de ida.', 'El tren no llegó, pero vos sí. Algo es algo.', 'Acá tenés un banco a la sombra con tu nombre. Bueno, con una cruz.', 'Primera clase, siempre. Cuando haya tren.'],
    delRival: 'Los de Escarcha dicen que su fuego no se apaga. Que lo prueben en una caldera.', jura: 'Trato hecho, y acá los tratos se hacen una sola vez. Este andén es tuyo.', rompe: 'Te bajaste en marcha. Que no te duela.', tributo: 'De la caldera a tu bolsillo. Cuidado, que quema.',
    faro: 'Con el faro prendido, si un día viene el tren, va a saber dónde frenar.',
    trae: 'La caldera come más que el pueblo, y el pueblo come bien.', carta: 'El telégrafo se cansó. Esto va a pie.', pendon: 'Atá nuestro pendón en la costura de Escarcha. Que se enteren de lo que es el calor.',
    gracias: 'Puntual. En este pueblo eso es casi un milagro.', recibe: 'Correo. Ponelo ahí, con el resto del año pasado. No, mentira: lo leo ya.',
    da: [['maquinas:carbon', 4]], pide: [['escarcha:hielo', 8, 18], ['base:tronco', 14, 16], ['pesca:guiso', 2, 20]], patrulla: { nombre: 'Guardia del cañón', dice: '¡Quieto! Ese camino tiene dueño.' },
  },
  selva: {
    nombre: 'Abuela Liana', titulo: 'quien escucha por la Selva Honda',
    saluda: ['La selva cerró las hojas cuando entraste. Yo también.', 'Pisás fuerte. Todo lo que pisa fuerte, acá, es comida o es visita. Todavía no decidí.', 'Ya pisás mejor. Las ranas ni se callan.', 'Las raíces te conocen. Si te perdés, seguí la que se mueva.'],
    delRival: 'Tinta dibuja árboles. Los míos no entran en una hoja.', jura: 'Te ato esta liana. Si algún día te suelta, es que vos tiraste.', rompe: 'La liana quedó en tu mano y yo en la otra punta. Andate antes de que crezca algo.', tributo: 'Cayó sola de la rama. Era para vos.',
    faro: 'Prendiste la luz. Los bichos grandes ahora duermen de noche. Los chicos te lo agradecen más.',
    trae: 'Tengo muchas bocas y no todas mastican lo mismo.', carta: 'Esto lo escribió una hormiga, así que tardó. No te demores vos también.', pendon: 'Atá una flor viva en la costura de Tinta. A ver si se animan a dibujarla.',
    gracias: 'Bien. La selva no da las gracias, pero dejó de mirarte fijo.', recibe: 'Hoja seca con rayas. Ustedes les dicen carta. A ver qué dice.',
    da: [['jardin:baya', 4]], pide: [['jardin:nabo', 8, 16], ['base:nubita', 8, 18], ['hongos:espora', 5, 20]], patrulla: { nombre: 'Rastreador de la selva', dice: 'Te seguí desde la primera rama que pisaste.' },
  },
  noche: {
    nombre: 'Condesa Vigilia', titulo: 'quien no duerme en Noche Larga',
    saluda: ['Tu sombra pidió disculpas por vos. No alcanza.', 'Una visita con pulso. Qué novedad. Pasá, no hay corriente: hay suspiros.', 'Hice abrir una ventana para vos. Es la primera en doscientos años.', 'Entrá sin golpear. Las puertas ya saben quién sos.'],
    delRival: 'Los de los Palmares viven al sol y se ríen fuerte. No sé cuál de las dos cosas es peor.', jura: 'Firmá acá. Con tinta, por favor. Lo otro es una exageración de los cuentos.', rompe: 'Me decepcionaste. Y yo me acuerdo de las cosas mucho, mucho tiempo.', tributo: 'De mis sótanos. Lleva guardado más años que vos.',
    faro: 'Encendiste el faro. Me arde la vista, y sin embargo… se ven las flores. No sabía que había flores.',
    trae: 'En esta casa faltan cosas simples. Nadie se anima a venir a venderlas.', carta: 'Lacre negro, sobre negro, tinta negra. Que la lea con una vela.', pendon: 'Atá un paño oscuro en la costura de los Palmares. Un poco de sombra les va a venir bien.',
    gracias: 'Volviste. La mayoría no vuelve, pero es porque se pierde. Los caminos son malos.', recibe: 'Una carta… ¿Y nadie la abrió? Qué delicadeza.',
    da: [['cuevas:cristal', 1]], pide: [['base:lampara', 4, 20], ['corral:miel', 2, 22], ['jardin:frutilla', 5, 20]], patrulla: { nombre: 'Velador de Noche Larga', dice: 'La condesa quiere que te vayas. Yo también, tengo sueño.' },
  },
  escarcha: {
    nombre: 'Sigrún Rompehielo', titulo: 'jarl de Escarcha',
    saluda: ['Hay frío afuera y hay frío acá adentro. El de adentro es por vos.', 'Si subiste hasta acá con esas botas, algo de coraje tenés. O nadie te avisó.', 'Hacé lugar junto al fuego. Vos no: los demás, que le hagan lugar.', 'Hay un cuerno con tu nombre en mi mesa. Está lleno.'],
    delRival: 'En Cañón Rojo tienen fuego adentro de una lata. Pobre fuego.', jura: 'Hielo por fuera, fuego por dentro. Desde hoy tu pelea es la mía.', rompe: 'La nieve tapa casi todo. Esto no.', tributo: 'Carbón del bueno, para que nunca te encuentre el frío.',
    faro: 'El faro se ve desde la cumbre. Mis barcos no navegan en nieve, pero igual lo saludaron.',
    trae: 'El invierno es largo. Bueno, acá es siempre.', carta: 'Escribo corto y aprieto fuerte. Que no se moje.', pendon: 'Atá mi pendón en la costura del cañón. Que tiriten.',
    gracias: '¡Ja! Eso es cumplir. Golpeá la mesa, que se estila.', recibe: '¿Una carta? Pensé que ibas a gritar desde abajo, como todos. Gracias.',
    da: [['maquinas:carbon', 4]], pide: [['cocina:pan', 3, 22], ['base:tronco', 14, 16], ['maquinas:lingote-hierro', 4, 26]], patrulla: { nombre: 'Guerrero de Escarcha', dice: '¡Eh, vos! La jarl dijo que no.' },
  },
  palmares: {
    nombre: 'Capitán Salmuera', titulo: 'quien manda en los Palmares',
    saluda: ['¡Al agua! …Bueno, el agua está ahí. Andá solo.', '¡Ah del barco! Que no hay barco. ¡Ah del que venga a pie!', 'Te guardé ron. Era jugo. Te guardé jugo.', '¡A mi derecha, siempre! La izquierda es del loro. Cuando haya loro.'],
    delRival: 'En Noche Larga pusieron cortinas hasta en el cielo. Gente rara.', jura: '¡Un brindis! Lo mío es tuyo, y lo tuyo… después lo charlamos.', rompe: 'Se me fue un marinero. Y yo que ya te había tallado una cuchara.', tributo: 'Tu parte del botín. Lo encontramos. En una red. Era nuestra la red.',
    trae: 'La tripulación pide cosas de tierra firme. Se aburrió del pescado.', carta: 'Va en una botella, pero la llevás vos: la última la tiré al mar y volvió.', pendon: 'Atá una bandera bien colorida en la costura de Noche Larga. Que les entre algo de alegría.',
    gracias: '¡Eso, por mil mareas y un cangrejo! Digo… muchas gracias.', recibe: '¿Seca? ¿Una carta seca? Qué lujo.',
    da: [['pesca:brumina', 3]], pide: [['base:tabla', 16, 16], ['jardin:papa', 8, 16], ['jardin:compota', 2, 20]], patrulla: { nombre: 'Corsario de los Palmares', dice: '¡Al abordaje! A pie, pero al abordaje.' },
  },
  tinta: {
    nombre: 'Doña Viñeta', titulo: 'quien se dibujó sola en Tinta',
    saluda: ['Te estoy borrando de esta escena. ¿Seguís ahí? Qué mal lápiz.', 'Mirá vos, un personaje nuevo. Con colores y todo. Qué presumido.', 'Te dibujé un sombrero. No se ve, pero te queda.', 'Ya salís en la tapa. Tercera desde la izquierda.'],
    delRival: 'En la Selva todo crece sin permiso. Ni un margen. Ni un renglón.', jura: 'Lo escribo con tinta y no con lápiz: aliados. Punto. Y aparte.', rompe: 'Tachado. Y yo no uso goma.', tributo: 'Un retazo de cuento. Vale más de lo que pesa.',
    trae: 'A esta página le faltan cosas de verdad. Las dibujo, pero no alimentan.', carta: 'No es una carta: es una viñeta suelta. Que la peguen donde corresponda.', pendon: 'Atá un renglón bien derecho en la costura de la Selva. Que aprendan.',
    gracias: 'Quedó en el cuadro. Fin del capítulo. Buen capítulo.', recibe: 'Una carta… Tiene faltas. Qué encanto.',
    da: [['base:lampara', 2]], pide: [['jardin:baya', 10, 16], ['maquinas:carbon', 10, 18], ['prisma:cristal', 5, 20]], patrulla: { nombre: 'Trazo vigilante', dice: 'Te saliste del cuadro.' },
  },
  umbria: {
    nombre: 'Don Micelio', titulo: 'quien susurra en Umbría',
    saluda: ['Shh. Eso no era un saludo. Era para que te calles.', 'Bajito. Más bajito. Ahí está. Ahora sí: hola.', 'El suelo late más tranquilo cuando venís. Es lo más lindo que le puedo decir a alguien.', 'Quedate en silencio conmigo un rato. No se lo pido a cualquiera.'],
    delRival: 'En Valle Cerezo dicen los nombres en voz alta, de noche. De noche. Con lo que cuesta hacer dormir a un hongo.', jura: 'Ya está. Lo juré para adentro. Acá las promesas no hacen ruido.', rompe: 'No voy a gritar. Pero que sepas que lo estoy pensando.', tributo: 'Cayeron solas, sin hacer ruido. Como debe ser.',
    trae: 'Abajo falta de todo, y nadie sube a pedirlo porque habría que hablar.', carta: 'Escribí poco. El resto es silencio, y también hay que entregarlo.', pendon: 'Atá nuestro pendón en la costura de Valle Cerezo. Sin campanitas.',
    gracias: 'Bien hecho. Aplaudiría, pero ya sabés.', recibe: 'Una carta. Lo mejor de las cartas es que no suenan.',
    da: [['hongos:espora', 2]], pide: [['base:lampara', 4, 20], ['base:pizarra', 12, 14], ['fauna:huevo', 5, 18]], patrulla: { nombre: 'Oreja de Umbría', dice: 'Te escuché venir desde ayer.' },
  },
  prisma: {
    nombre: 'Visir Cenit', titulo: 'quien ordena el cielo de Prisma',
    saluda: ['Las estrellas dijeron que vendrías. Lo dijeron con un suspiro.', 'Pasá, pasá. No pises la sombra del reloj, que después atrasa.', 'Le puse tu nombre a una estrella. Es chiquita, pero puntual.', 'Hoy el cielo está despejado y vos estás acá. No le pido más a un martes.'],
    delRival: 'Tierra Brasa echa humo justo cuando pasa un cometa. Dicen que es casualidad. Son setenta y tres casualidades.', jura: 'Quedó anotado al lado del sol. Es donde pongo lo que no se mueve.', rompe: 'Vi venir muchas cosas. Ésta no. Voy a revisar los lentes.', tributo: 'Astillas del último lente. Juntan luz aunque nadie las mire.',
    trae: 'De mirar para arriba se nos pasa la hora de comer, y la despensa queda abajo.', carta: 'Es una carta del cielo. Bueno, y también una carta. Que la lean con las dos manos.', pendon: 'Atá nuestro pendón en la costura de Tierra Brasa. Bien alto, a ver si lo ven entre el humo.',
    gracias: 'Exacto. Ni un minuto antes ni un minuto después. Me emociona.', recibe: 'Gracias. La voy a leer al atardecer, que es cuando las letras tienen mejor luz.',
    da: [['prisma:cristal', 2]], pide: [['jardin:baya', 10, 16], ['base:tronco', 14, 16], ['corral:miel', 2, 22]], patrulla: { nombre: 'Guardia del reloj', dice: 'Se terminó tu horario de visita.' },
  },
  cerezo: {
    nombre: 'Maestra Hanae', titulo: 'quien sirve el té en Valle Cerezo',
    saluda: ['Hay té. Para vos, tibio.', 'Decime tu nombre. Lindo. Ahora sentate: el agua está por hervir y no le gusta que la apuren.', 'Dejé tu taza al sol. Sabía que ibas a pasar.', 'El farol de la entrada lleva tu nombre. Si alguna noche no llegás, lo vamos a decir en voz alta.'],
    delRival: 'En Umbría creen que callarse es escuchar. A veces hay que decir las cosas, aunque tiemble la taza.', jura: 'Escribí tu nombre al lado del mío. La tinta ya se secó. Eso es todo, y es muchísimo.', rompe: 'Voy a lavar tu taza y guardarla. No la rompo. Vos fijate qué hacés con eso.', tributo: 'De la rama que se cayó sola. Todavía huele a primavera.',
    trae: 'Vienen visitas y en la casa falta lo más simple.', carta: 'La doblé cuatro veces, y en cada doblez hay un deseo. No la despliegues.', pendon: 'Atá una cinta con nombres en la costura de Umbría. Que los lean. En voz alta, si pueden.',
    gracias: 'Lo hiciste con cuidado. Se nota en cómo lo apoyaste.', recibe: 'Primero el té, después la carta. Las malas noticias, con la taza vacía.',
    da: [['cerezos:tabla', 8]], pide: [['escarcha:hielo', 8, 18], ['maquinas:carbon', 10, 18], ['jardin:frutilla', 5, 20]], patrulla: { nombre: 'Guarda del jardín', dice: 'Pisaste el musgo. El musgo tiene cien años.' },
  },
  brasa: {
    nombre: 'Forjadora Ascua', titulo: 'quien golpea primero en Tierra Brasa',
    saluda: ['¿Vos otra vez? Correte del yunque, que me tapás la bronca.', 'Si venís a hablar, hablá fuerte: acá el que susurra se pierde. Y si venís a trabajar, mejor.', 'Mirá esas manos. Ya tenés callos de los buenos.', 'Tu martillo está colgado al lado del mío. Nadie lo toca.'],
    delRival: 'En Prisma se la pasan mirando el cielo. Alguien tiene que mirar dónde pisa.', jura: 'Dos metales, un solo golpe. Listo. Eso no se despega.', rompe: 'Se quebró en frío. Es la peor manera, porque se veía venir.', tributo: 'Recién salida, y ya no quema. Bueno, casi.',
    trae: 'El fuego no se toma recreo, y la gente que lo cuida tampoco.', carta: 'Va en chapa, así que pesa. Lo importante pesa.', pendon: 'Atá nuestro pendón en la costura de Prisma. Del lado del telescopio.',
    gracias: '¡Eso! Sin vueltas. Así se hacen las cosas y las bisagras.', recibe: '¿Papel? ¿Acá? Leémela rápido, antes de que se prenda.',
    da: [['volcan:obsidiana', 2]], pide: [['escarcha:hielo', 8, 18], ['jardin:compota', 2, 20], ['base:nubita', 8, 18]], patrulla: { nombre: 'Fogonero de Tierra Brasa', dice: '¡Epa! Por acá no se pasa sin casco.' },
  },
};
