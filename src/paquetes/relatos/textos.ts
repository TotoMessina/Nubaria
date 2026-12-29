import type { Con } from './reglas';

export interface Relato {
  titulo: string;
  /** Cómo la ofrece Retal. */
  retal: string;
  /** Con qué se le pregunta a quien manda ahí, y lo que contesta. */
  pregunta: string;
  cuenta: readonly string[];
  acepta: string;
  /** Lo que va en las notas, un renglón por paso, del 1 al 4. */
  pasos: readonly [string, string, string, string];
  /** Lo que se dice al terminar, antes de la hebra. */
  cierra: readonly string[];
}
/** En todas queda un hilo negro que nadie sabe de quién es. */
export const RELATOS: Readonly<Record<Con, Relato>> = {
  corona: {
    titulo: 'El estandarte de las tres hermanas',
    retal: 'La Corona tiene un estandarte en pedazos y tres versiones de quién tuvo la culpa. Hay que escuchar a todos.',
    pregunta: 'Preguntar por el primer estandarte',
    cuenta: ['«Lo bordaron tres hermanas que no se hablaban: Alda la corona, Berta la espada, Clara la espiga. El día que lo bajaron para lavarlo se lo repartieron, y nadie se acuerda de cómo iba.»', '«Los tres paños están acá, en la ciudad, y quien tiene cada uno jura que su versión es la buena. Escuchalos, juntalos y decime en qué orden van. Un reino no puede tener la bandera al revés.»'],
    acepta: 'Voy a escuchar las tres versiones',
    pasos: ['Escuchá a quienes guardan los paños', 'Decile a la reina en qué orden van los paños', 'Izá el estandarte en lo alto, entre ráfaga y ráfaga', 'Contale a la reina que ya está arriba'],
    cierra: ['«Lo vi desde el trono. Hacía tres reinas que no se veía entero.»', '«Una cosa más. Los paños no se soltaron solos: alguien los descosió con cuidado, y dejó un hilo negro en la costura. Acá no hay hilo negro.»'],
  },
  canon: {
    titulo: 'El tren que nunca llegó',
    retal: 'En Cañón Rojo esperan un tren desde antes de que hubiera pueblo. Alguien tendría que ir a ver por qué tarda.',
    pregunta: 'Preguntar por el tren',
    cuenta: ['«El primer tren salió hace muchísimo. El guarda se paró en el andén con su gorra, y ahí se quedó, esperando. Nunca llegó, y nunca avisaron.»', '«Pero esta semana el telégrafo empezó a sonar solo, siempre lo mismo. Si es lo que creo, hay que prender la máquina de la plaza: con su silbato encuentran la estación hasta en la bruma.»'],
    acepta: 'Voy a oír ese mensaje',
    pasos: ['Descifrá el mensaje del telégrafo', 'Encontrá las piezas de la locomotora', 'Sostené la presión de la caldera en la plaza', 'Contale a la jefa de estación lo del tren'],
    cierra: ['«Vino. Tarde, vacío y de humo, pero vino. Voy a tener que corregir el horario.»', '«Así que tenía el freno atado con un hilo negro. Acá usamos alambre. Alguien no quería que llegara a ningún lado.»'],
  },
  tinta: {
    titulo: 'Había una vez',
    retal: 'A Doña Viñeta se le escapó el principio de un cuento. Se metió en un dibujo, y hay que ir a buscarlo adentro.',
    pregunta: 'Preguntar por el cuento sin principio',
    cuenta: ['«Tengo un cuento buenísimo y no lo puedo contar. Se le fueron las tres primeras palabras: había, una, vez. Se escaparon adentro del dibujo, cada una a un cuadrito.»', '«Yo no entro, porque ya soy un dibujo y me quedaría a vivir. Vos tenés el tamaño justo. Eso sí, hace falta tinta fresca para abrir la hoja.»'],
    acepta: 'Voy a buscar la tinta',
    pasos: ['Conseguí un frasco de tinta fresca', 'Entrá en el dibujo y juntá las tres palabras', 'Entrá en el dibujo y juntá las tres palabras', 'Contale a Doña Viñeta cómo sigue el cuento'],
    cierra: ['«Queda perfecto. Mal, pero perfecto.»', '«¿Y la goma? Yo no dibujé ninguna goma. Mirá, dejó un hilo negro en el margen. Alguien quería que esto no empezara nunca.»'],
  },
  voltaje: {
    titulo: 'El sueño repetido',
    retal: 'El Núcleo de Voltaje sueña siempre lo mismo, y la ciudad no puede construir nada nuevo. Alguien con buena memoria le vendría bien.',
    pregunta: 'Preguntar por lo que sueña el Núcleo',
    cuenta: ['«El Núcleo sueña y nosotros construimos lo que sueña. Hace noventa y tres noches que sueña lo mismo. Ya tenemos noventa y tres bancos iguales.»', '«Diagnóstico: quiere decir algo y nadie se lo contesta. Nosotros no podemos: ya sabemos la respuesta, y eso no es escuchar. Hace falta una visita.»'],
    acepta: 'Yo lo escucho',
    pasos: ['Preguntá en el taller cómo se le contesta', 'Repetí las luces del sueño, en el Núcleo', 'Llevá la carga de poste en poste antes de que se apague', 'Contale a la voz del Núcleo qué había al final'],
    cierra: ['«Registro nuevo. Anoche el Núcleo soñó un tobogán. No sabemos qué es un tobogán. Estamos felices.»', '«La primera lámpara no se había quemado: tenía un hilo negro cortándole el paso. No figura en ningún inventario. Eso nos dio una sensación. La estamos clasificando.»'],
  },
  selva: {
    titulo: 'La que teje',
    retal: 'En la Selva Honda vive una tejedora de ocho patas, y dejó de bajar al pueblo. Hay que ir a verla sin asustarla. Y sin que te asuste.',
    pregunta: 'Preguntar por la tejedora',
    cuenta: ['«Hay una araña que teje desde antes que yo. Los puentes, las hamacas, hasta esta manta. Cada luna bajaba a buscar fruta. Hace tres que no baja.»', '«No es mala. Es tímida, y cuando se asusta te manda de vuelta envuelta en hilo, muy prolija. Seguile el rastro y acercate como se acerca la lluvia: despacio, y quedándote.»'],
    acepta: 'Voy a buscarla',
    pasos: ['Preguntá cómo se le sigue el rastro', 'Seguí las telas que dejó entre las ramas', 'Acercate a la tejedora sin que te vea moverte', 'Contale a la Abuela Liana por qué no bajaba'],
    cierra: ['«Así que estaba tejiendo un remiendo. Y nosotros pensando que era por la fruta.»', '«Ese hilo negro que te mostró no es de bicho ni de planta. Las raíces no lo quieren tocar. Donde aparece, la tela se abre, y ella lo sabe desde antes que nadie.»'],
  },
  noche: {
    titulo: 'El vals que quedó por la mitad',
    retal: 'En Noche Larga hay una novia que espera desde hace dos siglos. El novio está cerca, pero no encuentra la puerta.',
    pregunta: 'Preguntar por el baile',
    cuenta: ['«Hace doscientos años di una fiesta. En la mitad del vals, él se acordó del anillo, dijo «ya vuelvo» y salió. La música sigue parada en ese compás.»', '«No estoy enojada. Estoy intrigada. De noche lo oigo caminar allá afuera, dando vueltas. Alguien tendría que traerlo. Con cuidado: es muy vergonzoso desde que se murió.»'],
    acepta: 'Voy a traerlo',
    pasos: ['Preguntá por el novio a quien cuida el camposanto', 'Traé al novio hasta la plaza sin darte vuelta a mirarlo', 'Ensayá el vals con él, un paso por compás', 'Avisale a la Condesa que llegó'],
    cierra: ['«¿Ensayó? ¿Doscientos años tarde, y se puso a ensayar?» La Condesa se ríe, y en toda la casa se prende una vela. «Que suba. Y que se limpie los pies.»', '«Dice que no se perdió: que alguien ató el camino con un hilo negro, y todas las vueltas daban al mismo árbol. En esta casa el negro lo elijo yo, y ese hilo no es mío.»'],
  },
  palmares: {
    titulo: 'El loro que renunció',
    retal: 'En los Palmares, un loro renunció, y se llevó en la cabeza el lugar de un tesoro. Hay que contar pasos, y después convencerlo de que vuelva.',
    pregunta: 'Preguntar por el loro',
    cuenta: ['«¿Qué loro? Ah, ése. Renunció. Pedía dos días libres. ¡Dos! Yo se los firmé, ¿eh? Pero la hoja se perdió, y no me creyó.»', '«Desde entonces, a mi izquierda no dejo que se ponga nadie. No es que lo extrañe. Es que la izquierda es suya. Además se acuerda dónde enterramos el tesoro, y yo no.»'],
    acepta: 'Voy a buscarlo',
    pasos: ['Preguntale por el loro a quien atiende la taberna', 'Descifrá los acertijos del loro y contá los pasos', 'Convencé al loro de que vuelva', 'Avisale al capitán que vuelve el loro'],
    cierra: ['«¿Que vuelve? ¿Por el banquito? ¡Ja! ¡Por el banquito, dice!» El capitán se da vuelta un momento. Vuelve con los ojos colorados. «Es la sal.»', '«Esa hoja la dejé en su percha, yo mismo. Alguien la enterró y la ató con ese hilo negro. ¿Quién gana algo con que dos se queden sin hablar?»'],
  },
  escarcha: {
    titulo: 'El barco de la abuela',
    retal: 'En Escarcha hay un barco trabado en el hielo, y una jarl que no sabe cómo lo llevaba su abuela. Es para pensar primero y agarrarse fuerte después.',
    pregunta: 'Preguntar por el barco de la abuela',
    cuenta: ['«Mi abuela navegaba sobre la nieve. Sí, sobre. El último viaje lo dejó allá afuera, trabado en el hielo, y no hubo quien lo trajera.»', '«Dejó un tablero, al lado del salón. Tres mares. Decía que quien los cruzara iba a entender su barco: que sobre el hielo no se frena, se choca. Yo tiré el tablero dos veces. Las dos lo fui a buscar.»'],
    acepta: 'A ver ese tablero',
    pasos: ['Cruzá los tres mares del tablero', 'Andá hasta el barco y rompé el hielo que lo traba', 'Llevá el barco navegando sobre la nieve sin romper el casco', 'Mostrale el barco a la jarl'],
    cierra: ['La jarl le pasa la mano al casco. No dice nada por un rato, que en Escarcha es un discurso.', '«Llegó. Mi abuela tenía razón, y me da una rabia bárbara. Ese hilo negro no es de acá: acá se cose con tripa y con paciencia. Alguien no quería que este barco volviera.»'],
  },
  brasa: {
    titulo: 'El martillo que no para',
    retal: 'En Tierra Brasa hay una máquina vieja que no para de golpear, y nadie se le anima. Es una pelea. Mirale el brazo, no la cara.',
    pregunta: 'Preguntar por los golpes de la noche',
    cuenta: ['«¿Lo escuchaste? Es el Martillo Viejo. Lo hicieron para forjar, y forjó hasta que se fueron todos. Ahora le pega a lo que se le ponga adelante.»', '«Apagarlo no se puede: hay que templarlo. Tres veces, como al buen alambre. Está duro por todos lados, menos en el pecho, y el pecho lo abre sólo cuando se le clava el martillo. Hacelo errar.»'],
    acepta: 'Voy a templarlo',
    pasos: ['Andá a la fragua vieja y golpeá el yunque', 'Hacelo errar y pegale en el pecho mientras está clavado', 'Mirá qué tiene en el cuello', 'Contale a la forjadora por qué no paraba'],
    cierra: ['«¿Un solo golpe, y paró? Ese golpe lo sentí en los pies. Fue el mejor que se dio en esta tierra en cien años. No se lo digas a mi gente.»', '«A ver ese hilo. No se quema. Lo puse en la fragua, y no se quema. No me gusta nada lo que no se quema.»'],
  },
  umbria: {
    titulo: 'El que no puede dormir',
    retal: 'En Umbría hay un hongo grande que no se duerme, y no deja dormir a nadie. Es para ir despacio y con las orejas abiertas.',
    pregunta: 'Preguntar, bajito, qué pasa',
    cuenta: ['«Shh. Escuchá. ¿Oís? Tum, tum. Antes iba lento, y uno se dormía arriba. Ahora va apurado, y no pega un ojo ni la tierra.»', '«Es el Grande. Los brotes se escaparon de puro desvelo, y se escondieron. No los vas a ver: los vas a oír. Más fuerte, adelante. Más seguido, cerca. Y no corras, que tapa todo.»'],
    acepta: 'Voy en puntas de pie',
    pasos: ['Encontrá de oído a los tres brotes', 'Acompañá el latido del Grande hasta que se duerma', 'Desenrollale el hilo del tronco sin despertarlo', 'Contale a Don Micelio, bajito'],
    cierra: ['Don Micelio no dice nada. Cierra los ojos. El suelo late una vez, y pasa un rato larguísimo hasta la otra.', '«Ese hilo iba a la raíz. Si tiraban, nos quedábamos cada cual por su lado. Es lo peor que se le puede hacer a un hongo. Y a cualquiera.»'],
  },
  prisma: {
    titulo: 'La estrella impuntual',
    retal: 'En Prisma falta una estrella, y el visir está fuera de sí con mucha educación. Hay que dibujar con los ojos y después atajar lo que caiga.',
    pregunta: 'Preguntar por la estrella que falta',
    cuenta: ['«Llegaba tarde. Siempre. Cuatro minutos. Yo la anotaba con lápiz, para no ofenderla. Hace nueve noches no llegó.»', '«Las figuras se están borrando atrás de ella. Usá el astrolabio: te presta un pedazo de noche, a la hora que sea. Dibujalas con la mirada, de un solo trazo. El cielo no se dibuja dos veces por el mismo lado.»'],
    acepta: 'A mirar para arriba',
    pasos: ['Dibujá las tres figuras con el astrolabio', 'Atajá las estrellas que se caen', 'Encontrale el lugar a la estrella impuntual', 'Avisale al visir que volvió'],
    cierra: ['El visir mira la hora. Mira el cielo. Espera. «Cuatro minutos tarde», dice, y se le quiebra la voz. «Es ella.»', '«Un agujero con los bordes descosidos. Entonces no se nos cae el cielo: nos lo están sacando. Lo voy a anotar. Con tinta, esta vez.»'],
  },
  cerezo: {
    titulo: 'La taza que sobra',
    retal: 'En Valle Cerezo ponen siempre una taza de más, y ya nadie se acuerda para quién. Hace falta pensar, caminar parejo y soplar con cariño.',
    pregunta: 'Preguntar por la quinta taza',
    cuenta: ['«Son cuatro invitados. Pongo cinco tazas. La mano la pone sola, y yo no sé de quién es. Acá no olvidamos nombres. Éste nos lo sacaron.»', '«Hagamos el té como corresponde, y quizás vuelva. Los cuatro son quisquillosos con el lugar: está todo en la tarjeta. Después, el agua de la fuente. Traela como si durmiera.»'],
    acepta: 'Pongo la mesa',
    pasos: ['Acomodá las tazas como dice la tarjeta', 'Traé el té desde la fuente sin volcarlo', 'Llevá el farol sin nombre, a soplidos, hasta el último farolito', 'Contale a la maestra lo que había bajo la taza'],
    cierra: ['La maestra lava la quinta taza, la seca, y la vuelve a poner en la mesa. «Se queda», dice. «Ahora sé que no me equivocaba.»', '«A alguien le descosieron el nombre. Quizás no esconde el hilo: quizás es con lo único que cose. Si te lo cruzás, preguntale cómo toma el té.»'],
  },
};

