import type { Registro } from '../../motor/registro';
import type { Accion } from '../../motor/teclas';

/**
 * Todo lo que se puede hacer y cómo. En `como`, `{mochila}` es la tecla de esa acción y `{=id}`, lo que lleva la receta:
 * sale del registro, así no queda vieja. `de` son bloques o paquetes: sin ellos, el renglón no aparece.
 * GUIA.md se arma con esto: `npx vitest run tests/comienzo.test.ts -u`.
 */
export interface Cosa { que: string; como: string; de?: readonly string[] }
export interface Capitulo { nombre: string; cosas: readonly Cosa[] }

export const GUIA: readonly Capitulo[] = [
  { nombre: 'Lo básico', cosas: [
    { que: 'Moverte y mirar', como: '{avanzar}, {izquierda}, {atras} y {derecha} para caminar, el mouse para mirar. {correr} para correr; también con Ctrl o tocando dos veces {avanzar}. El juego entra solo en pantalla completa: si no, el navegador usa Ctrl+W para cerrar la pestaña. Para salir, mantené Esc; para que no entre más, el botón del menú. Con {agacharse} te agachás: no te caés de los bordes y no asustás a los animales.' },
    { que: 'Saltar y planear', como: '{saltar} para saltar. Con un ala puesta, mantenelo apretado en el aire para planear. En una columna de aire, te sube.' },
    { que: 'Romper y poner', como: 'Clic izquierdo mantenido para picar; pasá por encima de lo que cae para guardarlo. Clic derecho para poner lo que llevás en la mano.' },
    { que: 'Usar y hablar', como: 'Clic derecho sobre una persona, un animal, un mueble o una máquina. También sirve para comer lo que tengas en la mano.' },
    { que: 'Fabricar cosas', como: 'Abrí la mochila con {mochila}. La tabla de 2 × 2 alcanza para lo simple. Para el resto hacé una mesa de trabajo ({=mesa:trabajo}) y usala con clic derecho. En «Recetas» buscás cualquier cosa y ves cómo se hace.', de: ['mesa:trabajo'] },
    { que: 'Guardar lo que sobra', como: 'Un cofre de madera ({=baules:cofre}) guarda 27 montones. Dos pegados forman uno grande.', de: ['baules:cofre'] },
    { que: 'Tirar algo', como: '{tirar} tira uno de lo que llevás en la mano; si lo mantenés, todo.' },
    { que: 'Ver el mapa y seguir un lugar', como: '{mapa} abre el mapa, el cuaderno y las misiones. Elegí un lugar y la brújula de arriba te lo señala. Doble clic pone una marca tuya. El buscador encuentra lo importante, y «Detalles» muestra cuevas, ruinas, animales y comercios.', de: ['mapa'] },
    { que: 'Cambiar teclas, sonido y gráficos', como: 'Esc y después Configuración. Ahí también se descarga una copia de la partida.' },
    { que: 'Tener varios mundos', como: 'Esc y después Mis mundos. Al empezar uno nuevo, el que estabas jugando queda guardado ahí. Lo abrís cuando quieras y sigue como lo dejaste.' },
    { que: 'Recorrer el Mundo Cosido', como: 'Las partidas nuevas empiezan en una isla en el medio de trece dominios, cada uno de un universo distinto; las que ya tenían nueve los conservan. Se cruza de uno a otro caminando por las puntadas, los hilos rojos gigantes. Los cinco faros están en cinco dominios. En los huecos donde se juntan las telas hay minas, templos y mazmorras. Cada dominio tiene su ciudad, con gente, casas en venta y trabajo: Alta Corona, Ciudad Voltaje, Última Parada, Raíz Honda en la Selva, Villa Vigilia en Noche Larga, Puerto Sal en los Palmares, Borrador en Tinta, un puerto nevado en Escarcha, y las de los hongos en Umbría, los cristales en Prisma, los pétalos en Valle Cerezo y las fraguas en Tierra Brasa.', de: ['cosido'] },
    { que: 'Seguir la historia de un dominio', como: 'En La Costura, Retal te dice por dónde empezar y te lo marca en la brújula. Son doce historias cortas, y te ofrece de a tres. En La Corona, un estandarte en tres pedazos: escuchá las tres versiones, deducí el orden e izalo tirando de la soga cuando no sopla. En Cañón Rojo, un tren que nunca llegó: descifrá el telégrafo, encontrá tres piezas (la última, de oído) y sostené la presión de la máquina con carbón y válvula. En Tinta, un cuento sin principio: entrás en un dibujo y juntás tres palabras antes de que lo borren. En Voltaje, un sueño que se repite: copiás las luces del Núcleo y llevás su carga corriendo de poste en poste. En la Selva Honda, una tejedora gigante y tímida: seguís las huellas de tela en tela y avanzás sólo mientras teje de espaldas. En Noche Larga, un vals por la mitad: traés al novio hasta la plaza sin darte vuelta a mirarlo, y ensayan un paso por compás. En los Palmares, un loro que renunció: descifrás sus acertijos, contás los pasos desde su percha y cavás quedándote quieto; al final hay que convencerlo. En Escarcha, el barco de la abuela: cruzás tres mares en un tablero donde nada frena hasta chocar, y después lo traés navegando sobre la nieve (A y D). En Tierra Brasa, un martillo que no para: lo hacés errar y le pegás en el pecho mientras está clavado. En Umbría, un hongo que no se duerme: buscás brotes de oído (más fuerte, adelante; más seguido, cerca), lo arrullás tocando con cada latido y le desenrollás un hilo caminando alrededor. En Prisma, una estrella que falta: dibujás figuras con la mirada, de un solo trazo, atajás las que caen y le buscás su lugar. En Valle Cerezo, una taza que sobra: acomodás a los invitados con tres pistas, traés el té sin volcarlo y llevás un farol de papel a soplidos. Cada una da monedas, confianza sin enojar al rival y la hebra de ese dominio. Si te vas por la mitad no se pierde nada.', de: ['relatos'] },
    { que: 'Tratar con los señores', como: 'Cada dominio tiene quien lo gobierna: en su ciudad, o en una sede que marca el mapa. Hablale para hacerle un encargo por día: llevarle cosas, una carta o atar su pendón en la frontera del rival. Ayudar a uno acerca a su amigo y aleja a su rival. Con 45 de confianza podés jurar una alianza, que da un don, un tributo por día y mejores precios. Con los dos rivales a la vez no se puede, salvo que Retal, en La Costura, los siente a cenar: hace falta que los dos te abran la puerta, y 60 monedas. Si un dominio te pone en la lista negra, ahí te cobran más y una patrulla te saca un peaje, pero nunca te lastima. Se arregla pagando las paces o dejando pasar los días.', de: ['senores'] },
    { que: 'Cruzar por los pasos', como: 'Cerca de tu casa hay cinco aros cosidos, uno por faro. Al encender un faro, el suyo se abre: lo cruzás caminando y salís al lado de ese faro. Sirve también para volver.', de: ['senores'] },
    { que: 'Pelear en la frontera', como: 'Cada tantos días, dos dominios rivales se miden en una orilla. Avisan con dos días y el campo aparece en el mapa. Andá de mañana y hablá con quien lleva el pendón del lado que elijas, sea cual sea. Hay tres pendones: un lado toma uno cuando tiene más gente alrededor, y vos contás por dos. Gana quien llega primero a 100 puntos. Se pelea con almohadones: a quien no puede más lo sientan un rato, y vuelve. Ganar da 45 monedas, confianza y, la primera vez con cada dominio, su estandarte o su cartel. Perder también suma un poco, y faltar no enoja a nadie. Si los dos lados te abren la puerta, les podés proponer que coman juntos. A cualquier señor le podés pedir una batalla para mañana, o que no te avisen más.', de: ['fronteras'] },
    { que: 'Llegar a la otra punta del hilo negro', como: 'En cada historia de un dominio queda un hilo negro. Con todas terminadas, llevale los hilos a Retal. Primero hay que perseguir a quien descose: acercate a pie, corré y saltá los hilos que deja cruzados en el camino. Si se aleja demasiado, te espera más atrás. Después hay un duelo de tres rondas: pegale a la aguja con clic izquierdo cuando está cerca, y vuelve. Si te toca no saca vida, pero la ronda empieza de nuevo. Al final elegís: coserlo al mundo, con un nombre nuevo, o cerrar el agujero. Las dos pagan lo mismo, ninguna toca lo que construiste, y si cerraste podés volver a abrir. No hace falta para llamar a la Costurera, pero ella lo nota.', de: ['nadie'] },
    { que: 'Decidir qué hacer con el mundo', como: 'En La Costura, preguntale a Retal quién cosió el mundo. Para llamar a la Costurera hacen falta una hebra de cada señor y los cinco faros encendidos. Cada dominio la da al terminar su historia; si en tu mundo su ciudad no está en pie, alcanza con 20 de confianza. Una hebra dada no se pierde. Después cae una aguja gigante cerca de Retal, y ahí esperan todos los señores y ella. Elegís una de tres salidas y das la vuelta a la ronda, pasando al lado de cada señor. Descoser: se van los arcos del cielo y las batallas, y queda una puerta a cada dominio. Dejarlo como está: el mapa no cambia, hay un retazo por día y las batallas pagan 25 monedas más. Gobernarlo: el hilo se vuelve de oro, todos los rivales quedan en tregua, y cada día hay un tributo y un pleito para decidir. Cada salida da un don. Nada de lo que construiste se toca, los puentes quedan siempre, y podés cambiar de idea hablando con ella.', de: ['costurera'] },
    { que: 'Construir sin límites', como: 'Esc y después Modo creativo. Es una partida aparte: la tuya no se toca.' },
  ] },
  { nombre: 'Herramientas y minerales', cosas: [
    { que: 'Pico de madera', como: 'Lleva {=herramientas:pico-madera}. Saca piedra y carbón.', de: ['herramientas:pico-madera'] },
    { que: 'Pico de piedra', como: 'Lleva {=herramientas:cincel}. Saca cobre y hierro.', de: ['herramientas:cincel'] },
    { que: 'Pico de hierro', como: 'Lleva {=maquinas:pico}. Saca oro y diamantes.', de: ['maquinas:pico'] },
    { que: 'Encontrar minerales', como: 'Cavá hacia abajo en la piedra. El carbón aparece desde los 3 bloques de profundidad, el cobre desde los 4, el hierro desde los 6 y el diamante desde los 11, en las islas grandes.', de: ['supervivencia:mineral-cobre'] },
    { que: 'Fundir metales', como: 'Hacé un horno ({=maquinas:horno}). Abrilo con clic derecho: el mineral en bruto va arriba y la leña o el carbón, abajo. Con Shift + clic cada cosa va sola a su lugar. Los lingotes te esperan adentro. También hace vidrio con arena rosa.', de: ['maquinas:horno'] },
    { que: 'Hacer lámparas', como: 'Llevan {=base:lampara}. Donde hay luz, los monstruos no salen.', de: ['base:lampara', 'maquinas:carbon'] },
    { que: 'Encantar herramientas', como: 'Hacé una mesa de encantamientos ({=experiencia:mesa}) y usala con la herramienta en la mano. Cuesta niveles y monedas. Con estantes con libros cerca se llega más alto.', de: ['experiencia:mesa'] },
    { que: 'Aprender habilidades', como: 'Con la experiencia ganás puntos. {habilidades} abre el árbol para repartirlos. En la otra pestaña están los talentos, que suben solos al practicar.', de: ['habilidades', 'talentos'] },
  ] },
  { nombre: 'Casa y pueblo', cosas: [
    { que: 'Tener tu casa', como: 'Plantá un estandarte. Cerca, hacé una pieza cerrada con techo, una puerta ({=pueblo:puerta}), una lámpara y una cama ({=pueblo:cama}), con 6 lugares de piso como mínimo. Ahí dormís y reaparecés.', de: ['pueblo:estandarte', 'pueblo:cama', 'pueblo:puerta'] },
    { que: 'Dormir', como: 'Clic derecho en tu cama desde que anochece. Te despertás a la mañana con toda la vida.', de: ['pueblo:cama'] },
    { que: 'Traer vecinos', como: 'Cada cama libre, en tu casa o en otra, trae a alguien. Hacen falta 4 lugares de piso por cama.', de: ['pueblo:cama'] },
    { que: 'Que trabajen', como: 'Poné un almacén ({=pueblo:almacen}) y un puesto de trabajo por vecino ({=pueblo:puesto}). Comen del almacén: dejales comida.', de: ['pueblo:almacen', 'pueblo:puesto'] },
    { que: 'Vender lo que produce tu pueblo', como: 'Poné un mercado ({=pueblo:mercado}). Trae pedidos nuevos cada mañana.', de: ['pueblo:mercado'] },
    { que: 'Fundar otro pueblo y unirlos', como: 'Cuando el primero tenga 3 vecinos, plantá otro estandarte ({=pueblo:estandarte}) en otra isla. Con un muelle en cada uno ({=pueblo:muelle}) hay barcos de carga y viajes.', de: ['pueblo:muelle', 'pueblo:estandarte'] },
    { que: 'Darle un estilo a tu pueblo', como: 'Llegá a 2 corazones de amistad con una ciudad o terminá su historia. Después tocá tu estandarte: la gente se viste y vive como ahí, y podés encargar edificios.', de: ['estilos'] },
    { que: 'Mejorar tu casa', como: 'Tiene nota por tamaño, luz, muebles y adornos. El libro de visitas ({=casa:libro}) dice qué le falta. En una casa linda comer y dormir rinde más, y vienen visitas.', de: ['casa:libro'] },
    { que: 'Hacer escaleras y techos', como: 'En la mesa de trabajo, con madera, piedra o ladrillo. Se acomodan según hacia dónde mirás.', de: ['formas'] },
  ] },
  { nombre: 'La gente', cosas: [
    { que: 'Hacer amigos', como: 'Clic derecho sobre alguien que ya conozcas abre la rueda: charlar, contar un chiste, elogiar, escuchar, jugar, abrazar o regalar. No repitas siempre lo mismo.', de: ['trato'] },
    { que: 'Encargos de Tila, Ormo, Pipa y Lirio', como: 'Viven en islas distintas. Hablales y cumplí lo que piden: dan corazones de vida, un manto para planear y más.', de: ['habitantes'] },
    { que: 'Viajar acompañado', como: 'A un vecino con 2 corazones podés pedirle que viaje con vos: explora, construye o pelea. Hasta tres a la vez.', de: ['companeros'] },
    { que: 'Ponerte de novio o novia', como: 'Con un vecino de tu pueblo: coqueteá desde la rueda y salgan en citas. Con 3 corazones y bastante chispa, o con 5 corazones, elegí «¿Somos novios?».', de: ['hogar'] },
    { que: 'Casarte', como: 'Con 5 corazones, un anillo ({=pueblo:anillo}) y otra cama en tu casa, charlá con tu novio o novia y elegí «Proponerle compartir la vida». Después, de día, desde «Nosotros» se organiza el casamiento en el estandarte.', de: ['pueblo:anillo', 'hogar'] },
    { que: 'Convivir', como: 'En la rueda de tu pareja, «Nosotros»: reparto de tareas, comidas en familia y hablar cuando algo anda mal. Un gesto por día alcanza para estar bien. Si se cocina, cada mañana hay un plato en la mesa.', de: ['hogar'] },
    { que: 'Tener o adoptar hijos', como: 'Hace falta una cama libre en tu casa. En pareja, charlando: «Agrandar la familia». Sin pareja, usá un diario ({=pueblo:diario}) y elegí «Adoptar».', de: ['pueblo:diario', 'hogar'] },
    { que: 'Criar', como: 'En su rueda, «Pasar un rato»: leer, construir, correr o cantar, dos cosas por día, y salir de paseo. Lo que más le enseñes decide su oficio y qué tan bien lo hace al crecer.', de: ['hogar'] },
    { que: 'Invitar a comer, a una cita o a una fiesta', como: 'A comer y a una cita se invita desde la rueda. La fiesta, desde el libro de visitas: de día, con una casa linda, dos vecinos y una porción de comida por invitado.', de: ['social'] },
    { que: 'Cumplir deseos y sueños', como: '{deseos} muestra los tres deseos de hoy y te deja elegir un sueño grande, con premios que quedan para siempre.', de: ['deseos'] },
    { que: 'Cambiar cómo sos', como: '{personaje} abre tu cara, tu nombre, tu ropa y tu forma de ser.', de: ['personaje'] },
  ] },
  { nombre: 'Estar bien', cosas: [
    { que: 'Las cinco barras', como: 'Comida, energía, diversión, compañía e higiene, abajo a la izquierda. Nunca sacan vida: con buen ánimo rendís más, y si algo se vacía andás más lento.', de: ['necesidades'] },
    { que: 'Comer', como: 'Con la comida en la mano, clic derecho. Lo cocinado llena más.' },
    { que: 'Cocinar', como: 'Hacé un hogar a leña ({=muebles:hogar}). Con un ingrediente en la mano, clic derecho; podés agregar hasta dos más. Sacalo cuando esté, antes de que se queme.', de: ['muebles:hogar', 'cocina'] },
    { que: 'Bañarte', como: 'Nadá un rato, usá un lavamanos ({=necesidades:lavamanos}) o una tina ({=necesidades:tina}).', de: ['necesidades:tina', 'necesidades:lavamanos'] },
    { que: 'Divertirte', como: 'Tocá la guitarra ({=necesidades:guitarra}), jugá en la mesa de juegos ({=necesidades:tablero}), leé, pescá o planeá.', de: ['necesidades:guitarra', 'necesidades:tablero'] },
    { que: 'Aguantar el frío', como: 'Acercate a un fuego, entrá bajo techo, usá ropa de lana o tomá mate. Mojarte lo empeora.', de: ['temperatura'] },
    { que: 'Aguantar el calor', como: 'Buscá sombra o agua, usá ropa liviana y llevá una cantimplora ({=temperatura:cantimplora}). La lana y la armadura lo empeoran.', de: ['temperatura:cantimplora'] },
  ] },
  { nombre: 'Huerta y animales', cosas: [
    { que: 'Plantar', como: 'Arándano, zanahoria y diente de león van directo en el pasto: clic derecho con la semilla. De cada fruto salen 2 semillas.', de: ['jardin'] },
    { que: 'Labrar la tierra', como: 'Trigo, papa, tomate, maíz y otras piden tierra labrada. Usá la azada ({=jardin:azada}) sobre el suelo, a menos de 4 bloques del agua. Al labrar aparecen semillas.', de: ['jardin:azada'] },
    { que: 'Regar', como: 'Con un balde ({=liquidos:balde}) llevás agua. Los canales ({=liquidos:canal}) la llevan solos desde una laguna o un pozo ({=liquidos:pozo}).', de: ['liquidos:balde', 'liquidos:canal', 'liquidos:pozo'] },
    { que: 'Hacer un invernadero', como: 'Un lugar cerrado con al menos la mitad del techo de vidrio. Todo crece más rápido, también de noche, pero hay que regar.', de: ['granja'] },
    { que: 'Criar animales', como: 'Hacé un corral con cercas ({=corral:cerca}). Las gallinas y los conejos se quedan con vos si comen de tu mano; acercate agachado. Las gallinas quieren semillas y los conejos, zanahorias o arándanos.', de: ['corral:cerca'] },
    { que: 'Vacas, ovejas y cabras', como: 'Convidales trigo. La vaca se ordeña con un balde y la oveja se esquila con una tijera ({=granja:tijera}).', de: ['granja:tijera'] },
    { que: 'Juntar miel', como: 'Poné una colmena ({=corral:colmena}) cerca de plantas crecidas.', de: ['corral:colmena'] },
    { que: 'Tener un ciervo para montar', como: 'De día, acercate agachado con arándanos en la mano. Después de comer varias veces se deja montar.', de: ['criaturas'] },
    { que: 'Hacerte amigo de una urraca', como: 'Dejale arándanos en el piso varias veces. Después junta lo que queda lejos y te hace regalos.', de: ['criaturas'] },
    { que: 'Pescar', como: 'Con la caña ({=pesca:cana}), clic derecho desde un borde hacia la bruma. Cuando el corcho se hunda, clic; mantené para recoger y soltá cuando el pez tire.', de: ['pesca:cana'] },
  ] },
  { nombre: 'Viajar', cosas: [
    { que: 'Conseguir un ala', como: 'Cosela en la mesa ({=ala:ala}) y ponétela con clic derecho: es para siempre. El manto de Pipa también sirve. Las partidas de antes ya la tienen.', de: ['ala:ala'] },
    { que: 'Cruzar a otra isla', como: 'Un puente de bloques, planeando desde un lugar alto o por las columnas de aire, que unen todas las islas.' },
    { que: 'Encender los cinco faros', como: 'Buscá los haces de luz. Cada faro pide 20 monedas: clic derecho para encenderlo. La bruma retrocede y pasás a reaparecer ahí.', de: ['faros'] },
    { que: 'Aprender magia', como: 'Quedate un momento al lado de un faro encendido: el primero te da una varita, y cada uno enseña un hechizo. Con la varita en la mano, clic derecho lo lanza y {magia} abre la rueda para elegir otro. Si la perdés, {magia} al lado de un faro te da otra.', de: ['magia'] },
    { que: 'Aprender magia en las ciudades', como: 'Con la varita ya tuya, hacete amigo de la gente de las ciudades y preguntales por la magia. Con 2 corazones enseñan un hechizo y con 4, otro. Escarcha: congelar monstruos y tender puentes de hielo. Bosque: hacer crecer plantas y agarrar monstruos con raíces. Hongos: dormir monstruos y oír cofres y criaturas. Prisma: un escudo de luz y un salto corto. Volcanes: bola de fuego y fundir sin horno. Cerezos: curarte y un farol que te guía. Volcanes y Cerezos aparecen en los archipiélagos que siguen al primero.', de: ['magia'] },
    { que: 'Usar mejor la magia', como: 'Los hechizos gastan fulgor, la barra al lado de la mochila. Vuelve rápido al sol o cerca de una lámpara, más rápido junto a un faro y lento a oscuras. Cada hechizo mejora dos veces al usarlo.', de: ['magia'] },
    { que: 'Trabajar de mago', como: 'En el tablero azul de cada ciudad hay un encargo de magia por día para quien sabe el hechizo que piden: encender faroles, juntar papeles, soplar humo, revivir macetas o enfriar pescado. Acercate a cada luz y lanzalo.', de: ['magia', 'trabajos'] },
    { que: 'Batirte a duelo', como: 'De día, preguntá en una ciudad quién se anima. Son chispas que no lastiman: gana quien toca tres veces. Cuando a tu rival se le junta luz en la mano, corréte al costado. Cada vez que ganás, la próxima sale alguien mejor.', de: ['magia', 'ciudades'] },
    { que: 'Hacer magia delante de la gente', como: 'Los hechizos lindos les gustan, y una vez por día te quieren un poco más. Si les tirás chispas o fuego cerca se enojan, y a la segunda llaman a la guardia. Con un monstruo cerca nadie se queja.', de: ['magia', 'guardias'] },
    { que: 'Conseguir una varita legendaria', como: 'Son cuatro, y en la mano hacen algo más. La de lucero ({=magia:varita-lucero}) recarga de noche a cielo abierto. La del sol la guarda el Faraón y gasta menos; la del Guardián, el de la mazmorra, y pega más fuerte: si ya los venciste, esperá a que vuelvan. La del Círculo mejora un grado cada hechizo.', de: ['magia', 'magia:varita-lucero'] },
    { que: 'Pelear con el Mago del Círculo', como: 'Con los cinco faros y cuatro hechizos de las ciudades, andá de noche al Círculo de Piedras, en la sabana de los confines, y hacé Luz en el medio. Sólo lo toca la magia. Si junta luz en la varita, corréte; si el piso se pone rojo, salí de ahí.', de: ['magia', 'confines'] },
    { que: 'Encender la Sexta Llama', como: 'Ganale al Mago del Círculo, terminá la historia de Serena y volvé de noche con sus llaves encima: hacé Luz en el medio. Te da más fulgor y un hechizo que cura y aleja monstruos.', de: ['magia', 'confines', 'ciudades'] },
    { que: 'Gancho', como: 'Lleva {=gancho:gancho}. Clic derecho: se clava y te arrastra. {saltar} te suelta.', de: ['gancho:gancho'] },
    { que: 'Barco volador', como: 'Lleva {=barco:barco}. Los engranajes están en los cofres de las ruinas, o se hacen con {=maquinas:engranaje}. Se apoya con clic derecho y se guarda a golpes.', de: ['barco:barco', 'maquinas:engranaje'] },
    { que: 'Bicicleta, moto y avioneta', como: 'Se compran en las ciudades por 150, 800 y 2600 monedas. Se apoyan con clic derecho y se guardan a golpes.', de: ['vehiculos'] },
    { que: 'Llegar a los confines', como: 'Más allá de las últimas islas hay ocho tierras enormes: sabana, selva, cañón y palmares. Cada una guarda una maravilla: acercate y te llevás 25 monedas.', de: ['confines'] },
    { que: 'Ir a otros archipiélagos', como: 'Llevá el barco hasta el final de las islas. Antes hacé una bengala ({=horizonte:bengala}): te trae de vuelta.', de: ['horizonte:bengala', 'barco'] },
    { que: 'Teletransportarte', como: 'Se hacen de a dos ({=teletransporte:teletransportador}). Poné uno en cada punto y parate encima.', de: ['teletransporte:teletransportador'] },
    { que: 'Reconstruir el Gran Faro', como: 'Es la torre en ruinas marcada en el mapa. Al lado de la puerta están los planos con lo que pide cada etapa. Terminado, se viaja entre faros encendidos.', de: ['granfaro'] },
  ] },
  { nombre: 'Ciudades y dinero', cosas: [
    { que: 'Conocer pueblos y ciudades', como: 'Están en las islas grandes de afuera. Hay seis culturas distintas y cada una guarda una historia: empezá hablando con la gente de la plaza.', de: ['ciudades'] },
    { que: 'Ganarte la amistad de una ciudad', como: 'Hablá con quien la representa: tiene trueques, encargos, regalos y misiones. Con más corazones se abren más cosas.', de: ['vecindad'] },
    { que: 'Unir las seis historias', como: 'Cada ciudad que termina su historia da un pedazo de la misma carta. Con los seis se sabe qué pasó la noche antes de la bruma.', de: ['ciudades'] },
    { que: 'Trabajar', como: 'Buscá el tablero azul al lado de la taberna: repartos, pasajeros, recompensas por monstruos y encargos para quien sabe magia. Cada oficio tiene 5 niveles.', de: ['trabajos'] },
    { que: 'Comprar casas y negocios', como: 'En el cartel de la puerta. Hace falta 1 corazón de amistad para una casa y 2 para un negocio. Un negocio junta monedas todos los días: pasá a buscarlas.', de: ['propiedades'] },
    { que: 'Abrir tu propio local', como: 'Una pieza cerrada con techo, puerta y lámpara, y un mostrador adentro ({=negocio:mostrador}). Elegí el rubro, llená el depósito y atendé.', de: ['negocio:mostrador'] },
    { que: 'Comprar ropa y muebles', como: 'El cartel bordó es la tienda de ropa y el verde, la mueblería.', de: ['ropa', 'muebleria'] },
    { que: 'Hacerte famoso', como: 'Con trabajos, propiedades, faros, jefes, tu casa, tu música y tu ropa. La fama baja los precios y sube lo que te pagan.', de: ['fama'] },
    { que: 'Ir al mercado y a la fiesta', como: 'Cada ciudad tiene un día de mercado y una noche de fiesta cada siete días. El cuaderno dice qué hay hoy.', de: ['plaza'] },
    { que: 'Vender en el puerto', como: 'Poné un mercado del puerto ({=puerto:mercado}) junto a un canal o una laguna. Cada mañana encargan cosas, y cada 4 mañanas hay feria.', de: ['puerto:mercado', 'feria'] },
    { que: 'El gran golpe', como: 'Es optativo. Hablá con quien espera cerca de una taberna: se mira el lugar, se elige cómo entrar y se va de noche.', de: ['golpe'] },
    { que: 'Escapar de la guardia', como: 'Sale si rompés cosas de una ciudad o asustás a la gente con un vehículo o con magia. Escondete agachado, cambiate de ropa donde no te vean o pagá la multa.', de: ['guardias'] },
  ] },
  { nombre: 'Aventura', cosas: [
    { que: 'Prepararte para pelear', como: 'Espada de piedra ({=herramientas:espada}), escudo ({=supervivencia:escudo}) y arco ({=supervivencia:arco}). Con lingotes de cobre o hierro, o con diamantes, se hace armadura.', de: ['herramientas:espada', 'supervivencia:escudo', 'supervivencia:arco'] },
    { que: 'Pasar la noche', como: 'Salen murciélagos, errantes y esqueletos, lejos de la luz. Quedate cerca de lámparas o dormí. Todos avisan antes de pegar: correte.', de: ['jirones'] },
    { que: 'Buscar cofres en las ruinas', como: 'Hay ruinas en muchas islas. Clic derecho en el cofre: monedas, engranajes y a veces un mapa del tesoro.', de: ['cofres'] },
    { que: 'Bajar a las cuevas', como: 'Están debajo de las islas grandes y se entra por una espiral. Llevá luz. Si seguís al tritón que brilla, te lleva hasta el cofre.', de: ['cuevas'] },
    { que: 'Minas, templos y mazmorras', como: 'Cada archipiélago tiene cuatro, con trampas, un jefe y tesoros. Un mapa del tesoro marca el más cercano.', de: ['estructuras'] },
    { que: 'Liberar a la ballena', como: 'Encendé los cinco faros y volvé a tocar uno. Andá con la vida llena, comida y una buena arma.', de: ['hondo'] },
    { que: 'Bajar a Las Brasas', como: 'Poné 12 piedras refractarias ({=brasas:refractaria}) en el piso, 3 por lado, alrededor de un hueco de 3 × 3. Volcá un balde de lava, usá el fuelle y tirate.', de: ['brasas:refractaria'] },
    { que: 'Bajar al Mar Hondo', como: 'Igual, con 12 piedras de marea ({=mar:marea}), un balde de agua y la caracola ({=mar:caracola}). El arrecife se recorre sin traje; más abajo hace falta.', de: ['mar:marea', 'mar:caracola'] },
    { que: 'Subir a las montañas', como: 'Están en las tierras altas de más afuera. Llevá abrigo y un piolet ({=altura:piolet}) para trepar paredes.', de: ['altura:piolet'] },
    { que: 'Enfrentar al dragón', como: 'Duerme en la cumbre más alta, y cada seis días sale a cazar: a la mañana se ve humo. Salí de los círculos rojos o metete bajo techo. Pegale de costado cuando baja a descansar; el frío le hiela las alas. Con sus escamas se hacen un escudo ({=dragon:escudo}) y un peto ({=dragon:peto}).', de: ['dragon', 'dragon:escudo', 'dragon:peto'] },
    { que: 'Montar tu propio dragón', como: 'Al vencer a uno queda un huevo. Ponelo a menos de 4 bloques de un hogar, una fogata o lava y esperá cerca medio día. A la cría dale tres pescados, dejando que le vuelva el hambre, y ya se deja montar: vuela hacia donde mirás y el clic izquierdo echa fuego. El cuerno ({=dragon:cuerno}) lo llama desde lejos.', de: ['dragon', 'dragon:cuerno'] },
    { que: 'Noches especiales', como: 'La segunda noche y después cada dos o tres pasa algo: lluvia de estrellas, peces que saltan o marea de bruma.', de: ['noches'] },
  ] },
  { nombre: 'El reino', cosas: [
    { que: 'Entrar al servicio de la Corona', como: 'De día, buscá al heraldo en la plaza de una ciudad. Te dice qué falta para el rango que sigue: escudero, caballero y señor de tus tierras.', de: ['reino'] },
    { que: 'Competir en los torneos', como: 'Se anotan con el heraldo: arco, espada y, desde escudero, justa a caballo. Nadie pierde vida. Cada premio se cobra una vez por día, y cada vez que ganás sale un rival mejor.', de: ['reino'] },
    { que: 'Ganar una justa', como: 'Apuntá con la mira al escudo del rival hasta que se crucen. Con clic derecho te cubrís poco más de un segundo: levantá el escudo justo antes del choque. Agachándote, abandonás.', de: ['reino'] },
    { que: 'Forjar armas', como: 'Poné un yunque ({=herreria:yunque}) a menos de 6 bloques de un horno y elegí la pieza. Clic derecho cuando la aguja pase por la marca. La lanza llega lejos y al galope pega más, la maza es lenta y barre, y la ballesta usa flechas.', de: ['herreria:yunque'] },
    { que: 'Tener un caballo', como: 'La Corona te lo da cuando te nombra caballero. El silbato ({=reino:silbato}) lo trae desde donde esté; agachado y con clic derecho, espera o te sigue.', de: ['reino:silbato'] },
    { que: 'Levantar tu castillo', como: 'Poné un trono ({=reino:trono}) en un salón cerrado, con puerta y lámpara. Alrededor, una muralla de 3 bloques o más y torres de 7 o más. Clic derecho en el trono: te dice qué falta. Sólo cuenta lo que ponés vos.', de: ['reino:trono'] },
    { que: 'Poner tus colores', como: 'Los elegís al jurar como escudero y se cambian con el heraldo. Los pendones ({=reino:pendon}) salen con ellos y suman en el castillo.', de: ['reino:pendon'] },
    { que: 'Vivir de tus tierras', como: 'Desde que sos señor, el castillo junta un tributo por día, hasta cinco días, y tiene guardia propia. Se retira en el trono.', de: ['reino:trono'] },
    { que: 'Traer gente a tus tierras', como: 'Cuando seas señor, hacé casas a menos de 48 metros del trono, con puerta, lámpara y jergones de paja ({=feudo:jergon}). Cada jergón trae a alguien: hasta 4 con un fortín, 6 con un castillo y 8 con un gran castillo.', de: ['feudo:jergon'] },
    { que: 'Darles trabajo', como: 'Un espantapájaros ({=feudo:espantapajaros}) marca un campo: cosechan lo que sembraste alrededor. La muela ({=feudo:muela}) hace harina y el banco de cantero ({=feudo:cantera}) saca piedra y carbón. Todo va al granero, y de ahí comen.', de: ['feudo:espantapajaros', 'feudo:muela', 'feudo:cantera'] },
    { que: 'Poner el impuesto', como: 'En el trono, «Tus tierras». Lo paga cada persona que trabaja. Si es pesado o falta comida, se quejan, avisan y al final se van.', de: ['feudo:jergon'] },
    { que: 'Hacer justicia', como: 'Cada tanto dos personas de tus tierras te esperan en el trono con un pleito. Podés hacer dos preguntas: compará lo que dice cada parte con lo que vio el testigo, y decidí.', de: ['feudo:jergon'] },
    { que: 'Resistir un asedio', como: 'El Barón Cardo avisa con tres días y viene por el cofre del trono, en tres oleadas. Golpeá a la hueste hasta que se rinda, empujá las escaleras desde la muralla y rompé el ariete y la catapulta. Nadie sale lastimado, y lo que rompen se arregla solo. En el trono, «Las defensas»: ahí también se los desafía, se les paga o se les dice que no vengan más.', de: ['asedio:estandarte'] },
    { que: 'Preparar las defensas', como: 'El puente levadizo ({=asedio:puente}) va en el piso de la entrada y se mueve con clic derecho. La balista ({=asedio:balista}) tira sola para donde mirabas al ponerla. Si te llevás bien con la Corona, los Candiles o la Bandada, ayudan.', de: ['asedio:puente', 'asedio:balista'] },
    { que: 'Dar un banquete', como: 'Poné sillas ({=muebles:silla}) al lado de mesas ({=muebles:mesa}) en el salón del trono. Después, clic derecho en el trono y «Dar un banquete»: elegís a quién invitar y pagás las cartas. Vienen al otro día, a la tarde. Serviles lo que cocinaste con el plato en la mano: cada persona come dos platos distintos y tiene sus gustos.', de: ['muebles:silla', 'muebles:mesa'] },
    { que: 'Animar la noche', como: 'La juglara hace bailar a la mesa y el bufón hace una broma sobre quien elijas, pero no todo el mundo se ríe. Hablá con cada persona de lo que le interesa. Si dos discuten, elegí cómo cortarla. Candelabros ({=corte:candelabro}) y tapices ({=corte:tapiz}) visten el salón.', de: ['corte:candelabro', 'corte:tapiz'] },
    { que: 'Resolver una intriga', como: 'Con tres invitados o más, algo pasa en la mesa. Preguntá qué vieron y compará con las señas de cada quien: miente una sola persona, la que lo hizo. Después elegís si lo contás o le guardás el secreto. Quien se hace de tu amistad ayuda: pelea en los asedios, trae más monedas o habla bien de vos.', de: ['corte:candelabro'] },
  ] },
  { nombre: 'Las caravanas', cosas: [
    { que: 'Comerciar con una caravana', como: 'Van de pueblo en pueblo y se ven en el mapa. Cuando paran, hablá con quien las guía: compran lo que buscan en el próximo pueblo y venden lo que traen del anterior. También podés viajar por 3 monedas.', de: ['caravanas:posta'] },
    { que: 'Traerlas a tu casa', como: 'Poné una posta ({=caravanas:posta}) al aire libre, con un lugar parejo de 3 por 7 al lado. Sin posta, paran cerca de tu castillo. En la posta se cuelga una bandera para que vengan. Si tenés tierras, les vendés lo que sobra del granero.', de: ['caravanas:posta'] },
    { que: 'Cuidarles el viaje', como: 'Se acepta cuando están paradas y se sube al carro. Gente con sombrilla intenta enganchar los sacos: pegale antes. Cobrás por cada saco que llega. También podés poner monedas en la carga: si llega todo, vuelven más.', de: ['caravanas:posta'] },
    { que: 'Asaltar una caravana', como: 'Sólo cuando descansan, a mitad de camino. Primero hay que cansar a la custodia y después sacar los sacos. A la Bandada le encanta y te ayuda si es amiga; la Corona se enoja, y las caravanas no te venden nada por tres días.', de: ['caravanas:posta'] },
  ] },
  { nombre: 'Los bandos', cosas: [
    { que: 'Elegir de qué lado estás', como: 'La Corona, los Candiles y la Bandada se acuerdan de lo que hacés. Hablá con el heraldo (de día, en la plaza), con Celsa Candil (en la plaza) o con Pía Urraca (cerca de la taberna), y preguntales cómo estás con ellos.', de: ['bandos', 'reino', 'golpe'] },
    { que: 'Hacer favores', como: 'Cada bando pide uno por día. A la Bandada no le gusta que ayudes a la Corona, y a la Corona no le gusta que ayudes a los otros dos.', de: ['bandos'] },
    { que: 'Cambiar de lado', como: 'Si te mandan a buscar algo, se lo podés ofrecer a otro bando, que paga más. Quien te lo confió no se olvida.', de: ['bandos'] },
    { que: 'Aprovechar a los amigos', como: 'La Corona baja los precios de ropa y muebles, paga más en el tablero y te perdona faltas chicas. Los Candiles abaratan los hechizos. La Bandada baja los precios de los vehículos y te ayuda a perder a la guardia. Los tres venden cosas.', de: ['bandos'] },
    { que: 'Arreglarte con un bando', como: 'Si te llevás muy mal, te persiguen: la guardia, un ratero o alguien con un hechizo de hipo. Al ratero lo podés alcanzar y devuelve todo. Se arregla con favores o pagando por hacer las paces, y el enojo se pasa solo, de a poco.', de: ['bandos'] },
  ] },
  { nombre: 'Los poderes', cosas: [
    { que: 'Conseguir un poder', como: 'Hay seis, y cada uno se gana con una prueba corta. Preguntale a quien manda en cada dominio. Hilandera: por el ovillo, en La Costura. Coloso: por la piedra que late, en la Selva Honda. Centella: por la vara que zumba, en Escarcha. Armazón: por la armadura, en Voltaje. Baluarte: por el escudo, en La Corona. Imán: por la herradura, en el Cañón Rojo. En las islas los tiene la gente del bosque, de los volcanes, de la nieve, de los cristales, de los cerezos y de los hongos.', de: ['poderes'] },
    { que: 'Hilandera: balancearte', como: 'Mantené {poder} cerca de árboles o edificios altos y el hilo se agarra solo; la marca muestra de dónde. Seguí caminando para tomar envión y soltá la tecla al subir. {saltar} te suelta más alto. Contra una pared, trepás; apuntando a algo bajo y lejano, te tira hacia ahí.', de: ['poderes'] },
    { que: 'Hilandera: atar monstruos', como: 'Apuntá a lo que te ataque y tocá {poder}: queda atado unos segundos, sin caminar ni pegar. Otro toque le da un tirón que lastima y, si es un monstruo, lo acerca. Los rivales con traje se sueltan enseguida.', de: ['poderes'] },
    { que: 'Coloso: saltar y golpear el piso', como: 'En el piso, mantené {poder} y soltala: cuanto más esperás, más alto salís. En el aire, {poder} te tira contra el piso y el golpe lastima y aleja a lo que te ataque. Con el traje pegás más fuerte y aguantás más.', de: ['poderes'] },
    { que: 'Centella: rayos y vuelo', como: 'Un toque de {poder} tira un rayo a lo que apuntes, si te ataca, y salta a los que estén cerca. Con {poder} apretada volás hacia donde mirás, mientras dure la energía.', de: ['poderes'] },
    { que: 'Armazón: haz y propulsores', como: 'Un toque de {poder} tira un haz que atraviesa a todo lo que te ataque en línea. Con {poder} apretada subís; caminando elegís para dónde, y con {agacharse} te quedás a esa altura. Los puntos del panel son placas: paran golpes y vuelven si no te pegan por un rato.', de: ['poderes'] },
    { que: 'Baluarte: el escudo', como: 'Un toque de {poder} tira el escudo, que rebota entre los que te atacan y vuelve. Con {poder} apretada para lo que venga de adelante, y si además corrés, embestís.', de: ['poderes'] },
    { que: 'Imán: esquirlas', como: 'Mantené {poder} para juntar esquirlas: giran alrededor y cada una para un golpe chico. Un toque las lanza. Sin esquirlas, un toque atrae lo que esté tirado y a quien te ataque.', de: ['poderes'] },
    { que: 'Usar el poder máximo', como: 'Se junta usando tus poderes contra lo que ataca. Cuando el panel brilla, {agacharse} y {poder}. Coloso: furia, sin gastar energía. Centella: una tormenta de rayos. Armazón: una andanada de cohetes. Baluarte: un rato en que ningún golpe te lastima. Imán: un remolino de hierro. Hilandera: una red gigante que ata a todos los que tengas cerca, y a los que entren.', de: ['poderes'] },
    { que: 'Patrullar y ayudar', como: 'Con un traje puesto, en las ciudades te piden auxilio: monstruos sueltos, ladrones, incendios o alguien atrapado en un techo. Una columna de luz marca dónde, y la tarjeta, cuánto falta. A quien está en un techo, cargalo y bajá a la calle. También podés preguntarle a cualquiera si está todo tranquilo. Si no llegás, no perdés nada.', de: ['heroe'] },
    { que: 'Cuidar tu secreto', como: 'Lo que hacés con el traje le da renombre a tu otro nombre, no a tu fama. Si alguien te ve cambiarte, sospecha de vos: hacelo donde no te vean. La sospecha baja con los días. A quien te quiera mucho (cuatro corazones) le podés contar tu secreto, y te cubre.', de: ['heroe'] },
    { que: 'Sacarte la máscara', como: 'Con algo de renombre, hablá con cualquiera de la ciudad con el traje puesto. Desde entonces los auxilios también suman a tu fama y dejan propina, pero el renombre crece más despacio, y no se puede volver atrás. Si la sospecha llega a cien, se sabe igual.', de: ['heroe'] },
    { que: 'Encontrar a tu rival', como: 'Cada traje tiene uno, y aparece en las ciudades cuando ya sos la novedad del barrio y patrullás con ese traje. Preguntá «¿Alguien me anda buscando?». Si perdés, se va y no te saca nada.', de: ['villanos'] },
    { que: 'Pelear con un rival', como: 'Hay uno de un metro y otro de casi cuatro, y cada uno se mueve a su manera. Todos avisan antes de atacar, con un aro en el piso: ahí hay que moverse. Las ondas del piso se saltan, de los charcos se sale caminando y a quien embiste se lo esquiva de costado. Cada tanto se queda sin aire, y entonces tus golpes valen más del doble.', de: ['villanos'] },
    { que: 'Frenar la fuga', como: 'Con los seis rivales presos, esperá un día y patrullá una ciudad. Los otros cinco trajes pelean a tu lado, cada uno con la forma que quiso: un ovillo con patas, un gigante de piedra, un pájaro de tormenta… Vienen de a dos, y al final sale Nadie, que los copia a todos. Si caés, seguís desde la tanda a la que llegaste.', de: ['villanos'] },
    { que: 'Cuidar la energía', como: 'Vuelve sola y mucho más rápido en el piso. Cuanto más usás un poder, más energía tenés. Los poderes no rompen construcciones ni lastiman animales o gente.', de: ['poderes'] },
    { que: 'Cambiar de traje', como: 'Se usa uno por vez. Con {personaje} te sacás o te ponés el que llevás; para elegir otro, usá tu ropero o un espejo. No cambia tu ropa, y al usar un poder se pone solo.', de: ['poderes', 'ropa'] },
  ] },
  { nombre: 'Máquinas y colecciones', cosas: [
    { que: 'Dar fuerza', como: 'Un molino de viento ({=maquinas:molino}) o una rueda de agua ({=maquinas:rueda}). La fuerza se lleva con ejes y engranajes.', de: ['maquinas:molino', 'maquinas:rueda'] },
    { que: 'Sacar minerales sin parar', como: 'Un taladro ({=maquinas:taladro}) sobre piedra, unido a un molino.', de: ['maquinas:taladro'] },
    { que: 'Mover cosas solas', como: 'Las cintas ({=maquinas:cinta}) llevan lo que está en el piso; las tolvas lo bajan a cajas y máquinas.', de: ['maquinas:cinta'] },
    { que: 'Automatizar', como: 'Palancas, sensores y cable ({=maquinas:cable}) prenden luces, abren puertas y frenan máquinas.', de: ['maquinas:cable'] },
    { que: 'Moler harina y lavar minerales', como: 'El molino harinero ({=molienda:molino}) y la lavadora ({=molienda:lavadora}) andan pegados a un canal con agua. La lavadora saca el doble de metal.', de: ['molienda:molino', 'molienda:lavadora'] },
    { que: 'Hacer pociones', como: 'En la mesa de pociones ({=pociones:mesa}) mezclá dos o tres cosas en frascos con agua. Se descubren probando; el cuaderno da pistas.', de: ['pociones:mesa'] },
    { que: 'Armar un museo', como: 'Poné una vitrina ({=museo:vitrina}) y juntá una de cada cosa. Cada colección completa da un premio.', de: ['museo:vitrina'] },
    { que: 'Completar el cuaderno', como: 'Se llena solo al ver animales y conseguir cosas. Lo que falta tiene una pista. Está en {mapa}.', de: ['mapa'] },
  ] },
];

