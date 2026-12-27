import type { Registro } from '../../motor/registro';
import type { Accion } from '../../motor/teclas';

/**
 * Todo lo que se puede hacer y cómo. En `como`, `{mochila}` es la tecla de esa acción y `{=id}`, lo que lleva la receta:
 * sale del registro, así no queda vieja. `de` son bloques o paquetes: sin ellos, el renglón no aparece.
 * GUIA.md se arma con esto: `npx vitest run -u tests/comienzo.test.ts`.
 */
export interface Cosa { que: string; como: string; de?: readonly string[] }
export interface Capitulo { nombre: string; cosas: readonly Cosa[] }

export const GUIA: readonly Capitulo[] = [
  { nombre: 'Lo básico', cosas: [
    { que: 'Moverte y mirar', como: '{avanzar}, {izquierda}, {atras} y {derecha} para caminar, el mouse para mirar. {correr} para correr. Con {agacharse} te agachás: no te caés de los bordes y no asustás a los animales.' },
    { que: 'Saltar y planear', como: '{saltar} para saltar. Mantenelo apretado en el aire para planear. En una columna de aire, te sube.' },
    { que: 'Romper y poner', como: 'Clic izquierdo mantenido para picar; pasá por encima de lo que cae para guardarlo. Clic derecho para poner lo que llevás en la mano.' },
    { que: 'Usar y hablar', como: 'Clic derecho sobre una persona, un animal, un mueble o una máquina. También sirve para comer lo que tengas en la mano.' },
    { que: 'Fabricar cosas', como: 'Abrí la mochila con {mochila}. La tabla de 2 × 2 alcanza para lo simple. Para el resto hacé una mesa de trabajo ({=mesa:trabajo}) y usala con clic derecho. En «Recetas» buscás cualquier cosa y ves cómo se hace.', de: ['mesa:trabajo'] },
    { que: 'Guardar lo que sobra', como: 'Un cofre de madera ({=baules:cofre}) guarda 27 montones. Dos pegados forman uno grande.', de: ['baules:cofre'] },
    { que: 'Tirar algo', como: '{tirar} tira uno de lo que llevás en la mano; si lo mantenés, todo.' },
    { que: 'Ver el mapa y seguir un lugar', como: '{mapa} abre el mapa, el cuaderno y las misiones. Elegí un lugar y la brújula de arriba te lo señala. Doble clic pone una marca tuya. El buscador encuentra lo importante, y «Detalles» muestra cuevas, ruinas, animales y comercios.', de: ['mapa'] },
    { que: 'Cambiar teclas, sonido y gráficos', como: 'Esc y después Configuración. Ahí también se descarga una copia de la partida.' },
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
    { que: 'Cruzar a otra isla', como: 'Un puente de bloques, planeando desde un lugar alto o por las columnas de aire, que unen todas las islas.' },
    { que: 'Encender los cinco faros', como: 'Buscá los haces de luz. Cada faro pide 20 monedas: clic derecho para encenderlo. La bruma retrocede y pasás a reaparecer ahí.', de: ['faros'] },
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
    { que: 'Trabajar', como: 'Buscá el tablero azul al lado de la taberna: repartos, pasajeros y recompensas por monstruos. Cada oficio tiene 5 niveles.', de: ['trabajos'] },
    { que: 'Comprar casas y negocios', como: 'En el cartel de la puerta. Hace falta 1 corazón de amistad para una casa y 2 para un negocio. Un negocio junta monedas todos los días: pasá a buscarlas.', de: ['propiedades'] },
    { que: 'Abrir tu propio local', como: 'Una pieza cerrada con techo, puerta y lámpara, y un mostrador adentro ({=negocio:mostrador}). Elegí el rubro, llená el depósito y atendé.', de: ['negocio:mostrador'] },
    { que: 'Comprar ropa y muebles', como: 'El cartel bordó es la tienda de ropa y el verde, la mueblería.', de: ['ropa', 'muebleria'] },
    { que: 'Hacerte famoso', como: 'Con trabajos, propiedades, faros, jefes, tu casa, tu música y tu ropa. La fama baja los precios y sube lo que te pagan.', de: ['fama'] },
    { que: 'Ir al mercado y a la fiesta', como: 'Cada ciudad tiene un día de mercado y una noche de fiesta cada siete días. El cuaderno dice qué hay hoy.', de: ['plaza'] },
    { que: 'Vender en el puerto', como: 'Poné un mercado del puerto ({=puerto:mercado}) junto a un canal o una laguna. Cada mañana encargan cosas, y cada 4 mañanas hay feria.', de: ['puerto:mercado', 'feria'] },
    { que: 'El gran golpe', como: 'Es optativo. Hablá con quien espera cerca de una taberna: se mira el lugar, se elige cómo entrar y se va de noche.', de: ['golpe'] },
    { que: 'Escapar de la guardia', como: 'Sale si rompés cosas de una ciudad o asustás a la gente con un vehículo. Escondete agachado, cambiate de ropa donde no te vean o pagá la multa.', de: ['guardias'] },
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
    { que: 'Noches especiales', como: 'La segunda noche y después cada dos o tres pasa algo: lluvia de estrellas, peces que saltan o marea de bruma.', de: ['noches'] },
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
