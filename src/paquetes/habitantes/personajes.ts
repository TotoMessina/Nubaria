import type { Color } from '../../motor/tipos';
import { CARA_ORMO, CARA_TILA, type Rasgos } from './cara';
import type { IdPorte } from './portes';
import { CARA_LIRIO, CARA_PIPA } from './rasgos';
import { TALLE_LIRIO, TALLE_ORMO, TALLE_PIPA, TALLE_TILA, type Talle } from './talle';

export type Meta =
  | { tipo: 'traer'; pide: Record<string, number> }
  | { tipo: 'vencer'; cuantos: number }
  | { tipo: 'faros'; cuantos: number }
  /** Algo que un sistema avisa con el evento `hazana`. `que` es lo que se lee en la lista. */
  | { tipo: 'hazana'; hazana: string; sistema: string; que: string; cuantos: number };

export interface Mision {
  /** Único y permanente: queda en las partidas guardadas. */
  id: string;
  pedido: string[];
  /** Lo mismo, a quien ya la conoció en la escena del principio. */
  conocida?: string[];
  /** Lo que dice si volvés sin terminar. */
  espera: string;
  gracias: string[];
  meta: Meta;
  /** Depende de criaturas que no salen si las noches están en calma. */
  nocturna?: true;
  premio: { cosas?: Record<string, number>; corazon?: true; manto?: true };
}

export interface Personaje {
  id: string;
  nombre: string;
  bioma: string;
  /** Color de la prenda principal. */
  ropa: Color;
  piel: Color;
  pelo: Color;
  /** Grosor de las cejas (1 es lo de siempre) y algo en la cara. */
  cejas?: number;
  marca?: 'pecas' | 'lunar' | 'cicatriz';
  /** Cara esculpida a mano. Sin esto, sale de su semilla; con `null` lleva una lisa, para quien la tiene tapada. */
  cara?: Rasgos | null;
  /** Cuerpo a medida. Sin esto, sale de su semilla. */
  talle?: Talle;
  /** El pelo con el detalle fino. El de los demás tiene menos mechones y más anchos. */
  mechones?: true;
  /** De qué sale su cara, si no alcanza con el id, el nombre y los colores. */
  semilla?: number;
  /** Si no se sabe, también sale de la semilla. */
  ella?: boolean;
  nino?: boolean;
  /** Cómo se planta, si no lo dice su id. Con `null`, como cualquiera. */
  porte?: IdPorte | null;
  ojos: Color;
  /** Color de su lámpara y de su nombre al hablar. */
  llama: Color;
  /** Cómo se viste. Cada una está en `persona.ts`. */
  pinta: 'pollera' | 'farero' | 'mameluco' | 'tapado' | 'vecindad';
  /** Tono de la voz, en Hz. */
  voz: number;
  /** De qué se hace el techo de su refugio. */
  techo: string;
  misiones: Mision[];
  /** Cuando ya no tiene nada para pedir. */
  despedida: string[];
}

