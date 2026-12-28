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
    saluda: ['Se te descosió algo con alguien. Se nota. Sentate, que acá no se le cierra la puerta a nadie.', 'Bienvenida la visita. Yo no mando: emparejo. Ocho señores, ocho genios, y una sola mesa.', 'Ya sos parte del dobladillo. Eso es un elogio.', 'Ya sos parte del dobladillo.'],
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
};