/** Lo que dice cada quien al dar su paño, antes de su versión. */
export const PANOS = ['«¿El paño? Lo tengo, y bien guardado. Llevatelo, pero antes escuchá cómo fue de verdad.»', '«Mi abuela me lo dejó con una advertencia: no discutas con los otros dos. Discuto igual.»', '«Los demás te van a decir cualquier cosa. Yo también, pero la mía es cierta.»'] as const;
export const PIEZAS = [
  { nombre: 'La biela', detalle: 'Cayó del lado de afuera de la muralla', halla: 'Encontraste la biela. Pesa como si todavía empujara.' },
  { nombre: 'La válvula', detalle: 'Quedó tirada entre las rocas', halla: 'Encontraste la válvula. Tiene arena en todos lados, como corresponde.' },
  { nombre: 'El silbato', detalle: 'Está por esta zona: seguí el sonido', halla: 'Encontraste el silbato. Estaba sonando bajito, por las dudas.' },
] as const;
export const VAGON = ['El vagón está vacío. Los asientos, puestos para gente que nunca subió.', 'En el freno hay un hilo negro, atado con muchas vueltas. Lo cortás, y el tren suelta un suspiro largo de vapor.', 'En el último asiento hay una gorra de guarda. Es igual a la que está colgada en la estación.'] as const;
/** Cómo puede seguir el cuento. */
export const FINALES = [
  { texto: 'Había una vez alguien que cosía', dice: '«Alguien que cosía… pedazos de mundos. Mirá vos. ¿De dónde me suena?»' },
  { texto: 'Había una vez una puerta sin pared', dice: '«Y del otro lado, otra puerta. ¡Es una de enredos! Me encanta.»' },
  { texto: 'Había una vez, y todavía hay', dice: '«Todavía hay. Eso es hacer trampa, y es lo más lindo que escuché esta semana.»' },
] as const;
/** Lo que dice cada brote al arroparlo. */
export const BROTE = [
  ['Un hongo del alto de una bota te mira sin pestañear. Tiene pinta de no haber pestañeado en días.', '«Es que hace tum. Todo el tiempo tum. ¿Vos podrías dormir?» Le tapás los pies con tierra. Bosteza, y se hunde solo.'],
  ['«No soy yo, eh. Yo soy de dormirme enseguida. Es el Grande, que está nervioso, y abajo estamos todos atados a la misma raíz.»', 'Le das una palmadita en el sombrero. Suena a tambor chiquito. Después no suena más.'],
  ['«Algo le aprieta el tronco. Nos dijo que no era nada. Siempre dice que no es nada.»', '«Andá a verlo. Si lo acompañás un rato, afloja. No le hables: seguile el latido.»'],
] as const;
export const DORMIDO = ['La última vuelta cae al suelo sin ruido. El hongo grande suelta el aire, largo, y por primera vez en mucho tiempo el suelo late despacio.', 'El hilo negro queda en tus manos. No estaba puesto para atarlo a él: iba para abajo, a la raíz que los une a todos. Alguien quería desatarla de un tirón.', 'Alrededor, uno por uno, los hongos chicos apagan la luz.'] as const;
export const COLGADA = ['La estrella se acomoda, da dos vueltas, como los perros, y se queda. La balanza queda pareja. Allá arriba algo hace tic.', 'El hilo negro se te suelta de los dedos. No la sostenía: tiraba. Del otro lado no había cielo. Había un agujero prolijo, con los bordes descosidos.', 'Al lado de la estrella, en letra muy chica, alguien había anotado: «Llega tarde. No importa.»'] as const;
export const TAZA = ['Servís cuatro. Para la quinta alcanza justo. Nadie se sienta ahí, pero el almohadón se hunde un poco, como si probara.', 'Bajo la taza hay una cinta, de las que llevan un nombre bordado. Éste está tapado con hilo negro, puntada sobre puntada, hasta que no se lee nada.', 'Sacás el hilo con cuidado. Abajo no queda el nombre: quedan los agujeritos de la aguja. Alguien lo descosió antes de esconderlo. Igual merece su farol.'] as const;
export const FAROL_ARRIBA = ['El farol pasa el último farolito y ya no hace falta soplar. Sube solo, derecho, sin apuro.', 'No lleva nombre. En el papel, a contraluz, se ven los agujeritos de la aguja. Parecen estrellas, o un lugar guardado.', 'Allá abajo, en la casa de té, alguien apoya una taza vacía. No ves a nadie.'] as const;
/** Lo que dice quien le guarda el banquito al loro. */
export const TABERNERA = ['«¿El loro? Renunció con mucho ruido. Está en la plaza, haciéndose el interesante. Le sigo guardando el banquito, pero no se lo digas… Bueno, si hace falta, decíselo.»', '«Es quien se acuerda dónde está enterrado el tesoro. Lo dice en acertijos, para hacerse valer. Un paso, una baldosa. Donde te parezca, quedate quieto y cavás. Y te va a gritar, eso seguro.»'] as const;
/** Lo que aparece en cada pozo. */
export const POZO = [
  { halla: 'Una bota. La izquierda.', dice: '«¡Ésa es la bota! ¡Rrraaa! La marca de que vas bien. El capitán la busca hace nueve años.»' },
  { halla: 'Una botella con un mensaje: «Loro: no te vayas». Nunca la tiraron al mar.', dice: '«A ver… Letra del capitán. Qué raro. Se me metió arena en el ojo. En los dos. Seguí, seguí.»' },
  { halla: 'El cofre. Está atado con un hilo negro, y adentro hay una sola hoja, firmada: «Concedidos los dos días libres del loro».', dice: '«¿Firmada? ¿Estaba firmada? ¡Nueve años! Alguien la enterró para que no me enterara. ¡Rrraaa!»' },
] as const;
/** Lo que pide el loro para volver. Las respuestas salen de lo que se fue escuchando. */
export const PIDE = [
  { pide: '«Muy lindo el papel. Pero a ver si leíste. ¿Cuántos días libres dice?»', bien: 'Dos, y están firmados', mal: ['Uno, y agradecé', 'Todos los que quieras'], no: '«¡Mentira! ¡Rrraaa! Ni lo leíste. Empecemos de nuevo.»' },
  { pide: '«¿Y dónde me voy a sentar? Seguro que ya le dieron mi lugar a una gaviota.»', bien: 'La tabernera te guarda el banquito', mal: ['En el piso hay lugar', 'La gaviota es muy simpática'], no: '«¡Lo sabía! ¡Reemplazado! Empecemos de nuevo, que me ofendí.»' },
  { pide: '«¿Y él? ¿Por qué no vino él, eh? ¿Qué dice de mí?»', bien: 'Que la izquierda es tuya, y que ahí no deja poner a nadie', mal: ['Que así está más tranquilo', 'No dice nada'], no: '«Entonces no vuelvo. …Preguntame otra vez, por las dudas.»' },
] as const;
export const VUELVE = ['El loro mira para otro lado un rato largo. Se acomoda una pluma. Después otra.', '«Vuelvo. Pero que conste que es por el banquito.»', 'Y sale volando derecho al barco, gritando «¡Tierra!» aunque la tuviera abajo todo el tiempo.'] as const;
/** Lo que se encuentra en la vela del barco de la abuela. */
export const NAVE = ['El barco se frena solo delante del salón, como quien conoce el camino. La vela baja despacio.', 'En una punta, las puntadas de la abuela: chicas, parejas, con hilo claro. Y encima, otras: torcidas, de hilo negro, que ataban la vela al mástil para que no pudiera abrirse.', 'Las cortás. La vela respira hondo, como si hubiera estado esperando eso todo el invierno.'] as const;
export const VENCIDO = ['El martillo viejo se queda de rodillas. No está enojado. Nunca lo estuvo: le pega a lo que tiene adelante, porque es lo único que le enseñaron.', 'En el engranaje del cuello tiene un hilo negro, dado vuelta mil veces. No lo dejaba parar.', 'Lo sacás. Todo ese hierro suelta el aire junto. Después levanta el martillo, busca el yunque, y da un golpe. Uno solo, justo.'] as const;
/** Lo que cuenta quien ayuda en cada una de las otras historias, al empezar. */
export const TALLER = ['«El sueño son luces. Cuatro colores, siempre en el mismo orden, y cada vez una más. Te las puse alrededor del Núcleo, para que las toques.»', '«Mirá primero, repetí después. Si te equivocás no explota nada. Eso lo arreglamos el martes.»'] as const;
export const BOTICA = ['«¿La tejedora? Deja telas chiquitas entre dos ramas, para no perderse ella. Las huellas de al lado apuntan a la que sigue.»', '«Cuando la veas, esto: mientras teje, está de espaldas y podés avanzar. Si se frena, frená. Si se da vuelta, ni parpadees. Y no corras, que tiene oído en las ocho rodillas.»'] as const;
export const CAMPOSANTO = ['«Ah, el novio. Anda siempre por el mismo árbol, el pobre. Es buen muchacho, pero tiene una maña: si lo mirás cuando te sigue, se muere de vergüenza. Otra vez.»', '«Pedile que venga, date vuelta y caminá. Vas a oír los pasos. Si los oís, está. Si no los oís, esperalo, pero no mires. Los faroles del camino le sirven para no empezar de cero.»'] as const;
/** Lo que pasa cuando por fin se llega. */
export const PRIMERA = ['La primera lámpara de Voltaje es de cobre y está sola, en el medio de la nada. La carga le entra de golpe, y alumbra. Un segundo. Dos.', 'Ahí ves por qué estaba apagada: un hilo negro, finito, atado alrededor del filamento. Lo desatás y se te deshace en los dedos.', 'La lámpara alumbra una vez más, muy fuerte, y el filamento se suelta entero, sin romperse. En la ciudad, todas las luces parpadean juntas. Eso, en Voltaje, es un suspiro.'] as const;
export const TEJEDORA = ['La araña es grande como vos, y tiene los ojos de alguien que durmió poco. No te ata. Levanta una pata, y espera.', 'Atrás de ella hay una tela enorme, tendida sobre un agujero en el aire. Del otro lado no hay selva: hay nada. La remienda de día, y de noche algo la vuelve a cortar.', 'Te muestra lo que encontró en el borde: un hilo negro. Después saca de su propia tela uno claro, y te lo pone en la mano.'] as const;
export const NOVIO = ['Un traje sin nadie adentro, con galera, da vueltas alrededor de un árbol. Se para. Se acomoda el moño.', '«¿Usted va para la casa? Hace un rato que la busco. Doscientos años, me parece. Voy atrás suyo, si no le molesta. Pero no me mire, que estoy impresentable.»'] as const;

export const GUIA = ['«Sentate, que esto es largo de explicar y corto de hacer. El mundo está cosido con lo que quedó de otros, y quiero encontrar a quien lo cosió. Para llamarla hace falta una hebra de cada dominio.»', '«Una hebra no se compra: te la dan cuando fuiste parte de algo. Hay lugares donde ahora mismo hace falta una mano. Te digo tres; empezá por el que quieras, y cuando termines uno te cuento otro.»'] as const;
export const HILO_NEGRO = '«¿Hilo negro, en todos esos lados? Yo no uso hilo negro, y quien cosió esto tampoco. Guardá bien esas hebras. Hay alguien descosiendo.»';