export const personajes: Personaje[] = [
  {
    id: 'tila', nombre: 'Tila', bioma: 'bosque', ropa: '#4f7f5c', piel: '#d6a07c', pelo: '#5b3722', ojos: '#5a7a4a', llama: '#ffd36b', pinta: 'pollera', cara: CARA_TILA, talle: TALLE_TILA, mechones: true, voz: 520, techo: 'base:fronda',
    misiones: [
      {
        id: 'tila-lena', meta: { tipo: 'traer', pide: { 'base:tronco': 6 } }, premio: { cosas: { 'base:lampara': 3 } },
        pedido: ['¡Una cara nueva! Soy Tila. Hago dulces, lámparas y preguntas, en ese orden.', 'La bruma subió hace tanto que ya nadie viene de visita. Traeme 6 troncos y te preparo lámparas. De noche las vas a querer.'],
        conocida: ['¡La que cose! O el que cose. O lo que seas: me salvaste a Miga.', 'Mirá, si el piso se puede abrir, mejor que nos agarre con luz. Traeme 6 troncos y te preparo lámparas.'],
        espera: 'Los troncos son esos palos claros que sostienen las copas. Con 6 me arreglo.',
        gracias: ['Perfectos, sequitos. Tomá tres lámparas.', 'Poné una donde duermas. Los murciélagos no soportan la luz, y los de acá son grandes y vienen con hambre.'],
      },
      {
        id: 'tila-bayas', meta: { tipo: 'traer', pide: { 'jardin:baya': 4 } }, premio: { cosas: { 'jardin:semilla-nabo': 2, 'jardin:semilla-soplo': 2 } },
        pedido: ['¿Viste los arándanos que flotan atados a su mata? Juntame 4, que quiero hacer dulce.', 'Cosechalos con cuidado y la planta te vuelve a dar.'],
        espera: 'Cuatro arándanos. Si llueve crecen que da gusto.',
        gracias: ['¡Mirá cómo tiran para arriba! Te cambio el favor por semillas de otras islas.', 'Ormo cultivaba zanahorias en la nieve. Si lo encontrás, decile que su huerta sigue acá.'],
      },
      {
        id: 'tila-noche', nocturna: true, meta: { tipo: 'vencer', cuantos: 2 }, premio: { corazon: true },
        pedido: ['Anoche los murciélagos rondaron el refugio hasta el amanecer. No pegué un ojo.', '¿Te animás a espantar 2? Se frenan justo antes de embestir: ese es tu momento.'],
        espera: 'Salen de noche, lejos de las luces. No vayas con la vida baja.',
        gracias: ['Esta noche voy a dormir. Tomá este caldo, que levanta a cualquiera.', 'Ahora tenés un corazón más.'],
      },
      {
        id: 'tila-guiso', meta: { tipo: 'traer', pide: { 'pesca:guiso': 1 } }, premio: { cosas: { 'jardin:semilla-nabo': 3, 'base:moneda': 30 } },
        pedido: ['Mi abuela hacía un guiso con peces de la bruma. Hace años que no huelo uno.', '¿Me traés un guiso de pescado? Lleva 2 sardinas y 1 arándano. La caña de pescar se arma en la mesa de trabajo; después es pararse en un borde y tener paciencia.'],
        espera: 'Cuando el corcho se hunda, tirá. Y si el pez hace fuerza, aflojá: la línea se corta de puro apuro.',
        gracias: ['Mmm. Igualito. Le falta sal, pero a ella también le faltaba.', 'Tomá, para que tu huerta tenga de todo.'],
      },
    ],
    despedida: ['El dulce quedó riquísimo. Pasá cuando quieras, que siempre hay luz.'],
  },
  {
    id: 'ormo', nombre: 'Ormo', bioma: 'escarcha', ropa: '#2f4766', piel: '#d8a88c', pelo: '#dcdad4', ojos: '#5f8fae', llama: '#ffe2ad', pinta: 'farero', cara: CARA_ORMO, talle: TALLE_ORMO, mechones: true, voz: 230, techo: 'escarcha:hielo',
    misiones: [
      {
        id: 'ormo-faro', meta: { tipo: 'faros', cuantos: 1 }, premio: { cosas: { 'escarcha:farol': 4 } },
        pedido: ['Mm. Pisás fuerte. Bien: el hielo respeta a los que pisan fuerte.', 'Yo cuidaba los faros. Los cinco. Una noche se apagaron juntos y la bruma trepó. Encendé uno, el que quieras, y vení a contarme si todavía alumbra.'],
        espera: 'Cada faro pide 20 monedas. Un mineral de oro da 6, y sale con un pico de hierro. Buscá los haces rojos: marcan dónde están.',
        gracias: ['Lo vi desde acá. Hacía años que no veía una sombra bien marcada.', 'Llevate estos faroles. Los hacía para el camino, cuando había camino.'],
      },
      {
        id: 'ormo-hielo', meta: { tipo: 'traer', pide: { 'escarcha:hielo': 8, 'cuevas:cristal': 2 } }, premio: { cosas: { 'clima:pararrayos': 1, 'jardin:compota': 2 } },
        pedido: ['Los faros necesitan lentes, y las mías se rajaron con la última tormenta.', '8 bloques de hielo y 2 cristales de cueva. Yo los pulo, tengo tiempo.'],
        espera: 'Hielo hay por todos lados. Fijate de no patinar hasta el borde.',
        gracias: ['Buen hielo, sin burbujas. Tomá un pararrayos: con esto no se te arruina nada.', 'Te cuento algo que no le dije a Tila. La bruma no es humo. Es aliento. Algo respira ahí abajo.'],
      },
      {
        id: 'ormo-tres', meta: { tipo: 'faros', cuantos: 3 }, premio: { corazon: true },
        pedido: ['Abajo de todo duerme algo muy grande. La bruma es lo que respira.', 'Los faros le marcaban el ritmo, como quien acuna. Sin ellos se pierde y se enreda, y con tanta oscuridad los murciélagos se adueñaron de la noche. Encendé 3 faros y vamos a ver si se calma.'],
        espera: 'Tres faros encendidos. Contalos arriba a la izquierda, que para eso están.',
        gracias: ['¿Sentís? Respira más parejo. Hiciste un trabajo de farero, y de los buenos.', 'Esto es tuyo: un corazón más. Lo vas a necesitar cuando estén los cinco.'],
      },
      {
        id: 'ormo-topon', nocturna: true, meta: { tipo: 'hazana', hazana: 'criaturas:topon', sistema: 'criaturas', que: 'jabalí burlado', cuantos: 1 }, premio: { cosas: { 'cofres:engranaje': 2 } },
        pedido: ['Anoche un jabalí me tiró abajo media pared. Son puro músculo y mal genio, y a eso no se le gana a golpes.', 'Se le gana con maña. Hacelo chocar contra algo y vencelo, o dejá que se pase del borde. Uno solo, para que corra la voz.'],
        espera: 'Sale de noche. Parate delante de una pared de dos bloques, que uno solo lo salta. Cuando patee el suelo, corréte. Si no choca, no vale.',
        gracias: ['Lo escuché desde acá. Un golpe seco, y después silencio. Lindo silencio.', 'Eran de la lente del faro viejo. A vos te van a servir más que a mí.'],
      },
    ],
    despedida: ['Cuando estén los cinco encendidos, quizá suba. No sé si eso es bueno.'],
  },
  {
    id: 'pipa', nombre: 'Pipa', bioma: 'hongos', ropa: '#43608a', piel: '#7d5136', pelo: '#1d1512', ojos: '#3a2314', llama: '#ffcf7a', pinta: 'mameluco', cara: CARA_PIPA, talle: TALLE_PIPA, mechones: true, voz: 700, techo: 'hongos:sombrero',
    misiones: [
      {
        id: 'pipa-resorte', meta: { tipo: 'traer', pide: { 'hongos:laminilla': 4, 'hongos:tallo': 4 } }, premio: { cosas: { 'base:nubita': 8 } },
        pedido: ['¡Cuidado con eso! Ah, no, no era nada. Hola. Pipa. Invento cosas. Algunas funcionan.', 'Necesito 4 láminas de hongo y 4 tallos para una máquina de rebotar. Sí, los sombreros de hongo ya rebotan. Yo quiero rebotar mejor.'],
        espera: '4 láminas, que son lo verde de abajo del hongo, y 4 tallos. ¡La máquina espera!',
        gracias: ['¡Funciona! Bueno, explotó, pero hacia arriba, así que cuenta.', 'Quedaron 8 bloques de lana. Son tuyos.'],
      },
      {
        id: 'pipa-manto', meta: { tipo: 'traer', pide: { 'hongos:sombrero': 6, 'jardin:soplo': 2 } }, premio: { manto: true },
        pedido: ['Te vi llegar de otra isla, y en una sola pieza. Lindo. Pero bajás como una piedra educada.', 'Con 6 sombreros de hongo y 2 dientes de león te coso un manto que cae casi sin caer.'],
        espera: '6 sombreros de hongo y 2 dientes de león. Los dientes de león se dan en las islas rosas.',
        gracias: ['Probátelo. No, no te lo saques nunca más, lo cosí con vos adentro.', 'Desde ahora, cuando planees, vas a bajar mucho más despacio.'],
      },
      {
        id: 'pipa-farolito', meta: { tipo: 'traer', pide: { 'pesca:farolito': 1 } }, premio: { cosas: { 'corrientes:respiradero': 1, 'cofres:engranaje': 1 } },
        pedido: ['¡Llegás justo! Necesito una lámpara que no se apague, no se rompa y, si puede ser, que nade.', 'O sea, un pez linterna. Andan por la bruma, pero sólo de noche. ¡No te lo comas en el camino!'],
        espera: 'Un pez linterna. De noche, con caña, desde un borde. De día duermen, como la gente sensata.',
        gracias: ['¡Hola, preciosura! Le voy a decir Tornillo. Va a vivir en un frasco enorme, con vista.', 'Tomá: un ventilador, que sopla para arriba, y un engranaje que me sobró. Creo que me sobró.'],
      },
    ],
    despedida: ['Estoy diseñando una silla que no necesita piso. No te sientes todavía.'],
  },
  {
    id: 'lirio', nombre: 'Lirio', bioma: 'prisma', ropa: '#9c4a62', piel: '#bd8560', pelo: '#17120f', ojos: '#4a2d1a', llama: '#ffc9a0', pinta: 'tapado', cara: CARA_LIRIO, talle: TALLE_LIRIO, mechones: true, voz: 390, techo: 'prisma:arenisca',
    misiones: [
      {
        id: 'lirio-notas', meta: { tipo: 'traer', pide: { 'prisma:cristal': 5 } }, premio: { cosas: { 'prisma:nucleo': 2 } },
        pedido: ['Shh. ¿Escuchás? Cada cuarzo guarda una nota, y cuanto más alto está, más aguda.', 'Me faltan 5 cuarzos rosas para terminar mi instrumento. Tocalos antes de elegirlos, por favor.'],
        espera: 'Cinco cuarzos rosas. No hay apuro: el silencio también es parte.',
        gracias: ['Oh, este desafina apenas. Es el mejor de todos.', 'Te dejo dos cuarzos luminosos. Zumban bajito y espantan la bruma.'],
      },
      {
        id: 'lirio-cancion', meta: { tipo: 'traer', pide: { 'prisma:nucleo': 1, 'escarcha:nieve': 5, 'hongos:turba': 5 } }, premio: { corazon: true },
        pedido: ['Antes los fareros le tocaban a lo que duerme abajo. Quiero recordar cómo sonaba.', 'Para el eco necesito algo de cada isla: 1 cuarzo luminoso, 5 de nieve y 5 de tierra negra.'],
        espera: '1 cuarzo luminoso, 5 de nieve y 5 de tierra negra. La nieve hace los silencios, la tierra los graves.',
        gracias: ['Así era. Tres notas que bajan y una que se queda esperando.', 'Llevátela puesta: es un corazón más. Y si algún día eso despierta, tocásela.'],
      },
      {
        id: 'lirio-albor', meta: { tipo: 'hazana', hazana: 'criaturas:albor', sistema: 'criaturas', que: 'ciervo acariciado', cuantos: 1 }, premio: { cosas: { 'prisma:nucleo': 3, 'jardin:compota': 1 } },
        pedido: ['A veces, de día, viene un ciervo a pastar. No hace ningún ruido, y por eso lo escucho.', 'Nunca pude acercarme: me tiemblan las manos. ¿Irías vos? Acaricialo, nada más, y contame cómo es.'],
        espera: 'Sólo aparece de día, y cada tanto. Agachate antes de que te vea y caminá como si no quisieras llegar.',
        gracias: ['¿Tibio? ¿Como una nota que recién termina? Sí. Así me lo imaginaba.', 'Gracias por prestarme tus manos. Esto es para tu camino.'],
      },
    ],
    despedida: ['Estoy buscando la quinta nota. Creo que la tiene la bruma.'],
  },
];