const TOKEN = /\{(=?)([^}]+)\}/g;
const chica = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export type Receta = (id: string) => string;
export const receta = (r: Registro): Receta => (id) => {
  const l = r.recetas.filter((x) => x.da === id), x = l[l.length - 1];
  return x ? `${Object.entries(x.pide).map(([que, k]) => `${k} × ${chica(r.def(r.num(que)).nombre)}`).join(' + ')}${x.cantidad > 1 ? `; salen ${x.cantidad}` : ''}` : 'no se fabrica';
};
/** El texto con las teclas elegidas y las recetas de verdad. */
export const completar = (texto: string, tecla: (a: Accion) => string, como: Receta): string =>
  texto.replace(TOKEN, (_, es: string, que: string) => (es ? como(que) : tecla(que as Accion)));
/** Los capítulos con lo que existe en este juego. */
export const guiaDe = (r: Registro): Capitulo[] => {
  const paquetes = new Set([...r.bloques.map((b) => b?.id.split(':')[0]), ...r.sistemas.map((s) => s.id)]);
  return GUIA.map((c) => ({ ...c, cosas: c.cosas.filter((x) => (x.de ?? []).every((q) => r.existe(q) || paquetes.has(q))) })).filter((c) => c.cosas.length);
};
/** Lo mismo, para leer afuera del juego. */
export const enTexto = (r: Registro, tecla: (a: Accion) => string): string => [
  '# Qué se puede hacer en Nubaria', '',
  'Todo lo que hay para hacer y cómo se hace. Adentro del juego está la misma lista, con buscador: se abre con ' + `${tecla('guia')}. Las teclas son las de fábrica; si las cambiaste, la del juego muestra las tuyas.`, '',
  '## Por dónde empezar', '',
  'En una partida nueva, un cartel arriba a la derecha te lleva de a un paso: troncos, mesa de trabajo, pico, tu vecina Tila, tu casa, tu primer vecino y tu primer viaje. Se puede saltar desde la guía.', '',
  ...guiaDe(r).flatMap((c) => [`## ${c.nombre}`, '', ...c.cosas.map((x) => `- **${x.que}.** ${completar(x.como, tecla, receta(r))}`), '']),
].join('\n');
